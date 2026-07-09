/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

/**
 * Returns the lazily initialized GoogleGenAI client instance.
 * Fails fast with a clear error message only when first called.
 */
function getAI(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, errorMessage: string): Promise<T> {
  let timeoutId: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(errorMessage));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutId);
  });
}

/**
 * Executes a generateContent call with a prioritized list of models.
 * If the primary model fails (e.g. timeout, 503 high demand), it gracefully
 * falls back to the next model in the list.
 */
async function generateContentWithFallback(
  contents: any,
  config: any,
  models: string[] = ['gemini-3.5-flash', 'gemini-2.5-flash']
): Promise<any> {
  const ai = getAI();
  let lastError: any = null;

  for (const model of models) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents,
          config
        }),
        3000,
        `Timeout calling model ${model}`
      );
      return response;
    } catch (err: any) {
      console.warn(`Model "${model}" failed, trying next fallback. Error:`, err.message || err);
      lastError = err;
    }
  }

  throw lastError || new Error('All models failed to generate content');
}

/**
 * Uses Gemini to classify the user's reply into 'yes', 'no', or 'unclear'.
 */
export async function classifyIntent(
  userMessage: string,
  contextPrompt?: string
): Promise<'yes' | 'no' | 'unclear'> {
  try {
    const systemInstruction = `You are an intent classifier for a lead qualification chatbot.
Categorize the user's latest response into one of three intents: 'yes', 'no', or 'unclear'.

Definitions:
- 'yes': The user agrees, gives confirmation, says yes, sure, absolutely, yeah, I am interested, etc.
- 'no': The user disagrees, says no, nope, not interested, decline, negative, etc.
- 'unclear': Anything else, or if the user's answer is ambiguous, off-topic, or doesn't directly answer the question.

Context:
The question that was asked to the user: "${contextPrompt || 'Are you interested in our AI solutions?'}"
The user's response: "${userMessage}"`;

    const response = await generateContentWithFallback(
      "Categorize the response.",
      {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intent: {
              type: Type.STRING,
              description: "The classified intent: 'yes', 'no', or 'unclear'"
            }
          },
          required: ["intent"]
        }
      }
    );

    const resultText = response.text?.trim() || "";
    const parsed = JSON.parse(resultText);
    const intent = parsed.intent?.toLowerCase();
    
    if (intent === 'yes' || intent === 'no' || intent === 'unclear') {
      return intent;
    }
    return 'unclear';
  } catch (error) {
    console.error("Gemini classification failed, using heuristic fallback:", error);
    
    // Heuristic fallback
    const msg = userMessage.toLowerCase().trim();
    if (['yes', 'yeah', 'y', 'sure', 'ok', 'absolutely', 'yup', 'indeed', 'i am', 'interested', 'please'].some(w => msg.includes(w))) {
      return 'yes';
    }
    if (['no', 'nope', 'n', 'not', 'never', 'decline', 'negative', 'dont', 'don\'t'].some(w => msg.includes(w))) {
      return 'no';
    }
    return 'unclear';
  }
}

/**
 * Deterministically substitutes variables and uses Gemini to naturally rephrase
 * a prompt node's text so it flows elegantly based on the chat history.
 */
export async function generatePrompt(
  templateText: string,
  variables: Record<string, string>,
  conversationHistory: { sender: 'user' | 'assistant'; text: string }[]
): Promise<string> {
  // 1. Perform 100% deterministic variable substitution first
  let substituted = templateText;
  for (const [key, val] of Object.entries(variables)) {
    substituted = substituted.replace(new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'gi'), val);
  }

  // If there's no conversation history, or if it's a fallback situation, return the substituted text
  if (conversationHistory.length === 0) {
    return substituted;
  }

  try {
    const historyContext = conversationHistory
      .slice(-4)
      .map(h => `${h.sender === 'user' ? 'User' : 'Assistant'}: ${h.text}`)
      .join('\n');

    const systemInstruction = `You are a conversational copywriting assistant. Your job is to rephrase a draft chat prompt to sound extremely natural, friendly, and conversational based on the history.

Strict Constraints:
1. You MUST preserve the exact same meaning, questions, or facts requested.
2. You MUST preserve any names, emails, or stored details (e.g. if the draft is "Thanks Nithin! Our team will contact you at nithin@example.com.", you MUST keep the name "Nithin" and email "nithin@example.com").
3. Do NOT add any extra unrequested questions or information.
4. Keep it short, conversational, and direct.

Chat History:
${historyContext}

Draft Prompt to Rephrase: "${substituted}"`;

    const response = await generateContentWithFallback(
      "Rephrase the prompt naturally.",
      {
        systemInstruction,
        temperature: 0.7,
      }
    );

    const rephrased = response.text?.trim();
    if (rephrased) {
      return rephrased;
    }
    return substituted;
  } catch (error) {
    // If Gemini is not set up or fails, return the robustly substituted prompt
    return substituted;
  }
}

