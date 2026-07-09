/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageSquare,
  Cpu,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Database,
  Layers,
  ChevronRight,
  Sparkles,
  User,
  Mail,
  Sliders,
  X,
  Code,
  Bug,
  LineChart,
  Paperclip,
  Mic,
  Send,
  Plus,
  ChevronDown,
  LogOut,
  HelpCircle,
  Shield,
  Settings,
  Info
} from 'lucide-react';
import DecryptedText from './components/DecryptedText';
import ScrollVelocity from './components/ScrollVelocity';
import ScrollStack, { ScrollStackItem } from './components/ScrollStack';
import { ConversationState } from './types';
import { flow } from './flow/flowData';

// Standard Simulated Dialogues for RECENT history items
interface SimulatedMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  chips?: { label: string; actionText: string; icon?: string }[];
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function App() {
  const [isChatActive, setIsChatActive] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [messages, setMessages] = useState<SimulatedMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [devState, setDevState] = useState<ConversationState | null>(null);
  const [isDevPanelOpen, setIsDevPanelOpen] = useState(true);
  
  // Custom interactive state elements for Screenshot matches
  const [landingEmail, setLandingEmail] = useState('');
  const [activeTab, setActiveTab] = useState<'new' | 'history' | 'templates'>('new');
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [isProActive, setIsProActive] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat feed
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Start the actual live lead qualification chat session
  const startChatSession = async (initialQuery: string | null = null) => {
    setIsLoading(true);
    setIsChatActive(true);
    setActiveTab('new');
    setActiveHistoryId(null);
    
    try {
      const generatedSessionId = Math.random().toString(36).substring(2, 11);
      setSessionId(generatedSessionId);

      const response = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: null, sessionId: generatedSessionId })
      });

      const data = await response.json();
      if (response.ok) {
        setMessages([
          {
            id: 'system-init',
            sender: 'assistant',
            text: data.reply,
            timestamp: new Date().toISOString()
          }
        ]);
        setDevState(data.state);

        // If the user initiated with a direct query (e.g., from landing page or empty state cards)
        if (initialQuery) {
          await sendMessage(initialQuery, generatedSessionId);
        }
      } else {
        throw new Error(data.error || 'Failed to start session');
      }
    } catch (error) {
      console.error('Error starting session:', error);
      setMessages([
        {
          id: 'error-msg',
          sender: 'assistant',
          text: 'Welcome! I am Flow Pilot. Let me know when you are ready to explore our bespoke AI conversational solutions.',
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset chat session
  const resetSession = async () => {
    if (!sessionId) return;
    setIsLoading(true);
    try {
      await fetch(`${API_BASE}/api/chat/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      });
      
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: null, sessionId })
      });

      const data = await response.json();
      if (response.ok) {
        setMessages([
          {
            id: 'system-init-reset',
            sender: 'assistant',
            text: data.reply,
            timestamp: new Date().toISOString()
          }
        ]);
        setDevState(data.state);
      }
    } catch (error) {
      console.error('Error resetting session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Send a user message
  const sendMessage = async (textToSend: string, overrideSessionId?: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    const currentSessionId = overrideSessionId || sessionId;
    if (!currentSessionId) {
      // Lazy start if no session exists yet
      await startChatSession(trimmed);
      return;
    }

    setInputMessage('');
    const userMsgId = Math.random().toString(36).substring(2, 11);
    
    // Add user message locally
    setMessages(prev => [
      ...prev,
      {
        id: userMsgId,
        sender: 'user',
        text: trimmed,
        timestamp: new Date().toISOString()
      }
    ]);
    
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, sessionId: currentSessionId })
      });

      const data = await response.json();
      if (response.ok) {
        setMessages(prev => [
          ...prev,
          {
            id: Math.random().toString(36).substring(2, 11),
            sender: 'assistant',
            text: data.reply,
            timestamp: new Date().toISOString()
          }
        ]);
        setDevState(data.state);
      } else {
        throw new Error(data.error || 'Failed to communicate with Flow Engine');
      }
    } catch (error: any) {
      console.error('Error sending message:', error);
      setMessages(prev => [
        ...prev,
        {
          id: 'error-reply',
          sender: 'assistant',
          text: `[Flow Engine Error] ${error.message || 'Network timeout.'}`,
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Loading simulated history conversations to match Screenshots 2 & 3
  const loadSimulatedHistory = (type: 'python' | 'dataset') => {
    setIsLoading(false);
    setIsChatActive(true);
    setActiveTab('history');
    setSessionId('simulated-session-99');
    
    if (type === 'python') {
      setActiveHistoryId('python');
      setMessages([
        {
          id: 'h1-1',
          sender: 'assistant',
          text: "Hello! I'm Flow Pilot. How can I assist you today?",
          timestamp: new Date(Date.now() - 600000).toISOString()
        },
        {
          id: 'h1-2',
          sender: 'user',
          text: "I need to extract all user emails from a messy CSV file.",
          timestamp: new Date(Date.now() - 500000).toISOString()
        },
        {
          id: 'h1-3',
          sender: 'assistant',
          text: "I can certainly help with that. Upload your file below, or paste the raw text if it's not too large.",
          timestamp: new Date(Date.now() - 400000).toISOString(),
          chips: [
            { label: 'Upload CSV', actionText: 'Let me upload my CSV file', icon: 'file' },
            { label: 'Paste Text', actionText: 'I will paste the CSV text here', icon: 'clipboard' }
          ]
        }
      ]);
      setDevState({
        sessionId: 'simulated-session-99',
        currentNodeId: 'node-2',
        progress: 40,
        variables: { task: 'Extract emails from CSV' },
        history: [],
        currentIntent: 'yes'
      });
    } else {
      setActiveHistoryId('dataset');
      setMessages([
        {
          id: 'h2-1',
          sender: 'assistant',
          text: "Welcome to FlowPilot! I'm ready to analyze your datasets or automate custom data pipelines. Please provide your data details.",
          timestamp: new Date(Date.now() - 1000000).toISOString()
        },
        {
          id: 'h2-2',
          sender: 'user',
          text: "I have a sales spreadsheet for Q3. I need a chart visualizing conversion rates.",
          timestamp: new Date(Date.now() - 900000).toISOString()
        },
        {
          id: 'h2-3',
          sender: 'assistant',
          text: "Understood. I can run an automated regression model on your sales columns. Please confirm if your currency is USD or EUR.",
          timestamp: new Date(Date.now() - 800000).toISOString(),
          chips: [
            { label: 'USD ($)', actionText: 'The currency is USD' },
            { label: 'EUR (€)', actionText: 'The currency is EUR' }
          ]
        }
      ]);
      setDevState({
        sessionId: 'simulated-session-99',
        currentNodeId: 'node-4',
        progress: 70,
        variables: { analysisType: 'Sales Q3 Regression', currency: 'USD' },
        history: [],
        currentIntent: 'yes'
      });
    }
  };

  // Quick Action Chips based on active Flow node
  const renderQuickActionChips = () => {
    // If we have custom chips inside the active message, render those instead!
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.chips && lastMsg.chips.length > 0) {
      return (
        <div className="flex flex-wrap gap-3 mb-4 animate-fade-in">
          {lastMsg.chips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(chip.actionText)}
              className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-[#1C1A17] hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              {chip.icon === 'file' ? <Database className="w-3.5 h-3.5 text-indigo-500" /> : chip.icon === 'clipboard' ? <Code className="w-3.5 h-3.5 text-indigo-500" /> : <Sparkles className="w-3.5 h-3.5 text-indigo-500" />}
              {chip.label}
            </button>
          ))}
        </div>
      );
    }

    if (!devState) return null;
    const currentNodeId = devState.currentNodeId;

    if (currentNodeId === 'node-2') {
      return (
        <div className="flex flex-wrap gap-3 mb-4 animate-fade-in">
          <button
            onClick={() => sendMessage('Yes, I am absolutely interested!')}
            className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-[#1C1A17] hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0"
          >
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> "Yes, I am!"
          </button>
          <button
            onClick={() => sendMessage('No, not interested at the moment.')}
            className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-gray-500 hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0"
          >
            <X className="w-3.5 h-3.5 text-rose-500" /> "No, thank you"
          </button>
          <button
            onClick={() => sendMessage('What exactly do your AI solutions cover?')}
            className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-gray-500 hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0"
          >
            <HelpCircle className="w-3.5 h-3.5 text-indigo-500" /> "Tell me more first" (Unclear)
          </button>
        </div>
      );
    }

    if (currentNodeId === 'node-4') {
      return (
        <div className="flex flex-wrap gap-3 mb-4 animate-fade-in">
          {['AI Agents', 'Chatbots', 'Voice AI', 'Automation'].map((prod) => (
            <button
              key={prod}
              onClick={() => sendMessage(prod)}
              className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-[#1C1A17] hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5"
            >
              <Cpu className="w-3.5 h-3.5 text-indigo-500" /> {prod}
            </button>
          ))}
        </div>
      );
    }

    if (currentNodeId === 'node-20') {
      return (
        <div className="flex flex-wrap gap-3 mb-4 animate-fade-in">
          <button
            onClick={() => sendMessage('Nithin Kumar')}
            className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-[#1C1A17] hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5"
          >
            <User className="w-3.5 h-3.5 text-indigo-500" /> Submit demo name: "Nithin Kumar"
          </button>
        </div>
      );
    }

    if (currentNodeId === 'node-22') {
      return (
        <div className="flex flex-wrap gap-3 mb-4 animate-fade-in">
          <button
            onClick={() => sendMessage('nithingandrathi2707@gmail.com')}
            className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-[#1C1A17] hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5"
          >
            <Mail className="w-3.5 h-3.5 text-indigo-500" /> Submit demo email: "nithingandrathi2707@gmail.com"
          </button>
        </div>
      );
    }

    if (currentNodeId === 'node-24') {
      return (
        <div className="flex flex-wrap gap-3 mb-4 animate-fade-in">
          <button
            onClick={() => sendMessage('Yes')}
            className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-[#1C1A17] hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0"
          >
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> Yes, details are correct!
          </button>
          <button
            onClick={() => sendMessage('No')}
            className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-gray-500 hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0"
          >
            <X className="w-3.5 h-3.5 text-rose-500" /> No, there is an error
          </button>
        </div>
      );
    }

    if (currentNodeId === 'node-confirm-no-collect') {
      return (
        <div className="flex flex-wrap gap-3 mb-4 animate-fade-in">
          {['Name', 'Email', 'Company', 'Budget', 'Demo Date'].map((field) => (
            <button
              key={field}
              onClick={() => sendMessage(field)}
              className="flex items-center gap-2 border border-[#E5E2DA] bg-white text-gray-600 hover:bg-[#FAF9F5] rounded-lg py-2.5 px-4 text-xs font-semibold shadow-xs transition-all hover:-translate-y-0.5"
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-500" /> Edit {field}
            </button>
          ))}
        </div>
      );
    }

    if (currentNodeId === 'node-end') {
      return (
        <div className="flex flex-wrap gap-3 mb-4 animate-fade-in">
          <button
            onClick={resetSession}
            className="flex items-center gap-2 bg-[#12192C] text-white hover:bg-[#1d2742] rounded-lg py-2.5 px-5 text-xs font-bold shadow-md transition-all hover:-translate-y-0.5 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Restart Pilot Simulation
          </button>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1C1A17] selection:bg-[#12192C]/10 selection:text-[#12192C]">
      <AnimatePresence mode="wait">
        {!isChatActive ? (
          /* ====================================================
             LANDING PAGE (QUIET LUXURY / INDIGO CREAM MODERNISM)
             ==================================================== */
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col items-center justify-between min-h-screen pt-4 pb-12 px-4 md:px-8 max-w-7xl mx-auto"
          >
            {/* Elegant Header */}
            <header className="w-full flex justify-between items-center border-b border-[#E5E2DA] pb-5 mb-12 mt-2">
              <div className="flex items-center gap-1.5">
                <span className="font-sans font-bold text-lg tracking-tight text-[#12192C]">
                  Flow Pilot
                </span>
              </div>
              <div className="flex items-center gap-8">
                <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-500">
                  <a href="#features" className="text-[#12192C] font-semibold border-b-2 border-[#12192C] pb-0.5">Features</a>
                  <a href="#templates" className="hover:text-[#12192C] transition-colors">Templates</a>
                  <a href="#pricing" className="hover:text-[#12192C] transition-colors">Pricing</a>
                  <a href="#api" className="hover:text-[#12192C] transition-colors">API</a>
                </nav>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => startChatSession()}
                    className="text-sm font-semibold text-gray-600 hover:text-[#12192C] transition-colors"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => startChatSession()}
                    className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#12192C] text-white hover:bg-[#1C2538] transition-all duration-300 shadow-sm"
                    id="cta-launch-header"
                  >
                    Get Started
                  </button>
                </div>
              </div>
            </header>

            {/* Hero Section */}
            <main className="w-full flex flex-col items-center flex-grow justify-center py-6 text-center">
              
              {/* Premium Beige Tag */}
              <div className="mb-6 bg-[#F2EFE9] text-[#5C5543] font-medium py-1.5 px-4 rounded-full text-xs tracking-wide shadow-xs border border-[#E5E2DA]/50 animate-fade-in">
                Introducing Next-Gen AI Processing
              </div>
              
              {/* Premium Decrypted Title */}
              <h1 className="mb-6 max-w-4xl text-4xl md:text-6xl lg:text-7xl font-sans font-extrabold tracking-tight text-[#12192C] leading-none">
                The Future of <br className="hidden sm:inline" />
                <DecryptedText
                  text="AI Conversational Flow"
                  animateOn="view"
                  className="inline-block text-[#12192C]"
                  encryptedClassName="text-indigo-300"
                  sequential={true}
                  speed={50}
                />
              </h1>

              <p className="max-w-2xl text-sm md:text-base text-gray-600 leading-relaxed mb-10">
                Experience premium AI intelligence with our sophisticated conversational engine. Designed for high-end professional tools, minimizing cognitive load while maximizing efficiency.
              </p>

              {/* Work Email form centered */}
              <div className="w-full max-w-md mb-20 px-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    startChatSession();
                  }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <div className="relative flex-1">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      required
                      placeholder="Enter your work email"
                      value={landingEmail}
                      onChange={(e) => setLandingEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3.5 text-sm rounded-lg border border-[#E5E2DA] bg-white focus:outline-none focus:ring-2 focus:ring-[#12192C]/10 focus:border-[#12192C] transition-all text-gray-800"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3.5 text-sm font-bold rounded-lg bg-[#12192C] text-white hover:bg-[#1C2538] transition-all duration-300 shadow-sm whitespace-nowrap"
                  >
                    Start Building
                  </button>
                </form>
              </div>

              {/* Browser Mockup Window Component (Screenshot 1 Match) */}
              <section 
                onClick={() => startChatSession()}
                className="w-full max-w-4xl mb-24 cursor-pointer group"
              >
                {/* Mac window header */}
                <div className="bg-white border-t border-x border-[#E5E2DA] rounded-t-2xl py-3.5 px-5 flex items-center shadow-xs transition-colors group-hover:bg-[#FAF9F5]">
                  <div className="flex gap-2">
                    <span className="w-3 h-3 rounded-full bg-gray-200" />
                    <span className="w-3 h-3 rounded-full bg-gray-200" />
                    <span className="w-3 h-3 rounded-full bg-gray-200" />
                  </div>
                  <div className="mx-auto text-xs font-mono text-gray-400 flex items-center gap-1 bg-[#FAF9F5] px-4 py-1 rounded border border-[#E5E2DA]/60">
                    <Shield className="w-3 h-3 text-emerald-500" /> security-sandbox.miniflow.io
                  </div>
                </div>
                
                {/* Mockup Inner Body */}
                <div className="bg-white border border-[#E5E2DA] rounded-b-2xl shadow-[0_20px_50px_rgba(18,25,44,0.04)] h-[380px] flex flex-col justify-between p-6 overflow-hidden relative">
                  
                  {/* Subtle Grid overlay */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />

                  {/* Centered Graphic and greeting */}
                  <div className="flex-1 flex flex-col items-center justify-center relative z-10">
                    {/* Glowing AI Sphere Orb */}
                    <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#12192C]/10 via-[#12192C]/5 to-indigo-500/20 p-1 animate-pulse shadow-md flex items-center justify-center mb-6 border border-[#E5E2DA]">
                      <div className="w-full h-full rounded-full bg-[#FAF9F5] flex items-center justify-center overflow-hidden">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-50 to-purple-50 flex items-center justify-center animate-spin" style={{ animationDuration: '10s' }}>
                          <Sparkles className="w-5 h-5 text-indigo-500" />
                        </div>
                      </div>
                    </div>

                    <h2 className="text-xl font-sans font-bold text-[#12192C] mb-1">
                      Good Morning
                    </h2>
                    <p className="text-sm text-gray-500 font-medium">
                      How can I assist you today?
                    </p>
                  </div>

                  {/* Mockup input box at bottom */}
                  <div className="max-w-xl mx-auto w-full relative z-10 bg-white border border-[#E5E2DA] rounded-lg py-3 px-4 flex items-center justify-between shadow-xs mb-2">
                    <span className="text-xs text-gray-400 font-medium">Initiate a query or command...</span>
                    <button className="w-8 h-8 rounded-full bg-[#12192C] text-white flex items-center justify-center hover:bg-[#1C2538] transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </section>

              {/* ScrollVelocity running text line */}
              <div className="w-full max-w-6xl border-y border-[#E5E2DA] py-2.5 mb-24">
                <ScrollVelocity
                  texts={[
                    'Deterministic Conversation Flow • Powered by Google Gemini • Real Time Lead Qualification • Quiet Luxury Design • zero mock data',
                    'Prompt Condition Collect Nodes • Automated State Telemetry • 100% Type Safe TypeScript • Production Ready Engine'
                  ]}
                  velocity={25}
                  className="font-sans uppercase text-xs tracking-wider font-semibold text-[#12192C]/40"
                />
              </div>

              {/* Bento ScrollStack Component describing the Flow Node Architecture */}
              <section id="features" className="w-full max-w-4xl text-left">
                <div className="text-center mb-12">
                  <h2 className="text-2xl md:text-3xl font-sans font-extrabold text-[#12192C] mb-3">
                    Visualizing the Flow Engine Nodes
                  </h2>
                  <p className="text-sm text-gray-500 max-w-md mx-auto">
                    Scroll down to see how our engine models complex lead evaluation deterministically using structured cards.
                  </p>
                </div>

                {/* Outer scroll area for the stack. No inner scroll, binds natively to window scroll */}
                <div className="w-full">
                  <ScrollStack
                    itemDistance={100}
                    baseScale={0.93}
                    itemScale={0.03}
                    itemStackDistance={25}
                    blurAmount={1}
                    rotationAmount={1.5}
                    useWindowScroll={true}
                  >
                    <ScrollStackItem>
                      <div className="bg-[#FAF9F5] border border-[#E5E2DA] rounded-2xl p-6 md:p-8 h-full flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex justify-between items-center mb-4">
                            <span className="text-[10px] font-mono uppercase bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                              Node 01: Prompt Node
                            </span>
                            <MessageSquare className="w-4 h-4 text-indigo-600" />
                          </div>
                          <h3 className="text-base font-sans font-bold text-gray-900 mb-2">
                            Aesthetic Dialogue Generation
                          </h3>
                          <p className="text-xs text-gray-600 leading-relaxed mb-4">
                            Greets the visitor with highly contextual prompts. Supports dynamic variable substitution (e.g. <code className="font-mono text-[10px] px-1 bg-gray-200 rounded">{"{{name}}"}</code>) and uses Gemini to rephrase statements naturally based on conversation history.
                          </p>
                        </div>
                        <div className="bg-gray-900 text-gray-100 p-3 rounded-lg font-mono text-[10px] overflow-x-auto">
                          <span className="text-indigo-400">"node-1"</span>: &#123;<br />
                          &nbsp;&nbsp;<span className="text-emerald-400">"type"</span>: <span className="text-amber-300">"prompt"</span>,<br />
                          &nbsp;&nbsp;<span className="text-emerald-400">"text"</span>: <span className="text-amber-300">"Hello! Are you interested in our AI solutions?"</span><br />
                          &#125;
                        </div>
                      </div>
                    </ScrollStackItem>

                    <ScrollStackItem>
                      <div className="bg-[#FAF9F5] border border-[#E5E2DA] rounded-2xl p-6 md:p-8 h-full flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex justify-between items-center mb-4">
                            <span className="text-[10px] font-mono uppercase bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                              Node 02: Condition Node
                            </span>
                            <Cpu className="w-4 h-4 text-indigo-600" />
                          </div>
                          <h3 className="text-base font-sans font-bold text-gray-900 mb-2">
                            Gemini-Driven Intent Branching
                          </h3>
                          <p className="text-xs text-gray-600 leading-relaxed mb-4">
                            Evaluates user responses using a server-side LLM request to classify intent into <code className="font-mono text-[10px] bg-emerald-100 px-1 rounded text-emerald-800">yes</code>, <code className="font-mono text-[10px] bg-rose-100 px-1 rounded text-rose-800">no</code>, or <code className="font-mono text-[10px] bg-gray-200 px-1 rounded text-gray-700">unclear</code>, instantly branching the chat layout.
                          </p>
                        </div>
                        <div className="bg-gray-900 text-gray-100 p-3 rounded-lg font-mono text-[10px] overflow-x-auto">
                          <span className="text-indigo-400">"node-2"</span>: &#123;<br />
                          &nbsp;&nbsp;<span className="text-emerald-400">"type"</span>: <span className="text-amber-300">"condition"</span>,<br />
                          &nbsp;&nbsp;<span className="text-emerald-400">"branches"</span>: &#123; <span className="text-emerald-400">"yes"</span>: <span className="text-amber-300">"node-3"</span>, <span className="text-emerald-400">"no"</span>: <span className="text-amber-300">"node-exit-no"</span> &#125;<br />
                          &#125;
                        </div>
                      </div>
                    </ScrollStackItem>

                    <ScrollStackItem>
                      <div className="bg-[#FAF9F5] border border-[#E5E2DA] rounded-2xl p-6 md:p-8 h-full flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex justify-between items-center mb-4">
                            <span className="text-[10px] font-mono uppercase bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                              Node 03: Collect Node
                            </span>
                            <Database className="w-4 h-4 text-indigo-600" />
                          </div>
                          <h3 className="text-base font-sans font-bold text-gray-900 mb-2">
                            Structured Variable Capture
                          </h3>
                          <p className="text-xs text-gray-600 leading-relaxed mb-4">
                            Safely collects specific target properties (e.g., name, email, budget) from the chat text, mapping them directly into the lead telemetry object to fuel backend business databases.
                          </p>
                        </div>
                        <div className="bg-gray-900 text-gray-100 p-3 rounded-lg font-mono text-[10px] overflow-x-auto">
                          <span className="text-indigo-400">"node-4"</span>: &#123;<br />
                          &nbsp;&nbsp;<span className="text-emerald-400">"type"</span>: <span className="text-amber-300">"collect"</span>,<br />
                          &nbsp;&nbsp;<span className="text-emerald-400">"variable"</span>: <span className="text-amber-300">"name"</span>,<br />
                          &nbsp;&nbsp;<span className="text-emerald-400">"next"</span>: <span className="text-amber-300">"node-5"</span><br />
                          &#125;
                        </div>
                      </div>
                    </ScrollStackItem>
                  </ScrollStack>
                </div>
              </section>
            </main>

            {/* Subtle Footer */}
            <footer className="w-full border-t border-[#E5E2DA] pt-8 mt-12 text-center flex flex-col md:flex-row justify-between items-center text-xs text-gray-400 font-mono gap-4">
              <div>
                © 2026 FlowPilot AI. All rights reserved.
              </div>
              <div className="flex gap-4">
                <span className="hover:text-gray-600 cursor-pointer">PRIVACY</span>
                <span>•</span>
                <span className="hover:text-gray-600 cursor-pointer">TERMS OF SERVICE</span>
                <span>•</span>
                <span className="hover:text-gray-600 cursor-pointer">GEMINI ENGINE</span>
              </div>
            </footer>
          </motion.div>
        ) : (
          /* ====================================================
             CHAT SIMULATION INTERFACE (BENTO WORKSPACE)
             ==================================================== */
          <motion.div
            key="chat"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-screen max-h-screen overflow-hidden bg-white font-sans"
          >
            {/* Sidebar Left Navigation (Screenshot 2 & 3 Match) */}
            <aside className="w-[260px] min-w-[260px] max-w-[260px] bg-[#FAF9F5] border-r border-[#E5E2DA] flex flex-col justify-between p-4 relative z-20">
              
              {/* Top Section */}
              <div className="space-y-6">
                
                {/* Brand Logo and Title */}
                <div className="flex items-center gap-3 pl-1 pt-1">
                  <div className="w-9 h-9 rounded-xl bg-[#12192C] flex items-center justify-center text-white shadow-sm">
                    <div className="grid grid-cols-3 gap-0.5 p-1.5">
                      {[...Array(9)].map((_, i) => (
                        <div key={i} className="w-1 h-1 rounded-full bg-white" />
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-sans font-bold text-sm text-[#12192C] tracking-tight leading-none">Flow Pilot</span>
                    <span className="text-[10px] text-gray-400 font-medium">AI Assistant</span>
                  </div>
                </div>

                {/* Primary Actions List */}
                <div className="space-y-1">
                  
                  {/* New Chat Button */}
                  <button
                    onClick={() => {
                      setMessages([]);
                      setSessionId('');
                      setDevState(null);
                      setActiveTab('new');
                      setActiveHistoryId(null);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'new' && activeHistoryId === null
                        ? 'bg-[#E5E2DA] text-[#12192C]'
                        : 'text-gray-600 hover:bg-[#FAF9F5] hover:text-gray-900 border border-transparent'
                    }`}
                  >
                    <Plus className="w-4 h-4 text-gray-600" />
                    <span>New Chat</span>
                  </button>

                  {/* History Tab Trigger */}
                  <button
                    onClick={() => loadSimulatedHistory('python')}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'history'
                        ? 'bg-[#E5E2DA] text-[#12192C]'
                        : 'text-gray-600 hover:bg-[#FAF9F5] hover:text-[#12192C]'
                    }`}
                  >
                    <Database className="w-4 h-4 text-gray-600" />
                    <span>History</span>
                  </button>

                  {/* Templates Trigger */}
                  <button
                    onClick={() => {
                      setActiveTab('templates');
                      setActiveHistoryId(null);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'templates'
                        ? 'bg-[#E5E2DA] text-[#12192C]'
                        : 'text-gray-600 hover:bg-[#FAF9F5] hover:text-[#12192C]'
                    }`}
                  >
                    <Sliders className="w-4 h-4 text-gray-600" />
                    <span>Templates</span>
                  </button>
                </div>

                {/* RECENT Categories */}
                <div className="pt-2">
                  <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase block px-3 mb-2">Recent</span>
                  <div className="space-y-1">
                    <button
                      onClick={() => loadSimulatedHistory('python')}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all text-left font-medium ${
                        activeHistoryId === 'python'
                          ? 'bg-[#E5E2DA]/50 text-[#12192C] font-semibold'
                          : 'text-gray-500 hover:bg-gray-100/70 hover:text-gray-900'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">Fix python script...</span>
                    </button>

                    <button
                      onClick={() => loadSimulatedHistory('dataset')}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all text-left font-medium ${
                        activeHistoryId === 'dataset'
                          ? 'bg-[#E5E2DA]/50 text-[#12192C] font-semibold'
                          : 'text-gray-500 hover:bg-gray-100/70 hover:text-gray-900'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">Analyze Q3 data...</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Bottom Section */}
              <div className="space-y-1 pt-4 border-t border-[#E5E2DA]">
                {/* Pro upgrade item styled to match screenshots */}
                {activeHistoryId === 'python' ? (
                  /* Screen 3: Pro dark button */
                  <button
                    onClick={() => setIsProActive(!isProActive)}
                    className={`w-full py-3.5 px-4 rounded-lg text-xs font-bold transition-all text-center mb-3 ${
                      isProActive 
                        ? 'bg-emerald-600 text-white' 
                        : 'bg-[#12192C] text-white hover:bg-[#1c263f]'
                    }`}
                  >
                    {isProActive ? '✓ Pro Active' : 'Upgrade to Pro'}
                  </button>
                ) : (
                  /* Screen 2: Light cream upgrade button */
                  <button
                    onClick={() => setIsProActive(!isProActive)}
                    className={`w-full py-3 px-4 rounded-lg text-xs font-bold transition-all text-center mb-3 flex items-center justify-center gap-1.5 ${
                      isProActive 
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                        : 'bg-gray-200/60 hover:bg-gray-200 text-gray-700'
                    }`}
                  >
                    <span>⚡ Upgrade to Pro</span>
                  </button>
                )}

                {/* Helper and Settings triggers */}
                <button
                  onClick={() => setIsDevPanelOpen(!isDevPanelOpen)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 transition-colors"
                >
                  <Settings className="w-4 h-4 text-gray-400" />
                  <span>Settings</span>
                </button>
                
                <button
                  onClick={() => setIsDevPanelOpen(!isDevPanelOpen)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 transition-colors"
                >
                  <User className="w-4 h-4 text-gray-400" />
                  <span>User Profile</span>
                </button>

                <button
                  onClick={() => setIsChatActive(false)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-gray-500 hover:text-red-600 transition-colors mt-1"
                >
                  <LogOut className="w-4 h-4 text-gray-400" />
                  <span>Exit Session</span>
                </button>
              </div>

            </aside>

            {/* Main Chat Workspace Pane */}
            <div className="flex-1 flex flex-col h-full overflow-hidden bg-white relative">
              
              {/* Workspace Header Panel */}
              <div className="w-full bg-white border-b border-[#E5E2DA] px-6 py-4 flex justify-between items-center z-10">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="font-sans font-bold text-sm text-[#12192C]">Flow Pilot Active Core</span>
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse border-2 border-white" />
                    </div>
                    {sessionId && (
                      <span className="text-[10px] font-mono text-gray-400">STATEFUL PILOT ID: {sessionId}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={resetSession}
                    disabled={!sessionId || messages.length === 0}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E5E2DA] bg-white hover:bg-gray-50 text-gray-700 flex items-center gap-2 transition-all shadow-xs disabled:opacity-40"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reset Flow
                  </button>
                  <button
                    onClick={() => setIsDevPanelOpen(!isDevPanelOpen)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg border flex items-center gap-2 transition-all shadow-xs ${
                      isDevPanelOpen
                        ? 'border-[#12192C]/30 bg-[#12192C]/5 text-[#12192C]'
                        : 'border-[#E5E2DA] bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Telemetry Panel</span>
                  </button>
                </div>
              </div>

              {/* Chat panel main body */}
              <div className="flex-1 flex flex-col h-full overflow-hidden justify-between relative">
                
                {messages.length === 0 ? (
                  /* SCREEN 2: EMPTY STATE WELCOME LAYOUT */
                  <div className="flex-1 overflow-y-auto px-6 py-12 flex flex-col items-center justify-center bg-white">
                    
                    {/* Dotted matrix AI core pattern (Screenshot 2 Match) */}
                    <div className="relative w-40 h-40 flex items-center justify-center mb-8">
                      <div className="absolute inset-0 bg-radial from-gray-200/50 via-gray-100/10 to-transparent rounded-full animate-pulse" />
                      <div className="w-24 h-24 rounded-full bg-[#FAF9F5] border border-[#E5E2DA] flex items-center justify-center shadow-xs">
                        <div className="grid grid-cols-3 gap-1.5 p-3">
                          {[...Array(9)].map((_, i) => (
                            <div key={i} className="w-2 h-2 rounded-full bg-gray-800 animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
                          ))}
                        </div>
                      </div>
                    </div>

                    <h1 className="text-3xl font-sans font-bold text-[#12192C] tracking-tight mb-2">
                      Welcome to FlowPilot
                    </h1>
                    
                    <p className="max-w-md text-center text-sm text-gray-500 font-medium leading-relaxed mb-12">
                      How can I assist you today? I'm ready to help you analyze, create, and optimize your workflows.
                    </p>

                    {/* Three bento template options */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-3xl px-4">
                      
                      <div 
                        onClick={() => startChatSession('Optimize a custom operations workflow')}
                        className="bg-white border border-[#E5E2DA] hover:border-gray-400 rounded-xl p-5 shadow-xs transition-all hover:-translate-y-0.5 cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center mb-3 text-indigo-600">
                          <Layers className="w-4 h-4" />
                        </div>
                        <h3 className="text-sm font-bold text-[#12192C] mb-1">Optimize a workflow</h3>
                        <p className="text-xs text-gray-500">Streamline your daily processes.</p>
                      </div>

                      <div 
                        onClick={() => startChatSession('I need to debug some code')}
                        className="bg-white border border-[#E5E2DA] hover:border-gray-400 rounded-xl p-5 shadow-xs transition-all hover:-translate-y-0.5 cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center mb-3 text-indigo-600">
                          <Bug className="w-4 h-4" />
                        </div>
                        <h3 className="text-sm font-bold text-[#12192C] mb-1">Debug script</h3>
                        <p className="text-xs text-gray-500">Find and fix code errors quickly.</p>
                      </div>

                      <div 
                        onClick={() => startChatSession('Analyze our database dataset')}
                        className="bg-white border border-[#E5E2DA] hover:border-gray-400 rounded-xl p-5 shadow-xs transition-all hover:-translate-y-0.5 cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center mb-3 text-indigo-600">
                          <LineChart className="w-4 h-4" />
                        </div>
                        <h3 className="text-sm font-bold text-[#12192C] mb-1">Analyze dataset</h3>
                        <p className="text-xs text-gray-500">Extract insights from complex data.</p>
                      </div>

                    </div>

                  </div>
                ) : (
                  /* SCREEN 3: ACTIVE CHAT DIALOGUE SYSTEM */
                  <div className="flex-1 overflow-y-auto px-6 md:px-12 py-8 space-y-6">
                    {messages.map((msg) => {
                      const isAssistant = msg.sender === 'assistant';
                      return (
                        <div
                          key={msg.id}
                          className={`flex w-full gap-4 items-start ${isAssistant ? 'justify-start' : 'justify-end'}`}
                        >
                          {/* Left avatar for assistant */}
                          {isAssistant && (
                            <div className="w-9 h-9 rounded-full bg-[#12192C] flex items-center justify-center text-white shrink-0 mt-1 shadow-xs">
                              <Cpu className="w-4 h-4 text-indigo-200" />
                            </div>
                          )}

                          <div className={`flex flex-col max-w-[70%] ${isAssistant ? 'items-start' : 'items-end'}`}>
                            {/* Profile name tag */}
                            <span className="text-[10px] font-mono text-gray-400 mb-1.5 px-1 tracking-wider">
                              {isAssistant ? 'MINI FLOW AGENT' : 'VISITOR'}
                            </span>

                            {/* Conversation bubble */}
                            <div
                              className={`rounded-2xl p-4 text-sm leading-relaxed shadow-xs ${
                                isAssistant
                                  ? 'bg-[#FAF9F5] border border-[#E5E2DA] text-[#1C1A17] rounded-tl-none'
                                  : 'bg-[#12192C] text-white rounded-tr-none'
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{msg.text}</p>
                            </div>

                            {/* Display timestamp */}
                            <span className="text-[8px] text-gray-400 mt-1.5 px-1.5">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>

                          {/* Right avatar for user */}
                          {!isAssistant && (
                            <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 mt-1 shadow-xs border border-[#E5E2DA]">
                              <User className="w-4 h-4 text-indigo-600" />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* LLM Generation Indicator */}
                    {isLoading && (
                      <div className="flex w-full gap-4 items-start justify-start">
                        <div className="w-9 h-9 rounded-full bg-[#12192C] flex items-center justify-center text-white shrink-0 mt-1 shadow-xs">
                          <Cpu className="w-4 h-4 text-indigo-200" />
                        </div>
                        <div className="flex flex-col items-start">
                          <span className="text-[9px] font-mono text-gray-400 mb-1 px-1">FLOW ENGINE DECIDING...</span>
                          <div className="bg-[#FAF9F5] border border-[#E5E2DA] rounded-2xl rounded-tl-none p-4 shadow-xs flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-indigo-600/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-2 h-2 rounded-full bg-indigo-600/75 animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>
                )}

                {/* Bottom Input Area Bar (Screenshot 3 Matching Styling) */}
                <div className="bg-white border-t border-[#E5E2DA] p-6">
                  <div className="max-w-3xl mx-auto">
                    
                    {/* Floating Helper Action Chips */}
                    {renderQuickActionChips()}

                    {/* Chat bar frame */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendMessage(inputMessage);
                      }}
                      className="bg-white border border-[#E5E2DA] rounded-xl p-3.5 flex items-center justify-between gap-3 shadow-xs"
                    >
                      {/* Left icon buttons */}
                      <div className="flex items-center gap-2.5 text-gray-400">
                        <button type="button" className="p-1 hover:text-[#12192C] transition-colors" title="Attach Files">
                          <Paperclip className="w-4.5 h-4.5" />
                        </button>
                        <button type="button" className="p-1 hover:text-[#12192C] transition-colors border-r border-gray-200 pr-2.5" title="Speech Input">
                          <Mic className="w-4.5 h-4.5" />
                        </button>
                        
                        {/* Reasoning Pill */}
                        <div className="bg-gray-100 text-gray-600 text-[10px] font-semibold font-mono py-1 px-2.5 rounded-md select-none border border-gray-200">
                          Reasoning
                        </div>
                      </div>

                      {/* Text Input */}
                      <input
                        type="text"
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        placeholder={
                          isLoading
                            ? 'Processing dynamic flow state...'
                            : devState?.currentNodeId === 'node-end'
                              ? 'Simulation completed. Click Reset to start again.'
                              : 'Reply to Mini Flow...'
                        }
                        disabled={isLoading || devState?.currentNodeId === 'node-end'}
                        className="flex-1 bg-transparent border-none text-sm text-[#1C1A17] focus:outline-none placeholder-gray-400 disabled:opacity-50"
                        id="chat-input-field"
                      />

                      {/* Send Button */}
                      <button
                        type="submit"
                        disabled={!inputMessage.trim() || isLoading}
                        className="w-9 h-9 rounded-lg bg-[#12192C] hover:bg-[#1C2538] text-white flex items-center justify-center transition-all disabled:opacity-40 shrink-0"
                        id="btn-send-chat"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>

                    {/* Footer text */}
                    <div className="text-center mt-3">
                      <span className="text-[10px] text-gray-400 font-mono">
                        Mini Flow Agent can make mistakes. Consider verifying important information.
                      </span>
                    </div>

                  </div>
                </div>

              </div>

            </div>

            {/* Right Pane - Collapsible Developer State Panel (Telemetry dashboard) */}
            <AnimatePresence>
              {isDevPanelOpen && (
                <motion.div
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 360, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="border-l border-[#E5E2DA] bg-white h-full flex flex-col overflow-hidden relative shadow-lg z-30"
                >
                  {/* Dev Panel Header */}
                  <div className="border-b border-[#E5E2DA] p-4 flex justify-between items-center bg-[#FAF9F5]">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-[#12192C]" />
                      <span className="font-sans font-bold text-sm tracking-tight text-[#12192C]">Flow Engine Telemetry</span>
                    </div>
                    <button
                      onClick={() => setIsDevPanelOpen(false)}
                      className="p-1 hover:bg-gray-200 rounded text-gray-400 hover:text-gray-600 transition-all"
                      title="Hide Telemetry Panel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Developer State Metrics Feed */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-5 select-text">
                    
                    {/* 1. Progress State */}
                    <div className="bg-white border border-[#E5E2DA] rounded-xl p-4 shadow-xs">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-semibold text-gray-700 flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-indigo-500" /> Lead Qualification Stage
                        </span>
                        <span className="text-xs font-mono font-bold text-[#12192C]">
                          {devState?.progress || 0}%
                        </span>
                      </div>
                      
                      <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden border border-gray-200/50">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${devState?.progress || 0}%` }}
                          transition={{ duration: 0.5, ease: 'easeOut' }}
                          className="bg-[#12192C] h-full rounded-full"
                        />
                      </div>
                      <div className="flex justify-between items-center mt-2 text-[10px] text-gray-400 font-mono">
                        <span>INITIATED</span>
                        <span>QUALIFIED</span>
                      </div>
                    </div>

                    {/* 2. Active Node status card */}
                    <div className="bg-white border border-[#E5E2DA] rounded-xl p-4 shadow-xs">
                      <span className="text-xs font-semibold text-gray-700 block mb-3 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Active State Machine
                      </span>
                      
                      <div className="space-y-2.5">
                        <div className="flex justify-between items-center py-1 border-b border-gray-100">
                          <span className="text-[11px] text-gray-500 font-mono">CURRENT_NODE_ID</span>
                          <span className="text-[11px] font-mono font-semibold bg-[#12192C]/10 text-[#12192C] px-2 py-0.5 rounded">
                            {devState?.currentNodeId || 'node-1'}
                          </span>
                        </div>

                        <div className="flex justify-between items-center py-1 border-b border-gray-100">
                          <span className="text-[11px] text-gray-500 font-mono">NODE_TYPE</span>
                          <span className="text-[11px] font-mono font-semibold capitalize bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-100">
                            {flow.nodes[devState?.currentNodeId || '']?.type || 'prompt'}
                          </span>
                        </div>

                        <div className="flex justify-between items-center py-1">
                          <span className="text-[11px] text-gray-500 font-mono">CLASSIFIED_INTENT</span>
                          <span className={`text-[11px] font-mono font-semibold capitalize px-2 py-0.5 rounded border ${
                            devState?.currentIntent === 'yes'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : devState?.currentIntent === 'no'
                                ? 'bg-rose-50 text-rose-700 border-rose-100'
                                : 'bg-gray-50 text-gray-600 border-gray-200'
                          }`}>
                            {devState?.currentIntent || 'none'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 3. Variables Dictionary status card */}
                    <div className="bg-white border border-[#E5E2DA] rounded-xl p-4 shadow-xs">
                      <span className="text-xs font-semibold text-gray-700 block mb-3 flex items-center gap-1">
                        <Database className="w-3.5 h-3.5 text-emerald-500" /> Variables Extracted
                      </span>

                      <div className="space-y-2">
                        <div className="flex justify-between items-center p-2 rounded bg-[#FAF9F5] border border-[#E5E2DA]">
                          <span className="text-[11px] font-mono text-gray-500 flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-gray-400" /> name
                          </span>
                          <span className="text-[11px] font-semibold text-gray-800">
                            {devState?.variables['name'] || <span className="text-gray-300 italic font-normal">undefined</span>}
                          </span>
                        </div>

                        <div className="flex justify-between items-center p-2 rounded bg-[#FAF9F5] border border-[#E5E2DA]">
                          <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-gray-400" /> email
                          </span>
                          <span className="text-[11px] font-semibold text-gray-800">
                            {devState?.variables['email'] || <span className="text-gray-300 italic font-normal">undefined</span>}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 4. State JSON visualizer */}
                    <div className="bg-white border border-[#E5E2DA] rounded-xl p-4 shadow-xs">
                      <span className="text-xs font-semibold text-gray-700 block mb-3 flex items-center gap-1">
                        <Code className="w-3.5 h-3.5 text-amber-500" /> Live Memory Object
                      </span>
                      <div className="bg-gray-900 text-gray-100 p-3 rounded-lg font-mono text-[10px] leading-relaxed overflow-x-auto max-h-48 overflow-y-auto border border-gray-800">
                        <pre>{JSON.stringify(devState, null, 2)}</pre>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Reset Area */}
                  <div className="border-t border-[#E5E2DA] p-4 bg-[#FAF9F5]">
                    <button
                      onClick={resetSession}
                      className="w-full py-3 text-xs font-semibold rounded-lg bg-white border border-[#E5E2DA] text-gray-700 hover:bg-gray-50 hover:text-red-600 hover:border-red-200 transition-all flex items-center justify-center gap-1.5 shadow-xs"
                      id="btn-telemetry-reset"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Purge Memory State
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
