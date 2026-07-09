/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type NodeType = 'prompt' | 'condition' | 'collect';

export interface BaseNode {
  id: string;
  type: NodeType;
}

export interface PromptNode extends BaseNode {
  type: 'prompt';
  text: string;
  next: string | null;
}

export interface ConditionNode extends BaseNode {
  type: 'condition';
  branches: {
    yes: string;
    no: string;
    unclear: string;
  };
}

export interface CollectNode extends BaseNode {
  type: 'collect';
  variable: string;
  next: string | null;
}

export type FlowNode = PromptNode | ConditionNode | CollectNode;

export interface FlowDefinition {
  startNodeId: string;
  nodes: Record<string, FlowNode>;
  correctionFlow: CorrectionFlowConfig;
}

export interface CorrectionFieldConfig {
  label: string;
  aliases: string[];
  promptNodeId: string;
  collectNodeId: string;
  correctionPrompt: string;
}

export interface CorrectionFlowConfig {
  summaryNodeId: string;
  confirmationNodeId: string;
  selectorNodeId: string;
  editableFields: Record<string, CorrectionFieldConfig>;
}

export interface HistoryMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  intent?: 'yes' | 'no' | 'unclear' | null;
}

export interface ConversationState {
  sessionId: string;
  currentNodeId: string;
  variables: Record<string, string>;
  history: HistoryMessage[];
  currentIntent?: 'yes' | 'no' | 'unclear' | null;
  progress: number; // 0 to 100 percentage
  correctionField?: string | null;
}
