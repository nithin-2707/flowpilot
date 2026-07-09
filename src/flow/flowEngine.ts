/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  FlowDefinition,
  FlowNode,
  ConversationState,
  HistoryMessage
} from '../types';
import {
  classifyIntent,
  generatePrompt,
  detectAndAnswerOutofFlowQuestion,
  extractEntity,
  detectCorrectionField,
  validateEntity
} from '../llm/geminiWrapper';
import { flow, validationErrorPrompts } from './flowData';

/**
 * Helper to generate a unique ID
 */
function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

function normalizeCorrectionText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function resolveCorrectionField(message: string): { fieldKey: string; promptNodeId: string; collectNodeId: string; label: string; correctionPrompt: string } | null {
  const normalizedMessage = normalizeCorrectionText(message);

  for (const [fieldKey, config] of Object.entries(flow.correctionFlow.editableFields)) {
    const candidates = [fieldKey, config.label, ...config.aliases].map(normalizeCorrectionText);
    if (candidates.some(candidate => normalizedMessage === candidate || normalizedMessage.includes(candidate))) {
      return {
        fieldKey,
        promptNodeId: config.promptNodeId,
        collectNodeId: config.collectNodeId,
        label: config.label,
        correctionPrompt: config.correctionPrompt
      };
    }
  }

  return null;
}

function getCorrectionFieldConfig(fieldKey: string | null | undefined) {
  if (!fieldKey) return null;
  return flow.correctionFlow.editableFields[fieldKey] || null;
}

/**
 * Calculates flow progress percentage dynamically based on the current node ID.
 * Maps the 24 nodes smoothly from 5% to 100%.
 */
export function calculateProgress(nodeId: string): number {
  if (nodeId === 'node-end') return 100;
  if (nodeId === 'node-exit-no') return 100;
  if (nodeId === 'node-confirm-yes') return 95;
  if (nodeId === 'node-confirm-no') return 80;
  
  const match = nodeId.match(/^node-(\d+)$/);
  if (match) {
    const num = parseInt(match[1], 10);
    // Maps 1 to 24 linearly between 5% and 95%
    return Math.min(95, Math.max(5, Math.round(5 + ((num - 1) / 23) * 90)));
  }
  return 50;
}

/**
 * Initializes a new conversation state.
 */
export function initializeSession(sessionId: string): ConversationState {
  return {
    sessionId,
    currentNodeId: flow.startNodeId,
    variables: {},
    history: [],
    progress: calculateProgress(flow.startNodeId),
    currentIntent: null
  };
}

/**
 * Processes an incoming user message and runs the flow state machine.
 * Returns the assistant reply and the updated conversation state.
 */
