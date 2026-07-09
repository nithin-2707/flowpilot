/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { processMessage, initializeSession } from '../src/flow/flowEngine';
import * as gemini from '../src/llm/geminiWrapper';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';

// Mock the Gemini wrapper module
jest.mock('../src/llm/geminiWrapper', () => {
  return {
    classifyIntent: jest.fn(),
    generatePrompt: jest.fn(),
    detectAndAnswerOutofFlowQuestion: jest.fn(),
    extractEntity: jest.fn(),
    detectCorrectionField: jest.fn(),
    validateEntity: jest.fn()
  };
});

const mockedGeneratePrompt = gemini.generatePrompt as jest.MockedFunction<typeof gemini.generatePrompt>;
const mockedClassifyIntent = gemini.classifyIntent as jest.MockedFunction<typeof gemini.classifyIntent>;
const mockedDetectAndAnswerOutofFlowQuestion = gemini.detectAndAnswerOutofFlowQuestion as jest.MockedFunction<typeof gemini.detectAndAnswerOutofFlowQuestion>;
const mockedExtractEntity = gemini.extractEntity as jest.MockedFunction<typeof gemini.extractEntity>;
const mockedDetectCorrectionField = gemini.detectCorrectionField as jest.MockedFunction<typeof gemini.detectCorrectionField>;
const mockedValidateEntity = gemini.validateEntity as jest.MockedFunction<typeof gemini.validateEntity>;

