/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FlowDefinition } from '../types';

export const flow: FlowDefinition = {
  startNodeId: "node-1",
  correctionFlow: {
    summaryNodeId: 'node-23',
    confirmationNodeId: 'node-confirm-no',
    selectorNodeId: 'node-confirm-no-collect',
    editableFields: {
      product: {
        label: 'Selected Solution',
        aliases: ['selected solution', 'solution', 'product', 'selected product'],
        promptNodeId: 'node-3',
        collectNodeId: 'node-4',
        correctionPrompt: 'Which core solution are you interested in exploring? (AI Agents, Chatbots, Voice AI, or Automation)'
      },
      company: {
        label: 'Company',
        aliases: ['company', 'company name', 'business name'],
        promptNodeId: 'node-5',
        collectNodeId: 'node-6',
        correctionPrompt: 'What is the correct official name of your company?'
      },
      teamSize: {
        label: 'Team Size',
        aliases: ['team size', 'company size', 'size', 'team'],
        promptNodeId: 'node-7',
        collectNodeId: 'node-8',
        correctionPrompt: 'What is the correct size of your team? (e.g. Under 10, 10-50, 50-250, or 250+)'
      },
      industry: {
        label: 'Industry',
        aliases: ['industry', 'vertical'],
        promptNodeId: 'node-9',
        collectNodeId: 'node-10',
        correctionPrompt: 'What is the correct industry sector that your company operates in?'
      },
      challenges: {
        label: 'Challenges',
        aliases: ['challenges', 'challenge', 'pain points', 'problem'],
        promptNodeId: 'node-11',
        collectNodeId: 'node-12',
        correctionPrompt: 'What are the correct operational or conversational challenges you want to solve?'
      },
      budget: {
        label: 'Budget',
        aliases: ['budget', 'annual budget', 'project budget'],
        promptNodeId: 'node-13',
        collectNodeId: 'node-14',
        correctionPrompt: 'What is the correct approximate annual budget for this project?'
      },
      timeline: {
        label: 'Timeline',
        aliases: ['timeline', 'launch timeline', 'timeframe', 'schedule'],
        promptNodeId: 'node-15',
        collectNodeId: 'node-16',
        correctionPrompt: 'What is your correct estimated launch timeline? (e.g. Immediately, 1-3 months, 3-6 months, or just exploring)'
      },
      demoDate: {
        label: 'Demo Date',
        aliases: ['demo date', 'preferred demo date', 'date', 'day'],
        promptNodeId: 'node-17',
        collectNodeId: 'node-18',
        correctionPrompt: 'What is your preferred date or day of the week for the live demo?'
      },
      name: {
        label: 'Name',
        aliases: ['name', 'full name', 'your name'],
        promptNodeId: 'node-19',
        collectNodeId: 'node-20',
        correctionPrompt: 'What is your correct full name?'
      },
      email: {
        label: 'Email',
        aliases: ['email', 'business email', 'work email', 'email address'],
        promptNodeId: 'node-21',
        collectNodeId: 'node-22',
        correctionPrompt: 'What is the correct business email address to send the demo invite to?'
      }
    }
  },
  nodes: {
    "node-1": {
      id: "node-1",
      type: "prompt",
      text: "Hello! I am FlowPilot, your production-grade conversational assistant. Are you interested in upgrading your business operations with our bespoke AI flow solutions?",
      next: "node-2"
    },
    "node-2": {
      id: "node-2",
      type: "condition",
      branches: {
        yes: "node-3",
        no: "node-exit-no",
        unclear: "node-1"
      }
    },
    "node-3": {
      id: "node-3",
      type: "prompt",
      text: "Fantastic! To build the perfect solution, which of our key core products are you interested in exploring? We specialize in: AI Agents, Chatbots, Voice AI, or Automation.",
      next: "node-4"
    },
    "node-4": {
      id: "node-4",
      type: "collect",
      variable: "product",
      next: "node-5"
    },
    "node-5": {
      id: "node-5",
      type: "prompt",
      text: "Excellent choice. To help customize our scale, what is your company's official name?",
      next: "node-6"
    },
    "node-6": {
      id: "node-6",
      type: "collect",
      variable: "company",
      next: "node-7"
    },
    "node-7": {
      id: "node-7",
      type: "prompt",
      text: "Understood. What is your team's approximate size? (e.g., Under 10, 10-50, 50-250, or 250+)",
      next: "node-8"
    },
    "node-8": {
      id: "node-8",
      type: "collect",
      variable: "teamSize",
      next: "node-9"
    },
    "node-9": {
      id: "node-9",
      type: "prompt",
      text: "Great! What industry does {{company}} operate in?",
      next: "node-10"
    },
    "node-10": {
      id: "node-10",
      type: "collect",
      variable: "industry",
      next: "node-11"
    },
    "node-11": {
      id: "node-11",
      type: "prompt",
      text: "Got it. What are the key conversational or operational challenges you are looking to solve with {{product}}?",
      next: "node-12"
    },
    "node-12": {
      id: "node-12",
      type: "collect",
      variable: "challenges",
      next: "node-13"
    },
    "node-13": {
      id: "node-13",
      type: "prompt",
      text: "Understood. To match you with the right technical tier, what is your approximate annual budget for this project?",
      next: "node-14"
    },
    "node-14": {
      id: "node-14",
      type: "collect",
      variable: "budget",
      next: "node-15"
    },
    "node-15": {
      id: "node-15",
      type: "prompt",
      text: "Valuable context. What is your estimated launch timeline? (e.g., Immediately, 1-3 months, 3-6 months, or just exploring)",
      next: "node-16"
    },
    "node-16": {
      id: "node-16",
      type: "collect",
      variable: "timeline",
      next: "node-17"
    },
    "node-17": {
      id: "node-17",
      type: "prompt",
      text: "Let's schedule a 15-minute live interactive demonstration of our system. What is your preferred date or day of the week for this session?",
      next: "node-18"
    },
    "node-18": {
      id: "node-18",
      type: "collect",
      variable: "demoDate",
      next: "node-19"
    },
    "node-19": {
      id: "node-19",
      type: "prompt",
      text: "Perfect. Who should we address during our demo? May I have your full name?",
      next: "node-20"
    },
    "node-20": {
      id: "node-20",
      type: "collect",
      variable: "name",
      next: "node-21"
    },
    "node-21": {
      id: "node-21",
      type: "prompt",
      text: "Thank you, {{name}}! And what is the best business email address to send the demo invite and customized architecture blueprint?",
      next: "node-22"
    },
    "node-22": {
      id: "node-22",
      type: "collect",
      variable: "email",
      next: "node-23"
    },
    "node-23": {
      id: "node-23",
      type: "prompt",
      text: "Brilliant! Here is a summary of the details I've gathered:\n\n• **Name**: {{name}}\n• **Email**: {{email}}\n• **Company**: {{company}}\n• **Industry**: {{industry}}\n• **Team Size**: {{teamSize}}\n• **Selected Solution**: {{product}}\n• **Challenges**: {{challenges}}\n• **Annual Budget**: {{budget}}\n• **Timeline**: {{timeline}}\n• **Preferred Demo Date**: {{demoDate}}\n\nDoes this information look correct?",
      next: "node-24"
    },
    "node-24": {
      id: "node-24",
      type: "condition",
      branches: {
        yes: "node-confirm-yes",
        no: "node-confirm-no",
        unclear: "node-23"
      }
    },
    "node-confirm-yes": {
      id: "node-confirm-yes",
      type: "prompt",
      text: "Wonderful! Your lead profile is verified. Our specialist will reach out to you at {{email}} with details for your demo on {{demoDate}}. Have an amazing day!",
      next: "node-end"
    },
    "node-confirm-no": {
      id: "node-confirm-no",
      type: "prompt",
      text: "No problem! Let's get that corrected. Which field is incorrect, or what is the correct value?",
      next: "node-confirm-no-collect"
    },
    "node-confirm-no-collect": {
      id: "node-confirm-no-collect",
      type: "collect",
      variable: "correction_input",
      next: "node-23"
    },
    "node-exit-no": {
      id: "node-exit-no",
      type: "prompt",
      text: "No worries! If you ever need production-grade conversational automation, FlowPilot is always here. Have a great day!",
      next: "node-end"
    },
    "node-end": {
      id: "node-end",
      type: "prompt",
      text: "The FlowPilot session is complete. Feel free to start a new chat if you'd like to simulate another flow!",
      next: null
    }
  }
};

export const validationErrorPrompts: Record<string, string> = {
  product: "I couldn't recognize that product. We specialize in: AI Agents, Chatbots, Voice AI, or Automation. Which one are you interested in?",
  company: "I didn't catch your company name. Could you please specify the official name of your company?",
  teamSize: "Please specify a valid team size category (e.g. Under 10, 10-50, 50-250, or 250+).",
  industry: "I couldn't recognize the industry. Which sector does your company operate in? (e.g. Tech, Healthcare, Finance)",
  challenges: "Could you tell me a bit more about the operational or conversational challenges you are looking to solve?",
  budget: "Could you provide an approximate budget? For example:\n• ₹5 lakh\n• ₹10 lakh\n• ₹25 lakh",
  timeline: "Please provide an estimated timeline (e.g. Immediately, 1-3 months, 3-6 months, or just exploring).",
  demoDate: "I couldn't recognize a valid date or day. Please provide a date like:\n• Tomorrow\n• Friday\n• 12 July 2026\n• Next Monday",
  name: "Please provide your full name so we know who to address.",
  email: "Please enter a valid business email address. For example: name@company.com"
};