export async function processMessage(
  state: ConversationState,
  userMessage: string | null
): Promise<{ reply: string; state: ConversationState }> {
  const nodes = flow.nodes;
  let currentNodeId = state.currentNodeId;
  const variables = { ...state.variables };
  const history = [...state.history];
  let currentIntent: 'yes' | 'no' | 'unclear' | null = null;

  // Find the last assistant message in history to act as the context question
  const lastAssistantMsg = [...history]
    .reverse()
    .find(h => h.sender === 'assistant');
  const lastQuestionPrompt = lastAssistantMsg?.text || "Hello! Are you interested in our custom AI agent solutions?";

  // 1. If user message is provided, check for out-of-flow questions FIRST
  if (userMessage !== null) {
    const trimmedUserMsg = userMessage.trim();

    // Check if the user is asking an unrelated/out-of-flow question
    const qCheck = await detectAndAnswerOutofFlowQuestion(
      trimmedUserMsg,
      lastQuestionPrompt,
      history.map(h => ({ sender: h.sender, text: h.text }))
    );

    if (qCheck.isUnrelated && qCheck.answer) {
      // 1. Append user's question to history
      history.push({
        id: generateId(),
        sender: 'user',
        text: trimmedUserMsg,
        timestamp: new Date().toISOString()
      });

      // 2. Append Gemini's helpful answer to history
      history.push({
        id: generateId(),
        sender: 'assistant',
        text: qCheck.answer,
        timestamp: new Date().toISOString()
      });

      // 3. Generate a smooth transition and repeat the previous node's prompt
      const rephrasedPrompt = await generatePrompt(
        `Returning back to our discussion: ${lastQuestionPrompt}`,
        variables,
        history.slice(-2).map(h => ({ sender: h.sender, text: h.text }))
      );

      // 4. Append repeated prompt to history so the flow can resume naturally
      history.push({
        id: generateId(),
        sender: 'assistant',
        text: rephrasedPrompt,
        timestamp: new Date().toISOString()
      });

      // Combine answer and the prompt for the user
      const combinedReply = `${qCheck.answer}\n\n${rephrasedPrompt}`;

      return {
        reply: combinedReply,
        state: {
          sessionId: state.sessionId,
          currentNodeId, // State stays on the EXACT same node
          variables,
          history,
          currentIntent: null,
          progress: calculateProgress(currentNodeId)
        }
      };
    }

    // If it's NOT an out-of-flow question, append user message to history and continue flow evaluation
    const userMsgId = generateId();
    history.push({
      id: userMsgId,
      sender: 'user',
      text: trimmedUserMsg,
      timestamp: new Date().toISOString()
    });

    const currentNode = nodes[currentNodeId];
    if (!currentNode) {
      throw new Error(`Invalid state: node ${currentNodeId} not found`);
    }

    // Process evaluation if the current resting node expects input
    if (currentNode.type === 'condition') {
      // Classify the intent
      const intent = await classifyIntent(trimmedUserMsg, lastQuestionPrompt);
      currentIntent = intent;

      // Store intent on the user's history message for telemetry
      const lastUserMsg = history[history.length - 1];
      if (lastUserMsg) {
        lastUserMsg.intent = intent;
      }

      if (currentNodeId === 'node-24' && intent === 'no') {
        // The user rejected the summary. Move into the JSON-driven correction selector.
        currentNodeId = flow.correctionFlow.confirmationNodeId;
      } else {
        // Transition based on classification branch
        const nextNodeId = currentNode.branches[intent];
        if (nextNodeId && nodes[nextNodeId]) {
          currentNodeId = nextNodeId;
        } else {
          // Fallback to start if invalid branch
          currentNodeId = flow.startNodeId;
        }
      }
    } else if (currentNode.type === 'collect') {
      if (currentNodeId === 'node-confirm-no-collect') {
        let matchedField: string | null = null;
        let newValue: string | null = null;
        let config: any = null;

        // 1. Try Gemini LLM-based detection first
        try {
          const llmCheck = await detectCorrectionField(trimmedUserMsg, variables);
          if (llmCheck.variableName && flow.correctionFlow.editableFields[llmCheck.variableName]) {
            matchedField = llmCheck.variableName;
            newValue = llmCheck.newValue;
            config = flow.correctionFlow.editableFields[matchedField];
          }
        } catch (err) {
          console.warn("LLM detectCorrectionField failed/timed out, using local heuristic fallback:", err);
        }

        // 2. Fall back to local alias-based match if LLM did not match a valid field
        if (!matchedField) {
          const fallbackMatch = resolveCorrectionField(trimmedUserMsg);
          if (fallbackMatch) {
            matchedField = fallbackMatch.fieldKey;
            config = flow.correctionFlow.editableFields[matchedField];
          }
        }

        if (!matchedField || !config) {
          // If no field matched, repeat the confirm-no prompt
          currentNodeId = flow.correctionFlow.confirmationNodeId;
        } else {
          // A field was matched!
          if (newValue !== null && newValue.trim() !== '') {
            // Case A: User provided the corrected value directly in their message!
            variables[matchedField] = newValue;
            state.correctionField = null; // Clear correction field
            
            // Loop back to the summary node directly
            currentNodeId = flow.correctionFlow.summaryNodeId;
          } else {
            // Case B: User specified the field but did not provide the value. Navigate to the collect node and ask correctionPrompt.
            state.correctionField = matchedField;

            const reply = await generatePrompt(
              config.correctionPrompt,
              variables,
              history.map(h => ({ sender: h.sender, text: h.text }))
            );

            history.push({
              id: generateId(),
              sender: 'assistant',
              text: reply,
              timestamp: new Date().toISOString()
            });

            return {
              reply,
              state: {
                ...state,
                currentNodeId: config.collectNodeId,
                history,
                variables,
                progress: calculateProgress(config.collectNodeId),
                correctionField: matchedField
              }
            };
          }
        }
      } else {
        // Extract structured entity instead of raw text
        const extractedValue = await extractEntity(
          currentNode.variable,
          trimmedUserMsg,
          history[history.length - 2]?.text || ''
        );

        // Validate the extracted value
        const isValid = await validateEntity(currentNode.variable, extractedValue);

        if (!isValid) {
          // Validation failed! Stay on current node and show error prompt
          const validationErrorPrompt = validationErrorPrompts[currentNode.variable] || "Please enter a valid value.";

          const reply = await generatePrompt(
            validationErrorPrompt,
            variables,
            history.map(h => ({ sender: h.sender, text: h.text }))
          );

          history.push({
            id: generateId(),
            sender: 'assistant',
            text: reply,
            timestamp: new Date().toISOString()
          });

          return {
            reply,
            state: {
              ...state,
              currentNodeId, // Stay on the exact same collect node!
              history,
              variables,
              progress: calculateProgress(currentNodeId)
            }
          };
        }

        variables[currentNode.variable] = extractedValue;

        if (state.correctionField === currentNode.variable) {
          // We were in a correction loop! Jump directly back to the summary node.
          currentNodeId = flow.correctionFlow.summaryNodeId;
          // Clear the correction field
          state.correctionField = null;
        } else {
          // Transition to next node
          const nextNodeId = currentNode.next;
          if (nextNodeId && nodes[nextNodeId]) {
            currentNodeId = nextNodeId;
          } else {
            currentNodeId = 'node-end';
          }
        }
      }
    }
  }

  // 2. Loop and execute prompt nodes until we hit a node that requires user input
  let assistantOutputParts: string[] = [];

  while (true) {
    const node = nodes[currentNodeId];
    if (!node) {
      break;
    }

    if (node.type === 'prompt') {
      let nodeText = node.text;

      // If the intent was unclear on initial check, prefix with natural rephrasing apology
      if (currentIntent === 'unclear' && node.id === 'node-1') {
        nodeText = "I'm sorry, I didn't quite catch that. Are you interested in our AI solutions?";
      }

      // Generate the natural phrasing prompt
      const formattedText = await generatePrompt(
        nodeText,
        variables,
        history.map(h => ({ sender: h.sender, text: h.text }))
      );

      assistantOutputParts.push(formattedText);

      // Record this assistant message in history
      history.push({
        id: generateId(),
        sender: 'assistant',
        text: formattedText,
        timestamp: new Date().toISOString()
      });

      // Transition to the next node. During correction flow, advance to the mapped collect node.
      const correctionConfig = getCorrectionFieldConfig(state.correctionField);

      if (correctionConfig && node.id === correctionConfig.promptNodeId) {
        currentNodeId = correctionConfig.collectNodeId;
        break; // wait for the user's corrected value
      }

      if (node.next && nodes[node.next]) {
        currentNodeId = node.next;
      } else {
        break;
      }
    } else {
      // If the next node is a condition or collect node, we pause and wait for the user's input.
      break;
    }
  }

  // Combine assistant prompt parts if multiple consecutive prompt nodes executed
  const reply = assistantOutputParts.join('\n\n');

  // Return updated state
  const updatedState: ConversationState = {
    sessionId: state.sessionId,
    currentNodeId,
    variables,
    history,
    currentIntent,
    progress: calculateProgress(currentNodeId),
    correctionField: state.correctionField || null
  };

  return {
    reply,
    state: updatedState
  };
}
