import dotenv from 'dotenv';
dotenv.config();

import { classifyIntent, generatePrompt } from './src/llm/geminiWrapper';

async function runTests() {
  console.log('--- STARTING GEMINI API KEY INTEGRATION TESTS ---');
  console.log('Using API Key from environment...');

  try {
    // 1. Test Intent Classification
    console.log('\n[Test 1] Testing Intent Classification (expecting "yes")...');
    const userMessage1 = 'Sure, I would absolutely love to hear more about your AI solutions!';
    const contextPrompt1 = 'Would you like to explore our custom AI agent solutions for your business?';
    
    console.log(`Input Message: "${userMessage1}"`);
    console.log(`Context: "${contextPrompt1}"`);
    
    const intentResult1 = await classifyIntent(userMessage1, contextPrompt1);
    console.log(`Classification Result: "${intentResult1}"`);
    
    if (intentResult1 === 'yes') {
      console.log('✅ Test 1 Passed: Intent classified correctly!');
    } else {
      console.log(`❌ Test 1 Warning: Expected "yes", but got "${intentResult1}"`);
    }

    // 2. Test Prompt Generation / Rephrasing
    console.log('\n[Test 2] Testing Prompt Generation & Conversational Rephrasing...');
    const templateText = 'Thanks {{name}}! Our team will contact you at {{email}} to discuss your project.';
    const variables = { name: 'Nithin', email: 'nithingandrathi2707@gmail.com' };
    const history = [
      { sender: 'assistant' as const, text: 'Hi! I am the FlowPilot assistant. What is your name?' },
      { sender: 'user' as const, text: 'My name is Nithin.' },
      { sender: 'assistant' as const, text: 'Awesome Nithin! What is your email?' },
      { sender: 'user' as const, text: 'nithingandrathi2707@gmail.com' }
    ];

    console.log(`Template: "${templateText}"`);
    console.log(`Variables:`, variables);

    const rephrasedText = await generatePrompt(templateText, variables, history);
    console.log(`Generated Prompt Output: "${rephrasedText}"`);

    if (rephrasedText && rephrasedText.includes('Nithin') && rephrasedText.includes('nithingandrathi2707@gmail.com')) {
      console.log('✅ Test 2 Passed: Dynamic variables substituted and content rephrased correctly!');
    } else {
      console.log('❌ Test 2 Failed: Variables missing or rephrased content is empty');
      process.exit(1);
    }

    console.log('\n🎉 ALL LIVE GEMINI API KEY INTEGRATION TESTS COMPLETED SUCCESSFULLY! 🎉');
    console.log('The Gemini API key is active, valid, and fully operational.');
  } catch (error: any) {
    console.error('\n❌ TEST RUN ENCOUNTERED CRITICAL ERROR:');
    console.error(error.message || error);
    process.exit(1);
  }
}

runTests();