describe('FlowPilot Flow Engine Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGeneratePrompt.mockImplementation(async (text: string, variables?: Record<string, string>) => {
      let substituted = text;
      for (const [key, value] of Object.entries(variables || {})) {
        substituted = substituted.replace(new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'gi'), value);
      }
      return substituted;
    });
    mockedClassifyIntent.mockResolvedValue('no');
    mockedDetectAndAnswerOutofFlowQuestion.mockResolvedValue({ isUnrelated: false });
    mockedExtractEntity.mockImplementation(async (_variableName: string, userMessage: string) => userMessage.trim());
    mockedDetectCorrectionField.mockResolvedValue({ variableName: null, newValue: null });
    mockedValidateEntity.mockResolvedValue(true);
  });

  test('Variable substitution works on the current flow prompt nodes', async () => {
    const state = initializeSession('test-session-1');
    state.variables.name = 'Nithin';
    state.currentNodeId = 'node-21';

    const result = await processMessage(state, null);

    expect(result.reply).toContain('Thank you, Nithin! And what is the best business email address to send the demo invite and customized architecture blueprint?');
    expect(result.state.currentNodeId).toBe('node-22');
    expect(gemini.generatePrompt).toHaveBeenCalled();
  });

  test('Branching works when classifyIntent returns no', async () => {
    const state = initializeSession('test-session-2');
    state.currentNodeId = 'node-2';

    const result = await processMessage(state, "I don't want AI solutions");

    expect(result.state.currentNodeId).toBe('node-end'); 
    expect(result.reply).toContain("No worries! If you ever need production-grade conversational automation, FlowPilot is always here. Have a great day!");
    expect(result.reply).toContain('The FlowPilot session is complete. Feel free to start a new chat if you\'d like to simulate another flow!');
    expect(gemini.classifyIntent).toHaveBeenCalled();
  });

  test('Collect nodes store extracted values and advance to the next node', async () => {
    mockedExtractEntity.mockImplementation(async (variableName: string, userMessage: string) => {
      if (variableName === 'product') return 'Chatbots';
      return userMessage.trim();
    });

    const state = initializeSession('test-session-3');
    state.currentNodeId = 'node-4';

    const result = await processMessage(state, 'Chatbots');

    expect(result.state.variables.product).toBe('Chatbots');
    expect(result.state.currentNodeId).toBe('node-6'); 
    expect(result.reply).toContain('Excellent choice. To help customize our scale, what is your company\'s official name?');
    expect(gemini.extractEntity).toHaveBeenCalledWith('product', 'Chatbots', expect.any(String));
  });

  test('Correction flow re-asks the selected field, collects the new value, and returns to confirmation', async () => {
    mockedExtractEntity.mockImplementation(async (variableName: string, userMessage: string) => {
      if (variableName === 'email') return userMessage.trim();
      return userMessage.trim();
    });

    const state = initializeSession('test-session-4');
    state.currentNodeId = 'node-24';
    state.variables = {
      name: 'Nithin',
      email: 'old@example.com',
      company: 'Acme Corp',
      industry: 'Software',
      teamSize: '10-50',
      product: 'Chatbots',
      challenges: 'Too many manual responses',
      budget: '$50,000/yr',
      timeline: '1-3 months',
      demoDate: 'Next Monday'
    };
    state.history.push({
      id: 'summary-assistant',
      sender: 'assistant',
      text: 'Brilliant! Here is a summary of the details I\'ve gathered:\n\n• **Name**: Nithin\n• **Email**: old@example.com\n• **Company**: Acme Corp\n• **Industry**: Software\n• **Team Size**: 10-50\n• **Selected Solution**: Chatbots\n• **Challenges**: Too many manual responses\n• **Annual Budget**: $50,000/yr\n• **Timeline**: 1-3 months\n• **Preferred Demo Date**: Next Monday\n\nDoes this information look correct?',
      timestamp: new Date().toISOString()
    });

    const rejectedSummary = await processMessage(state, 'No');
    expect(rejectedSummary.reply).toContain('Which field is incorrect, or what is the correct value?');
    expect(rejectedSummary.state.currentNodeId).toBe('node-confirm-no-collect');

    const fieldSelection = await processMessage(rejectedSummary.state, 'Email');
    expect(fieldSelection.reply).toContain('What is the correct business email address to send the demo invite to?');
    expect(fieldSelection.state.currentNodeId).toBe('node-22');

    const collectedEmail = await processMessage(fieldSelection.state, 'new@example.com');
    expect(collectedEmail.state.variables.email).toBe('new@example.com');
    expect(collectedEmail.reply).toContain('Brilliant! Here is a summary of the details I\'ve gathered:');
    expect(collectedEmail.reply).toContain('new@example.com');
    expect(collectedEmail.state.currentNodeId).toBe('node-24');

    mockedClassifyIntent.mockResolvedValueOnce('yes');
    const confirmedSummary = await processMessage(collectedEmail.state, 'Yes');
    expect(confirmedSummary.state.currentNodeId).toBe('node-end');
    expect(confirmedSummary.reply).toContain('Wonderful! Your lead profile is verified.');
  });

  test('Direct correction flow updates variables immediately and returns to summary', async () => {
    mockedDetectCorrectionField.mockResolvedValueOnce({
      variableName: 'email',
      newValue: 'direct-correct@example.com'
    });

    const state = initializeSession('test-session-5');
    state.currentNodeId = 'node-confirm-no-collect';
    state.variables = {
      name: 'Nithin',
      email: 'old@example.com',
      company: 'Acme Corp'
    };

    const result = await processMessage(state, 'My email is direct-correct@example.com');

    expect(result.state.variables.email).toBe('direct-correct@example.com');
    expect(result.state.currentNodeId).toBe('node-24'); // summary confirm condition node
    expect(result.reply).toContain('direct-correct@example.com');
  });

  test('Validation fails on invalid input, staying on current node and returning validation error prompt', async () => {
    // Mock validateEntity to return false (invalid) for the email field
    mockedValidateEntity.mockResolvedValueOnce(false);

    const state = initializeSession('test-session-6');
    state.currentNodeId = 'node-22'; // Email collect node

    const result = await processMessage(state, 'hello');

    expect(result.state.currentNodeId).toBe('node-22'); // Should stay on node-22!
    expect(result.reply).toContain('Please enter a valid business email address.'); // Should show email validation prompt
  });
});