/**
 * Detects if a user message is an unrelated/out-of-flow question or an off-topic query.
 * If so, generates a natural answer to it.
 */
export async function detectAndAnswerOutofFlowQuestion(
  userMessage: string,
  lastAssistantPrompt: string,
  conversationHistory: { sender: 'user' | 'assistant'; text: string }[]
): Promise<{ isUnrelated: boolean; answer?: string }> {
  try {
    const historyContext = conversationHistory
      .slice(-4)
      .map(h => `${h.sender === 'user' ? 'User' : 'Assistant'}: ${h.text}`)
      .join('\n');

    const systemInstruction = `You are an out-of-flow query detector and responder for a lead qualification chatbot.
Your task is to analyze the user's latest response and determine if they are asking an unrelated, off-topic, or informative question (e.g., "What is Voice AI?", "Why should I use chatbots?", "Who are you?", "What is the meaning of life?", "Are you human?") INSTEAD of answering the question asked by the assistant.

Rules:
1. If the user's message is answering the assistant's previous question (even briefly, or saying yes/no, or giving their name/budget/email, e.g., "Acme", "I am", "$50k", "no thanks", "John"), classify it as NOT unrelated. Set isUnrelated to false.
2. If the user is asking an informative, definitions, or general question that is unrelated to their direct lead details, classify it as unrelated (isUnrelated: true) and write a natural, concise, and helpful answer in 1-2 sentences.

Context:
Assistant's previous question/prompt: "${lastAssistantPrompt}"
User's latest message: "${userMessage}"

Chat history for context:
${historyContext}`;

    const response = await generateContentWithFallback(
      "Evaluate if the user is asking an out-of-flow question.",
      {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isUnrelated: {
              type: Type.BOOLEAN,
              description: "True if the user is asking an unrelated/off-topic question instead of answering the prompt."
            },
            answer: {
              type: Type.STRING,
              description: "A natural, helpful, 1-2 sentence answer to the user's question. Leave empty if isUnrelated is false."
            }
          },
          required: ["isUnrelated"]
        }
      }
    );

    const resultText = response.text?.trim() || "";
    const parsed = JSON.parse(resultText);
    
    if (parsed.isUnrelated && parsed.answer) {
      return {
        isUnrelated: true,
        answer: parsed.answer
      };
    }
    return { isUnrelated: false };
  } catch (error) {
    console.error("Out-of-flow detection failed:", error);
    // Safe fallback - if it fails, treat it as part of flow
    return { isUnrelated: false };
  }
}

/**
 * Uses Gemini to extract a clean entity value for a specific variable from the user's raw message.
 */
export async function extractEntity(
  variableName: string,
  userMessage: string,
  lastAssistantPrompt: string
): Promise<string> {
  try {
    const systemInstruction = `You are an information extraction assistant for a lead qualification system.
Your job is to extract the clean, single-value representation of the variable "${variableName}" from the user's message.

Target variables and guidelines:
- "name": Extract the person's clean full name or first name (e.g. "Nithin Kumar").
- "email": Extract only the valid email address (e.g. "nithin@example.com").
- "product": Extract the selected solution (one of "AI Agents", "Chatbots", "Voice AI", "Automation").
- "company": Extract the clean company name (e.g. "Acme Corp").
- "teamSize": Extract the team size or team size category (e.g. "10-50").
- "industry": Extract the clean industry name (e.g. "Software").
- "challenges": Extract a concise summary of the challenges described by the user (e.g. "Low conversation rates on website").
- "budget": Extract the budget amount, cleanly formatted (e.g. "$50,000/yr").
- "timeline": Extract the launch timeline (e.g. "1-3 months").
- "demoDate": Extract the preferred demo date or day of the week (e.g. "Next Monday" or "July 15th").

Rules:
1. ONLY return the clean extracted value. Do NOT include any sentences, introductory text, or conversational words.
2. If you cannot find any relevant value for the variable, just return the user's message as-is.

Assistant's prompt: "${lastAssistantPrompt}"
User's message: "${userMessage}"`;

    const response = await generateContentWithFallback(
      `Extract ${variableName}`,
      {
        systemInstruction,
        temperature: 0.1,
      }
    );

    const extracted = response.text?.trim();
    if (extracted) {
      return extracted;
    }
    return userMessage.trim();
  } catch (error) {
    console.error(`Entity extraction failed for ${variableName}:`, error);
    return userMessage.trim();
  }
}

/**
 * Analyzes the user's rejection/correction message to detect which field was wrong,
 * and if they already provided a new value, extracts it.
 */
export async function detectCorrectionField(
  userMessage: string,
  variables: Record<string, string>
): Promise<{ variableName: string | null; newValue: string | null }> {
  try {
    const variablesFormatted = Object.entries(variables)
      .map(([k, v]) => `- "${k}": currently "${v}"`)
      .join('\n');

    const systemInstruction = `You are a data validation assistant for a lead qualification chatbot.
The user has just rejected the final lead summary. Analyze their message to determine WHICH field they claim is incorrect, and whether they provided a correction/new value directly in their message.

The valid variable names are:
- "name"
- "email"
- "product"
- "company"
- "teamSize"
- "industry"
- "challenges"
- "budget"
- "timeline"
- "demoDate"

Current values:
${variablesFormatted}

Rules:
1. Identify which variable they are talking about. If you cannot identify the variable, set "variableName" to null.
2. If the user provided the corrected/new value in their message (e.g., "My email is nithin@gmail.com", "The team size is 100", "Acme Inc"), extract it cleanly and place it in "newValue".
3. If they did NOT provide the new value (e.g., "The budget is wrong", "No, the demo date is not correct", "wrong product"), set "newValue" to null.

User message: "${userMessage}"`;

    const response = await generateContentWithFallback(
      "Detect correction field and value.",
      {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            variableName: {
              type: Type.STRING,
              nullable: true,
              description: "The name of the variable being corrected, or null if not identified."
            },
            newValue: {
              type: Type.STRING,
              nullable: true,
              description: "The newly provided value for the variable, or null if not provided."
            }
          },
          required: ["variableName", "newValue"]
        }
      }
    );

    const resultText = response.text?.trim() || "";
    const parsed = JSON.parse(resultText);
    
    return {
      variableName: parsed.variableName || null,
      newValue: parsed.newValue || null
    };
  } catch (error) {
    console.error("detectCorrectionField failed:", error);
    return { variableName: null, newValue: null };
  }
}

/**
 * Validates if the extracted entity is a meaningful, non-filler value for the target variable.
 */
export async function validateEntity(
  variableName: string,
  value: string
): Promise<boolean> {
  const val = value.toLowerCase().trim();
  const fillers = ['yes', 'no', 'okay', 'ok', 'sure', 'hello', 'hi', 'yup', 'nope', 'thanks', 'thank you', 'fine', 'indeed', 'please', 'correct'];

  if (fillers.includes(val)) {
    return false;
  }

  if (variableName === 'email') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  }

  if (variableName === 'product') {
    const products = ['ai agents', 'chatbots', 'voice ai', 'automation', 'agent', 'bot', 'solution'];
    return products.some(p => val.includes(p));
  }

  if (variableName === 'teamSize') {
    if (/\d+/.test(val)) return true;
    const teamCats = ['under', '10', '50', '250', 'size', 'team', 'employees', 'people'];
    return teamCats.some(c => val.includes(c));
  }

  if (variableName === 'budget') {
    if (/\d+/.test(val)) return true;
    const budgetWords = ['lakh', 'crore', 'thousand', 'million', 'billion', 'k', 'm', 'usd', 'inr', 'rs', 'budget', 'euro', 'explore'];
    return budgetWords.some(w => val.includes(w));
  }

  if (variableName === 'demoDate') {
    const dateWords = ['tomorrow', 'today', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'next', 'week', 'july', 'august', 'september', 'october', 'november', 'december', 'january', 'february', 'march', 'april', 'may', 'june', 'date', 'day'];
    if (/\d+/.test(val)) return true;
    return dateWords.some(w => val.includes(w));
  }

  try {
    const systemInstruction = `You are a validation assistant for a conversational flow engine.
Your task is to analyze the value and determine if it is a VALID, meaningful input for the variable "${variableName}".

Variable definitions:
- "name": A person's name (should not be filler like "yes", "hello", "ok").
- "email": A valid email address (must contain @ and a domain).
- "product": A selection of a product/solution (e.g. "AI Agents", "Chatbots", "Voice AI", "Automation").
- "company": A company name.
- "teamSize": Team size range or number of employees.
- "industry": An industry sector.
- "challenges": Operational challenges or pain points.
- "budget": A monetary amount, budget category, or budget expression.
- "timeline": Launch timeframe.
- "demoDate": A specific day, date, or date expression (e.g. "Next Friday", "July 12").

Value to validate: "${value}"`;

    const response = await generateContentWithFallback(
      "Evaluate validation.",
      {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: {
              type: Type.BOOLEAN,
              description: "True if the value is a valid, non-filler input for the target variable."
            }
          },
          required: ["isValid"]
        }
      }
    );

    const resultText = response.text?.trim() || "";
    const parsed = JSON.parse(resultText);
    return !!parsed.isValid;
  } catch (error) {
    console.error("Gemini validation failed, using fallback:", error);
    return !fillers.includes(val);
  }
}


