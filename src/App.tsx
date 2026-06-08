/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Radio, 
  Atom, 
  Brain, 
  Compass, 
  HelpCircle, 
  Send, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  Plus, 
  Users, 
  Wrench, 
  Info, 
  Network, 
  MapPin, 
  TrendingUp, 
  RotateCcw, 
  AlertCircle, 
  Terminal, 
  Activity,
  User,
  ExternalLink,
  ChevronRight,
  Sparkle
} from 'lucide-react';
import { HISTORICAL_FIGURES, getFigureById } from './data';
import { HistoricalFigure, Message, DebateState } from './types';

export default function App() {
  // Navigation / Tabs state
  // 'chat' | 'debate' | 'forge' | 'codex'
  const [activeTab, setActiveTab] = useState<'chat' | 'debate' | 'forge' | 'codex'>('chat');

  // Unified global setup states
  const [selectedFigure, setSelectedFigure] = useState<HistoricalFigure>(HISTORICAL_FIGURES[0]);
  const [apiKeyError, setApiKeyError] = useState<boolean>(false);

  // One-on-One chat states
  const [chatMessages, setChatMessages] = useState<Record<string, Message[]>>({});
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);

  // Voice Speech settings
  const [isSpeechEnabled, setIsSpeechEnabled] = useState<boolean>(true);
  const [activeSpeechUtterance, setActiveSpeechUtterance] = useState<SpeechSynthesisUtterance | null>(null);
  const [isCurrentlyVocalizing, setIsCurrentlyVocalizing] = useState<boolean>(false);
  const [vocalizingText, setVocalizingText] = useState<string>('');

  // Debate Chamber states
  const [debateParticipants, setDebateParticipants] = useState<string[]>(['einstein', 'tesla', 'socrates']);
  const [debateTopicPreset, setDebateTopicPreset] = useState<string>('Visions of the Future: The Ethics and Harnessing of Cosmic Energy');
  const [customDebateTopic, setCustomDebateTopic] = useState<string>('');
  const [debateState, setDebateState] = useState<DebateState>({
    topic: '',
    participants: [],
    messages: [],
    status: 'idle',
    turnIndex: 0
  });
  const [isDebating, setIsDebating] = useState<boolean>(false);
  const [isAutoDebating, setIsAutoDebating] = useState<boolean>(false);
  const autoDebateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Creative Forge / Blueprint states
  const [forgeFigure, setForgeFigure] = useState<HistoricalFigure>(HISTORICAL_FIGURES[2]); // Default Leonardo
  const [forgeType, setForgeType] = useState<'city' | 'startup' | 'paradox'>('city');
  const [customForgePrompt, setCustomForgePrompt] = useState<string>('');
  const [isForging, setIsForging] = useState<boolean>(false);
  const [forgedBlueprint, setForgedBlueprint] = useState<{
    title: string;
    schematicOverview: string;
    specs: string[];
    roadmap: string[];
    monologue: string;
  } | null>(null);

  // Technical canvas drawing waves reference
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dialogueContainerRef = useRef<HTMLDivElement | null>(null);
  const debateContainerRef = useRef<HTMLDivElement | null>(null);

  // Initial greeting setups
  useEffect(() => {
    // Populate greetings
    const initialGreetings: Record<string, Message[]> = {};
    HISTORICAL_FIGURES.forEach(fig => {
      initialGreetings[fig.id] = [
        {
          id: `greet-${fig.id}`,
          senderId: fig.id,
          senderName: fig.name,
          text: fig.initialGreeting,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ];
    });
    setChatMessages(initialGreetings);

    // Check backend API connection
    checkApiHealth();
  }, []);

  // Check backend server or environment configurations
  const checkApiHealth = async () => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      if (!data.hasApiKey) {
        setApiKeyError(true);
      }
    } catch (e) {
      console.error('Error contacting health check server:', e);
    }
  };

  // Scroll to bottom of dialogue rooms
  useEffect(() => {
    if (dialogueContainerRef.current) {
      dialogueContainerRef.current.scrollTop = dialogueContainerRef.current.scrollHeight;
    }
  }, [chatMessages, isChatLoading, activeTab]);

  useEffect(() => {
    if (debateContainerRef.current) {
      debateContainerRef.current.scrollTop = debateContainerRef.current.scrollHeight;
    }
  }, [debateState.messages, activeTab]);

  // Handle Speech synthesis hook
  const speakText = (text: string, figure: HistoricalFigure) => {
    if (!isSpeechEnabled) return;
    try {
      window.speechSynthesis.cancel(); // Stop current speech if any

      const speechTextNormalized = text.replace(/[*#`_\\]/g, ''); // Clean markdown characters
      const utterance = new SpeechSynthesisUtterance(speechTextNormalized);
      
      // Attempt to configure realistic voice attributes
      utterance.rate = figure.voiceParams.rate;
      utterance.pitch = figure.voiceParams.pitch;
      utterance.lang = figure.voiceParams.lang;

      // Select matching voice in system
      const voices = window.speechSynthesis.getVoices();
      let matchedVoice = null;
      if (figure.voiceParams.lang) {
        matchedVoice = voices.find(v => v.lang.startsWith(figure.voiceParams.lang));
      }
      if (!matchedVoice) {
        matchedVoice = voices.find(v => v.name.toLowerCase().includes(figure.voiceParams.gender === 'male' ? 'male' : 'female'));
      }
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => {
        setIsCurrentlyVocalizing(true);
        setVocalizingText(speechTextNormalized.substring(0, 80) + '...');
      };

      utterance.onend = () => {
        setIsCurrentlyVocalizing(false);
      };

      utterance.onerror = () => {
        setIsCurrentlyVocalizing(false);
      };

      setActiveSpeechUtterance(utterance);
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
      setIsCurrentlyVocalizing(false);
    }
  };

  // Stop vocal speech
  const stopSpeech = () => {
    window.speechSynthesis.cancel();
    setIsCurrentlyVocalizing(false);
  };

  // Canvas Oscilloscope Animation Loop
  useEffect(() => {
    let animationId: number;
    let phase = 0;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        animationId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Make high-DPI scaling
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      ctx.clearRect(0, 0, width, height);

      // Determine active status: vocalizing (active high wave) or thinking/idle (subtle low wave)
      const isActive = isCurrentlyVocalizing;
      const waveCount = 3;
      
      ctx.lineWidth = 1.5;
      
      for (let i = 0; i < waveCount; i++) {
        ctx.beginPath();
        const amplitude = isActive 
          ? (height * 0.35) / (i + 1) 
          : (height * 0.12) / (i + 1);
        const frequency = isActive 
          ? 0.015 * (i + 1) 
          : 0.008 * (i + 1);
        const speed = isActive ? 0.15 : 0.03;

        // Custom glow or accent color depending on current active view
        ctx.strokeStyle = isActive 
          ? `rgba(6, 182, 212, ${0.8 - (i * 0.25)})` // Cyber cyan glow
          : `rgba(99, 102, 241, ${0.4 - (i * 0.1)})`; // Mystical slate glow

        ctx.shadowBlur = isActive ? 10 : 0;
        ctx.shadowColor = 'rgba(6, 182, 212, 0.5)';

        for (let x = 0; x < width; x++) {
          const y = (height / 2) + Math.sin(x * frequency + phase * speed) * amplitude * Math.sin(x * Math.PI / width);
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      phase += 1;
      animationId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [isCurrentlyVocalizing]);

  // Clean speech synthesis list on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  // Auto chatbot debates ticker
  useEffect(() => {
    if (isAutoDebating && debateState.status === 'running') {
      const nextSpeakerTrigger = async () => {
        await advanceDebateNextTurn();
      };
      
      // Triggers turn every 10 seconds to allow natural audio synthesis to finish or user to inspect
      autoDebateIntervalRef.current = setInterval(nextSpeakerTrigger, 9500);
    } else {
      if (autoDebateIntervalRef.current) {
        clearInterval(autoDebateIntervalRef.current);
        autoDebateIntervalRef.current = null;
      }
    }

    return () => {
      if (autoDebateIntervalRef.current) {
        clearInterval(autoDebateIntervalRef.current);
      }
    };
  }, [isAutoDebating, debateState.turnIndex, debateState.status, debateState.participants]);


  // ==========================================
  // HANDLERS FOR ACTIONS
  // ==========================================

  // One-on-One chat submission
  const handleSendChatMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim() || isChatLoading) return;

    const currentFigure = selectedFigure;
    const userMessageText = inputMessage.trim();
    setInputMessage('');

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      senderId: 'user',
      senderName: 'You',
      text: userMessageText,
      timestamp
    };

    // Update messages locally
    const currentList = chatMessages[currentFigure.id] || [];
    const updatedMessages = [...currentList, userMessage];
    setChatMessages(prev => ({
      ...prev,
      [currentFigure.id]: updatedMessages
    }));

    setIsChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          figureId: currentFigure.id,
          // Exclude first greeting from model history if we want
          messages: updatedMessages
        })
      });

      if (!response.ok) {
        throw new Error('Holographic response channel disconnected.');
      }

      const data = await response.json();
      
      const botMessage: Message = {
        id: `bot-${Date.now()}`,
        senderId: currentFigure.id,
        senderName: currentFigure.name,
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatMessages(prev => ({
        ...prev,
        [currentFigure.id]: [...updatedMessages, botMessage]
      }));

      // Automatically speak the response
      speakText(data.text, currentFigure);

    } catch (err: any) {
      console.error(err);
      const errorMessage: Message = {
        id: `err-${Date.now()}`,
        senderId: 'moderator',
        senderName: 'Museum Systems',
        text: `Simulation disrupted: ${err?.message || 'Server error. Ensure your GEMINI_API_KEY is configured.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => ({
        ...prev,
        [currentFigure.id]: [...updatedMessages, errorMessage]
      }));
    } finally {
      setIsChatLoading(false);
    }
  };

  // Toggle Debate chamber figures selecction
  const handleToggleDebateParticipant = (id: string) => {
    if (debateParticipants.includes(id)) {
      if (debateParticipants.length <= 2) return; // Keep at least two thinkers
      setDebateParticipants(prev => prev.filter(pId => pId !== id));
    } else {
      if (debateParticipants.length >= 4) return; // Limit to four for display space & context
      setDebateParticipants(prev => [...prev, id]);
    }
  };

  // Start the debate chamber
  const handleStartFieldDebate = () => {
    const topic = customDebateTopic.trim() || debateTopicPreset;
    
    // Clear out any previous intervals
    if (autoDebateIntervalRef.current) {
      clearInterval(autoDebateIntervalRef.current);
    }
    setIsAutoDebating(false);

    // Build introductory moderator message
    const introMessage: Message = {
      id: `mod-intro-${Date.now()}`,
      senderId: 'moderator',
      senderName: 'Archival AI Moderator',
      text: `Welcome, scholars and guests. Today we have gathered the recreated minds of ${debateParticipants.map(id => getFigureById(id)?.name).join(', ')} inside this neural chamber. We shall scrutinize the topic: "${topic}". Let us begin.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setDebateState({
      topic,
      participants: debateParticipants,
      messages: [introMessage],
      status: 'running',
      turnIndex: 0
    });
  };

  // Advances the debate by one speaker turn
  const advanceDebateNextTurn = async () => {
    if (debateState.status !== 'running' || debateState.participants.length === 0 || isDebating) return;

    setIsDebating(true);

    // Work out the next speaker to cycle through participants linearly
    const listIndex = debateState.turnIndex % debateState.participants.length;
    const speakerId = debateState.participants[listIndex];
    const currentSpeaker = getFigureById(speakerId);

    if (!currentSpeaker) {
      setIsDebating(false);
      return;
    }

    try {
      const response = await fetch('/api/debate-next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: debateState.topic,
          participantIds: debateState.participants,
          messages: debateState.messages.slice(-10), // Send last 10 lines of back-and-forth context
          currentSpeakerId: speakerId
        })
      });

      if (!response.ok) {
        throw new Error('Reconstruction interrupted.');
      }

      const data = await response.json();
      const speakerResponse: Message = {
        id: `debate-${Date.now()}`,
        senderId: currentSpeaker.id,
        senderName: currentSpeaker.name,
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setDebateState(prev => ({
        ...prev,
        messages: [...prev.messages, speakerResponse],
        turnIndex: prev.turnIndex + 1
      }));

      // Speak output as custom thinker
      speakText(data.text, currentSpeaker);

    } catch (err: any) {
      console.error(err);
      const errorMsg: Message = {
        id: `err-de-${Date.now()}`,
        senderId: 'moderator',
        senderName: 'Museum Systems',
        text: `Vocalizer grid node failure: ${err?.message || 'Server communication broken.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setDebateState(prev => ({
        ...prev,
        messages: [...prev.messages, errorMsg],
        status: 'paused'
      }));
      setIsAutoDebating(false);
    } finally {
      setIsDebating(false);
    }
  };

  // Reset current debate
  const handleResetDebate = () => {
    setIsAutoDebating(false);
    if (autoDebateIntervalRef.current) {
      clearInterval(autoDebateIntervalRef.current);
    }
    setDebateState({
      topic: '',
      participants: [],
      messages: [],
      status: 'idle',
      turnIndex: 0
    });
  };

  // Forge custom blueprints / layout schematics
  const handleForgeBlueprint = async () => {
    setIsForging(true);
    setForgedBlueprint(null);
    try {
      const response = await fetch('/api/blueprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          figureId: forgeFigure.id,
          taskType: forgeType,
          customInput: customForgePrompt.trim()
        })
      });

      if (!response.ok) {
        throw new Error('Failed to synchronize design matrix.');
      }

      const data = await response.json();
      setForgedBlueprint(data);

      // Play the monologue voice output
      speakText(data.monologue, forgeFigure);

    } catch (err: any) {
      console.error(err);
      // Populate placeholder error printout inside blueprint
      setForgedBlueprint({
        title: "SYSTEM DISRUPTED",
        schematicOverview: "The core quantum model state failed to synthesize. Please ensure your Gemini API secrets are loaded.",
        specs: ["ERROR CODE: GENAI_FAIL", "INTEGRATION STATUS: 404"],
        roadmap: ["Check GEMINI_API_KEY in Secrets panel", "Verify server.ts is compiling", "Re-initiate simulation sequence"],
        monologue: `I apologize, but my vision cannot be generated currently. The digital grid is unresponsive. Verify code logic and environment keys.`
      });
    } finally {
      setIsForging(false);
    }
  };


  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      
      {/* Top Museum Header Frame */}
      <header className="border-b border-emerald-500/20 bg-slate-900/60 backdrop-blur-md px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40" id="main-header">
        <div className="flex items-center gap-3">
          <div className="relative py-1 px-2.5 rounded border border-emerald-500/30 bg-emerald-950/20 text-emerald-400 font-mono text-sm tracking-widest flex items-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            NEURAL NET 08.R
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400 flex items-center gap-2">
              HISTORICAL GHOSTS
            </h1>
            <p className="text-xs text-slate-400">Archival consciousness simulation matrix</p>
          </div>
        </div>

        {/* Global Controls & Statuses */}
        <div className="flex items-center gap-3">
          {apiKeyError && (
            <div className="px-3 py-1.5 rounded-lg bg-rose-950/30 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-pulse">
              <AlertCircle size={14} />
              <span>Missing GEMINI_API_KEY in Secrets</span>
            </div>
          )}

          {/* Vocalizer controller */}
          <button 
            id="btn-voice-toggle"
            onClick={() => {
              if (isSpeechEnabled) {
                stopSpeech();
                setIsSpeechEnabled(false);
              } else {
                setIsSpeechEnabled(true);
              }
            }}
            className={`px-3 py-1.5 rounded-md border text-xs font-mono flex items-center gap-2 transition-all cursor-pointer ${
              isSpeechEnabled 
                ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.15)] hover:bg-cyan-950/50' 
                : 'bg-slate-900 border-slate-700 text-slate-500 hover:text-slate-300'
            }`}
            title="Toggle Web TTS Audio Synthesis"
          >
            {isSpeechEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>VOCALIZER: {isSpeechEnabled ? 'GRID ON' : 'MUTED'}</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col md:flex-row min-h-0" id="app-body">
        
        {/* Left Side: Navigation Links & Active Thinker profile widget */}
        <aside className="w-full md:w-80 bg-slate-900/40 border-b md:border-b-0 md:border-r border-slate-800 p-5 flex flex-col gap-6 select-none" id="sidebar">
          
          {/* Main Module Tab Selectors */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase px-2">CHAMBERS</span>
            
            <button
              id="tab-chat" 
              onClick={() => setActiveTab('chat')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-gradient-to-r from-cyan-950/40 to-indigo-950/40 text-cyan-300 border-l-2 border-cyan-400 bg-slate-900'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Radio size={16} className={activeTab === 'chat' ? 'text-cyan-400' : 'text-slate-500'} />
                <span>The Portal <span className="text-[10px] text-slate-500 font-normal">(1-on-1)</span></span>
              </div>
              <ChevronRight size={14} className="opacity-40" />
            </button>

            <button 
              id="tab-debate"
              onClick={() => setActiveTab('debate')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'debate'
                  ? 'bg-gradient-to-r from-purple-950/40 to-indigo-950/40 text-purple-300 border-l-2 border-purple-400 bg-slate-900'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users size={16} className={activeTab === 'debate' ? 'text-purple-400' : 'text-slate-500'} />
                <span>Colloquium Chamber</span>
              </div>
              <ChevronRight size={14} className="opacity-40" />
            </button>

            <button 
              id="tab-forge"
              onClick={() => setActiveTab('forge')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'forge'
                  ? 'bg-gradient-to-r from-amber-950/40 to-yellow-950/40 text-amber-300 border-l-2 border-amber-400 bg-slate-900'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Wrench size={16} className={activeTab === 'forge' ? 'text-amber-400' : 'text-slate-500'} />
                <span>Schematic Forge</span>
              </div>
              <ChevronRight size={14} className="opacity-40" />
            </button>

            <button 
              id="tab-codex"
              onClick={() => setActiveTab('codex')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'codex'
                  ? 'bg-gradient-to-r from-rose-950/40 to-red-950/40 text-rose-300 border-l-2 border-rose-400 bg-slate-900'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Compass size={16} className={activeTab === 'codex' ? 'text-rose-400' : 'text-slate-500'} />
                <span>Archival Codex</span>
              </div>
              <ChevronRight size={14} className="opacity-40" />
            </button>
          </div>

          {/* Interactive Oscilloscope & Neural Status Display */}
          <div className="mt-auto border border-slate-800/80 bg-slate-950/50 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
              <span className="flex items-center gap-1">
                <Activity size={10} className="text-cyan-400 animate-pulse" />
                DIVERGENT WAVE-STATE
              </span>
              <span>{isCurrentlyVocalizing ? 'VOCALIZING' : 'STABLE'}</span>
            </div>
            
            {/* Hologram Oscilloscope Canvas */}
            <div className="h-16 bg-slate-950 border border-slate-900 rounded-lg overflow-hidden relative">
              <canvas ref={canvasRef} className="w-full h-full block" />
              <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(2,6,23,0.85))]"></div>
            </div>

            {isCurrentlyVocalizing && (
              <div className="text-[11px] font-mono text-cyan-300 bg-cyan-950/30 border border-cyan-800/30 rounded py-1 px-2 line-clamp-1">
                🗣️ "{vocalizingText}"
              </div>
            )}
            
            <div className="text-[10px] text-slate-500 font-mono leading-relaxed border-t border-slate-900 pt-2 flex items-center justify-between">
              <span>SIMULATION SPEED</span>
              <span className="text-emerald-400">1.00 PFLOPS</span>
            </div>
          </div>
        </aside>

        {/* Center / Right Content Panel */}
        <section className="flex-1 flex flex-col bg-slate-950 relative min-h-0" id="chamber-panels">
          
          {/* =======================================================
              1. TAB: PORTAL (SINGLE CHAT VIEW)
              ======================================================= */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col min-h-0 md:flex-row">
              {/* Left Column: Thinker selector inside chat */}
              <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-900 bg-slate-900/20 p-4 flex flex-col gap-3" id="thinkers-chat-list">
                <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase px-2">SELECT ANIMA</span>
                <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 scrollbar-none">
                  {HISTORICAL_FIGURES.map(fig => {
                    const isSelected = selectedFigure.id === fig.id;
                    return (
                      <button
                        key={fig.id}
                        id={`btn-chat-select-${fig.id}`}
                        onClick={() => {
                          setSelectedFigure(fig);
                          stopSpeech();
                        }}
                        className={`flex items-center gap-3 p-2.5 rounded-lg text-left transition-all shrink-0 md:shrink border cursor-pointer ${
                          isSelected
                            ? 'bg-slate-900 border border-slate-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]'
                            : 'border border-transparent hover:bg-slate-900/40 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div 
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-lg border relative transition-all ${
                            isSelected ? 'bg-slate-950 border-cyan-400/60' : 'bg-slate-900 border-slate-800'
                          }`}
                          style={{
                            boxShadow: isSelected ? `0 0 10px ${fig.glowColor}` : 'none'
                          }}
                        >
                          <span>{fig.avatarEmoji}</span>
                          {isSelected && (
                            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-cyan-500 border-2 border-slate-950 rounded-full flex items-center justify-center">
                              <span className="w-1 h-1 bg-white rounded-full"></span>
                            </span>
                          )}
                        </div>
                        <div className="hidden md:block">
                          <h4 className={`text-xs font-semibold ${isSelected ? 'text-cyan-300' : 'text-slate-300'}`}>
                            {fig.name}
                          </h4>
                          <p className="text-[10px] text-slate-500 truncate w-36">
                            {fig.title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chat Interface Column */}
              <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
                {/* Active Figure header banner */}
                <div className="p-4 border-b border-slate-900 bg-slate-900/20 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{selectedFigure.avatarEmoji}</span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        {selectedFigure.name} 
                        <span className="text-[10px] font-mono text-slate-500 font-normal px-1.5 py-0.5 rounded border border-slate-800 bg-slate-950">
                          {selectedFigure.era}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400 font-serif italic">{selectedFigure.title}</p>
                    </div>
                  </div>
                  {/* Quick Action Suggestion */}
                  <div className="hidden lg:flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-slate-500">SAMPLE QUOTIENT:</span>
                    <button
                      onClick={() => {
                        const randomQuote = selectedFigure.famousQuotes[Math.floor(Math.random() * selectedFigure.famousQuotes.length)];
                        setInputMessage(`Explain what you meant when you said: "${randomQuote}"`);
                      }}
                      className="text-[10px] text-cyan-400 hover:text-cyan-300 transition-colors border border-cyan-800/30 hover:border-cyan-500/30 bg-cyan-950/20 px-2 py-1 rounded"
                    >
                      Analyze Maxim
                    </button>
                  </div>
                </div>

                {/* Log Messages viewport */}
                <div 
                  ref={dialogueContainerRef}
                  id="dialogue-container"
                  className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-4 scrollbar-thin"
                >
                  {(chatMessages[selectedFigure.id] || []).map((msg) => {
                    const isUser = msg.senderId === 'user';
                    const isMod = msg.senderId === 'moderator';

                    return (
                      <div 
                        key={msg.id} 
                        className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                      >
                        {/* Inline avatar */}
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border text-sm shrink-0 ${
                          isUser 
                            ? 'bg-slate-900 border-slate-800 text-slate-300' 
                            : isMod 
                              ? 'bg-red-950/20 border-red-800/30 text-rose-400' 
                              : 'bg-slate-950 border-slate-800'
                        }`}>
                          {isUser ? <User size={14} /> : isMod ? <Activity size={12} /> : selectedFigure.avatarEmoji}
                        </div>

                        {/* Content Card */}
                        <div className={`rounded-xl p-3.5 border relative ${
                          isUser 
                            ? 'bg-slate-900 border-slate-800 text-slate-200 shadow-sm' 
                            : isMod 
                              ? 'bg-rose-950/10 border-rose-950/40 text-rose-300 font-mono text-xs' 
                              : 'bg-slate-900/40 border-slate-800/60 shadow-[0_4px_12px_rgba(0,0,0,0.1)]'
                        }`}>
                          <div className="flex justify-between items-baseline gap-4 mb-1">
                            <span className="text-[11px] font-mono font-bold tracking-wider text-slate-400 uppercase">
                              {msg.senderName}
                            </span>
                            <span className="text-[9px] font-mono text-slate-500">{msg.timestamp}</span>
                          </div>
                          
                          <p className="text-xs md:text-sm leading-relaxed text-slate-200 whitespace-pre-wrap select-text">
                            {msg.text}
                          </p>

                          {/* Quick Voice Play Again for figure messages */}
                          {!isUser && !isMod && (
                            <button
                              onClick={() => speakText(msg.text, selectedFigure)}
                              className="absolute top-3.5 right-3 text-slate-500 hover:text-cyan-400 transition-colors"
                              title="Listen again"
                            >
                              <Volume2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {isChatLoading && (
                    <div className="flex gap-3 mr-auto items-center">
                      <div className="w-8 h-8 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-sm">
                        {selectedFigure.avatarEmoji}
                      </div>
                      <div className="bg-slate-900/20 border border-slate-800/40 rounded-xl px-4 py-3 text-xs text-slate-400 flex items-center gap-2">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                        </span>
                        <span>Reconstructing consciousness thought pattern...</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Tray */}
                <form 
                  id="chat-form"
                  onSubmit={handleSendChatMessage} 
                  className="p-4 border-t border-slate-900 bg-slate-950/60 backdrop-blur-sm flex gap-3"
                >
                  <input
                    type="text"
                    id="chat-input"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={`Converse with ${selectedFigure.name}... (e.g. Discuss quantum reality, ask for wisdom)`}
                    className="flex-1 bg-slate-900/60 border border-slate-800 rounded-lg py-2.5 px-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500"
                    disabled={isChatLoading}
                  />
                  <button
                    type="submit"
                    id="btn-chat-send"
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-sm"
                    disabled={isChatLoading || !inputMessage.trim()}
                  >
                    <span>FORGE</span>
                    <Send size={14} />
                  </button>
                </form>
              </div>
            </div>
          )}


          {/* =======================================================
              2. TAB: COLLOQUIUM CHAMBER (MULTI-FIGURE DEBATE ROOM)
              ======================================================= */}
          {activeTab === 'debate' && (
            <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
              
              {debateState.status === 'idle' ? (
                /* Debate configuration screen */
                <div className="flex-1 overflow-y-auto p-6 md:p-10 flex flex-col items-center justify-center max-w-3xl mx-auto w-full gap-8">
                  <div className="text-center flex flex-col items-center gap-3">
                    <div className="w-14 h-14 bg-purple-950/20 border border-purple-500/20 rounded-full flex items-center justify-center text-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.15)] mb-2">
                      <Users size={28} />
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-100 font-serif">The Colloquium Chamber</h2>
                    <p className="text-sm text-slate-400 max-w-lg">
                      Put intellectual titans in the same room. Introduce a topic, trigger an automated dialogic current, and watch them build upon or challenge each other's worldviews.
                    </p>
                  </div>

                  {/* 1. Select Figures Grid */}
                  <div className="w-full flex flex-col gap-3">
                    <label className="text-xs font-mono font-bold text-slate-400 tracking-wider uppercase">
                      Select Debate Participants (2 to 4):
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {HISTORICAL_FIGURES.map(fig => {
                        const isChosen = debateParticipants.includes(fig.id);
                        return (
                          <button
                            key={fig.id}
                            id={`btn-debate-toggle-${fig.id}`}
                            onClick={() => handleToggleDebateParticipant(fig.id)}
                            className={`flex items-center gap-3 p-3 rounded-xl text-left border cursor-pointer transition-all ${
                              isChosen
                                ? 'bg-purple-950/20 border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.1)] text-slate-100'
                                : 'bg-slate-900/40 border-slate-900 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                            }`}
                          >
                            <span className="text-2xl">{fig.avatarEmoji}</span>
                            <div>
                              <h4 className="text-xs font-bold">{fig.name}</h4>
                              <p className="text-[10px] text-slate-500 truncate w-24">{fig.category}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Select Topic Prest or Custom input */}
                  <div className="w-full flex flex-col gap-3">
                    <label className="text-xs font-mono font-bold text-slate-400 tracking-wider uppercase">
                      Chamber Thesis or Inquiry Topic:
                    </label>
                    
                    {/* Preset options */}
                    <div className="flex flex-col gap-2">
                      {[
                        'Visions of the Future: The Ethics and Harnessing of Cosmic Energy',
                        'Beyond Simple Calculation: Can Silicon Ever Possess Art, Aesthetic, or Soul?',
                        'Metropolitan Redesign: The Ideal Geometric City and its Civil Rules',
                        'Human Progress: What Defines the Greatness of a Sovereign State?'
                      ].map(preset => (
                        <button
                          key={preset}
                          onClick={() => {
                            setDebateTopicPreset(preset);
                            setCustomDebateTopic('');
                          }}
                          className={`w-full text-left p-2.5 px-3 rounded-lg text-xs border transition-all cursor-pointer ${
                            debateTopicPreset === preset && !customDebateTopic
                              ? 'bg-purple-950/10 border-purple-500/20 text-purple-300'
                              : 'bg-slate-905 border-slate-900 text-slate-400 hover:border-slate-800'
                          }`}
                        >
                          📌 {preset}
                        </button>
                      ))}
                    </div>

                    <div className="relative mt-2">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500 text-xs font-mono">
                        CUSTOM:
                      </div>
                      <input
                        type="text"
                        value={customDebateTopic}
                        onChange={(e) => {
                          setCustomDebateTopic(e.target.value);
                        }}
                        placeholder="Or construct your own debate prompt (e.g., Einstein and Tesla arguing on whether space-time bends)..."
                        className="w-full bg-slate-900/60 border border-slate-800 rounded-lg py-2 pl-20 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  {/* Initiator Button */}
                  <button
                    id="btn-initiate-debate"
                    onClick={handleStartFieldDebate}
                    className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-slate-905 font-bold rounded-xl shadow-[0_4px_20px_rgba(168,85,247,0.3)] hover:shadow-[0_4px_30px_rgba(168,85,247,0.45)] transition-all cursor-pointer text-sm"
                  >
                    ⚡ INITIATE COLLOQUIUM SYSTEM
                  </button>
                </div>
              ) : (
                /* Live Debate Feed Active screen */
                <div className="flex-1 flex flex-col min-h-0">
                  
                  {/* Topic descriptor banner */}
                  <div className="p-4 bg-slate-900/30 border-b border-purple-500/20 flex flex-wrap justify-between items-center gap-4">
                    <div className="flex-1">
                      <span className="text-[10px] font-mono font-bold text-purple-400 tracking-wider block">ACTIVE THESIS DISCOURSE</span>
                      <h3 className="text-sm font-bold text-slate-200">"{debateState.topic}"</h3>
                    </div>
                    {/* Active debate dashboard controls */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsAutoDebating(prev => !prev)}
                        className={`px-3 py-1.5 rounded text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer ${
                          isAutoDebating 
                            ? 'bg-purple-950/30 border border-purple-500/40 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.15)]' 
                            : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                        title="Auto-generates replies every 10 seconds"
                      >
                        {isAutoDebating ? <Pause size={12} /> : <Play size={12} />}
                        <span>AUTOPILOT: {isAutoDebating ? 'SIMULATING' : 'PAUSED'}</span>
                      </button>

                      <button
                        onClick={advanceDebateNextTurn}
                        disabled={isDebating || isAutoDebating}
                        className="px-3 py-1.5 bg-purple-600 disabled:bg-slate-850 disabled:text-slate-500 text-slate-950 font-bold rounded text-xs hover:bg-purple-500 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Trigger next turn immediately"
                      >
                        <span>TRIGGER NEXT TURN</span>
                        <ChevronRight size={12} />
                      </button>

                      <button
                        onClick={handleResetDebate}
                        className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-rose-400 rounded transition-all cursor-pointer"
                        title="Exit and Configure New Session"
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Debate scrolling board list */}
                  <div 
                    ref={debateContainerRef}
                    className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-4 scrollbar-thin"
                  >
                    {debateState.messages.map((m, idx) => {
                      const isMod = m.senderId === 'moderator';
                      const figure = getFigureById(m.senderId);

                      return (
                        <div 
                          key={m.id}
                          className={`flex gap-3 max-w-4xl p-3.5 rounded-xl border transition-all ${
                            isMod 
                              ? 'bg-purple-950/5 border-purple-950/30 text-purple-300 font-mono text-xs mx-auto text-center justify-center max-w-lg mt-2' 
                              : 'bg-slate-900/20 border-slate-900'
                          }`}
                          style={{
                            boxShadow: figure ? `inset 0 0 15px ${figure.glowColor}10` : 'none',
                            borderColor: figure ? `rgba(${figure.accentColor === 'indigo-400' ? '129, 140, 248' : figure.accentColor === 'cyan-400' ? '34, 211, 238' : figure.accentColor === 'amber-400' ? '251, 191, 36' : figure.accentColor === 'purple-400' ? '192, 132, 252' : figure.accentColor === 'rose-400' ? '244, 63, 94' : '244, 114, 182'}, 0.2)` : undefined
                          }}
                        >
                          {!isMod && (
                            <div className="w-10 h-10 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-xl shrink-0">
                              {figure?.avatarEmoji || '🏛️'}
                            </div>
                          )}

                          <div className="flex-1">
                            <div className="flex justify-between items-baseline mb-1">
                              <div>
                                <span className="text-xs font-bold text-slate-200">{m.senderName}</span>
                                {figure && (
                                  <span className="text-[9px] font-mono text-slate-500 ml-2">({figure.title})</span>
                                )}
                              </div>
                              <span className="text-[9px] font-mono text-slate-500">{m.timestamp}</span>
                            </div>
                            <p className="text-xs md:text-sm leading-relaxed text-slate-300 whitespace-pre-wrap select-text">
                              {m.text}
                            </p>
                          </div>
                        </div>
                      );
                    })}

                    {isDebating && (
                      <div className="flex gap-3 p-3 items-center mr-auto">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-500"></span>
                        </span>
                        <div className="text-xs text-purple-400 font-mono">
                          Simulating next sequence step in real-time dialectics...
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Interactive status banner */}
                  <div className="p-3 bg-slate-950 border-t border-slate-900 text-center text-[10px] font-mono text-slate-500">
                    💡 <span className="hover:text-purple-400 transition-colors">AUTOPILOT generates back-and-forth academic responses autonomously. Watch, listen, or advance turns dynamically.</span>
                  </div>
                </div>
              )}

            </div>
          )}


          {/* =======================================================
              3. TAB: SCHEMATIC FORGE (CREATIVE BLUEPRINTS)
              ======================================================= */}
          {activeTab === 'forge' && (
            <div className="flex-1 flex flex-col min-h-0 bg-slate-955">
              
              <div className="p-4 border-b border-slate-900 bg-slate-900/10">
                <h3 className="text-sm font-bold text-slate-200 font-serif flex items-center gap-2">
                  <Wrench size={16} className="text-amber-400" />
                  Engineering Creative Schematic Forge
                </h3>
                <p className="text-xs text-slate-400">Instruct great polymaths and thinkers to blueprint futuristic systems, startups, or conceptual paradigms.</p>
              </div>

              {/* Configure panel */}
              <div className="p-4 md:p-6 border-b border-slate-900 bg-slate-900/30 grid grid-cols-1 md:grid-cols-3 gap-4" id="forge-form">
                
                {/* 1. Pick thinker */}
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Designer Intellect</label>
                  <select
                    value={forgeFigure.id}
                    onChange={(e) => {
                      const found = getFigureById(e.target.value);
                      if (found) setForgeFigure(found);
                    }}
                    className="bg-slate-900 border border-slate-800 text-xs text-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                  >
                    {HISTORICAL_FIGURES.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.avatarEmoji} {f.name} ({f.category})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Project Category and Focus Preset */}
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Schematic Spec</label>
                  <div className="flex rounded-lg border border-slate-800 overflow-hidden text-xs">
                    {[
                      { id: 'city', label: 'City Spec' },
                      { id: 'startup', label: 'Startup Spec' },
                      { id: 'paradox', label: 'Paradox' }
                    ].map(x => (
                      <button
                        key={x.id}
                        onClick={() => {
                          setForgeType(x.id as any);
                          setCustomForgePrompt('');
                        }}
                        className={`flex-1 text-center py-2.5 transition-all cursor-pointer font-medium ${
                          forgeType === x.id 
                            ? 'bg-amber-950/30 text-amber-300 font-bold border-b border-amber-500' 
                            : 'bg-slate-900 hover:bg-slate-900/60 text-slate-400'
                        }`}
                      >
                        {x.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Freeform guidance */}
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Custom Directive Variable</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customForgePrompt}
                      onChange={(e) => setCustomForgePrompt(e.target.value)}
                      placeholder="e.g. Floating neon Venice, space elevator, quantum micro-grid..."
                      className="flex-1 bg-slate-900 border border-slate-800 text-xs text-slate-200 rounded-lg px-3 focus:outline-none focus:ring-1 focus:ring-amber-400"
                    />
                    <button
                      onClick={handleForgeBlueprint}
                      disabled={isForging}
                      className="whitespace-nowrap px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      <Sparkles size={13} />
                      <span>{isForging ? 'FORGING...' : 'MUTATE'}</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Schematic Blueprint Display Output */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-950 relative">
                
                {isForging ? (
                  // Blueprint generation loading aesthetic
                  <div className="h-96 flex flex-col items-center justify-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full border-r border-t border-amber-500 animate-spin flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full border-l border-b border-cyan-400 animate-reverse-spin"></div>
                    </div>
                    <div className="font-mono text-xs text-amber-400 animate-pulse uppercase tracking-widest">
                      [ SYNCHRONIZING MATHEMATICAL GEOMETRIES - PLOTTING ROADMAPS ]
                    </div>
                    <p className="text-[11px] text-slate-500 font-serif italic max-w-sm">
                      "Everything is connected in proportional beauty. Hold steady while the ink cures." — Leonardo da Vinci
                    </p>
                  </div>
                ) : forgedBlueprint ? (
                  // High precision Architectural Blueprint
                  <div className="max-w-4xl mx-auto border border-cyan-500/30 rounded-xl overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.05)] bg-[#031024]/80 text-cyan-100 font-mono relative">
                    
                    {/* Cyber Grid Overlay background */}
                    <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-15"></div>

                    {/* Blueprint Header */}
                    <div className="border-b border-cyan-500/30 bg-[#071833] p-4 flex flex-wrap justify-between items-center relative z-10">
                      <div>
                        <div className="text-[9px] text-cyan-500 tracking-widest uppercase">CONCEPT SCHEMATIC SPECIFICATION MATRIX</div>
                        <h4 className="text-base font-bold text-cyan-200 mt-1 uppercase flex items-center gap-2">
                          <Sparkle size={16} className="text-cyan-400 animate-spin" />
                          {forgedBlueprint.title}
                        </h4>
                      </div>
                      <div className="text-[10px] text-cyan-400 py-1 px-2.2 rounded border border-cyan-500/20 bg-slate-950/40">
                        DESIGNED BY: <span className="text-white font-bold">{forgeFigure.name.toUpperCase()}</span>
                      </div>
                    </div>

                    {/* Scientific Summary & Monologue panel */}
                    <div className="p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10 border-b border-cyan-500/20">
                      
                      <div className="flex flex-col gap-4">
                        <div className="bg-[#020b1c] border border-cyan-500/20 rounded p-4">
                          <label className="text-[10px] text-cyan-400 font-semibold uppercase block mb-1">🔍 SCHEMATIC OVERVIEW</label>
                          <p className="text-xs leading-relaxed text-cyan-100/90 font-sans">
                            {forgedBlueprint.schematicOverview}
                          </p>
                        </div>

                        <div className="bg-[#020b1c] border border-cyan-500/20 rounded p-4">
                          <label className="text-[10px] text-cyan-400 font-semibold uppercase block mb-1">🛠️ PARAMETRIC NUMERICS / STRUCTURAL SPECS</label>
                          <ul className="flex flex-col gap-1.5 text-xs text-cyan-200">
                            {forgedBlueprint.specs.map((spec, i) => (
                              <li key={i} className="flex items-center gap-2">
                                <span className="text-cyan-400 font-black">▶</span>
                                <span>{spec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="bg-[#041530] border border-amber-500/20 rounded p-4 relative overflow-hidden flex flex-col justify-between">
                        {/* Quote design lines */}
                        <div className="absolute top-0 right-0 w-16 h-16 border-r-2 border-t-2 border-amber-500/30 pointer-events-none"></div>
                        
                        <div>
                          <label className="text-[10px] text-amber-400 font-semibold uppercase block mb-2 font-mono">📡 CONVERSATION EXCERPT MONOLOGUE</label>
                          <p className="text-xs md:text-sm italic leading-relaxed text-yellow-100 font-serif">
                            "{forgedBlueprint.monologue}"
                          </p>
                        </div>

                        <div className="mt-4 border-t border-cyan-500/20 pt-3 flex items-center gap-2.5">
                          <button
                            onClick={() => speakText(forgedBlueprint.monologue, forgeFigure)}
                            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-slate-950 text-[10px] font-bold rounded flex items-center gap-1 transition-colors cursor-pointer"
                            title="Recalibrate Voice read-out"
                          >
                            <Volume2 size={12} />
                            <span>Vocalize Excerpt</span>
                          </button>
                          <span className="text-[9px] text-cyan-500 font-mono">COGNITIVE INDEX: S-LEVEL</span>
                        </div>
                      </div>

                    </div>

                    {/* Schematic Implementation Roadmap */}
                    <div className="p-4 md:p-6 bg-[#04122b]/50 relative z-10 w-full">
                      <label className="text-[10px] text-cyan-400 font-semibold uppercase block mb-4">📍 IMPLEMENTATION MATRIX ROADMAP PANELS</label>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        {forgedBlueprint.roadmap.map((stage, i) => (
                          <div key={i} className="bg-[#020914] border border-cyan-500/10 hover:border-cyan-500/30 p-3 rounded transition-all">
                            <span className="text-[10px] font-mono text-cyan-500">PHASE 0{i + 1}</span>
                            <p className="text-xs text-cyan-200 mt-1 font-sans leading-relaxed">{stage}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                ) : (
                  // Welcome screen placeholder pointing user how to use
                  <div className="h-80 flex flex-col items-center justify-center text-center max-w-sm mx-auto gap-3">
                    <Wrench size={40} className="text-slate-600 mb-1" />
                    <h4 className="text-sm font-semibold text-slate-300">Assemble a blueprint schematic</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Select your desired historical thinker, select a spec type (City redesign, unique business concept/startup, or cosmic paradox resolution), add some specs, and build your digital vector blueprint!
                    </p>
                  </div>
                )}

              </div>

            </div>
          )}


          {/* =======================================================
              4. TAB: ARCHIVAL CODEX (VAULT INFORMATION DATA)
              ======================================================= */}
          {activeTab === 'codex' && (
            <div className="flex-1 overflow-y-auto p-5 md:p-8 max-w-5xl mx-auto w-full flex flex-col gap-8 scrollbar-thin">
              
              <div className="border-b border-slate-900 pb-4 text-center sm:text-left">
                <h2 className="text-2xl font-bold font-serif text-slate-100 flex items-center justify-center sm:justify-start gap-2">
                  <Compass size={24} className="text-rose-400" />
                  Archival Codex & Figure Profiles
                </h2>
                <p className="text-xs text-slate-400 mt-1">Surgical personality reconstruction metadata records retrieved from centuries of public thought metrics.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* 1. Figures selector widgets */}
                <div className="flex flex-col gap-2 md:col-span-1">
                  <span className="text-[10px] font-mono font-bold text-rose-400 uppercase tracking-wider block mb-1">RECOVERED RECORD FILES</span>
                  <div className="flex flex-col gap-2">
                    {HISTORICAL_FIGURES.map(fig => {
                      const isSelected = selectedFigure.id === fig.id;
                      return (
                        <button
                          key={fig.id}
                          onClick={() => setSelectedFigure(fig)}
                          className={`flex items-center gap-3 p-3 rounded-xl border text-left cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-rose-950/25 border-rose-500/30'
                              : 'bg-slate-900/40 border-slate-905 hover:bg-slate-900 text-slate-400'
                          }`}
                        >
                          <span className="text-2xl">{fig.avatarEmoji}</span>
                          <div>
                            <h4 className={`text-xs font-bold ${isSelected ? 'text-rose-300' : 'text-slate-300'}`}>{fig.name}</h4>
                            <p className="text-[10px] text-slate-500 mt-0.5">{fig.era}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Focused Vault Information Card */}
                <div className="md:col-span-2 flex flex-col gap-5 bg-slate-900/20 border border-slate-900 p-6 rounded-2xl relative overflow-hidden" id="codex-vault-card">
                  
                  {/* Neon rose background decor banner line */}
                  <div className="absolute top-0 left-0 w-2 h-full bg-rose-500 opacity-20"></div>

                  <div className="flex flex-wrap justify-between items-start gap-4">
                    <div className="flex items-center gap-4">
                      <span className="text-4xl">{selectedFigure.avatarEmoji}</span>
                      <div>
                        <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                          {selectedFigure.name}
                          <span className="text-[10px] font-mono text-slate-400 font-normal py-0.5 px-2 bg-slate-950/60 border border-slate-800 rounded">
                            {selectedFigure.era}
                          </span>
                        </h3>
                        <p className="text-xs text-rose-400">{selectedFigure.title}</p>
                      </div>
                    </div>
                    
                    <span className="text-[10px] font-mono bg-slate-950/70 py-1 px-2.5 rounded border border-slate-800 text-slate-500">
                      CATEGORY: <span className="text-rose-300 font-bold">{selectedFigure.category.toUpperCase()}</span>
                    </span>
                  </div>

                  <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-sans border-t border-slate-900 pt-4">
                    {selectedFigure.shortBio}
                  </p>

                  {/* Persona parameters & traits */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-900 pt-4">
                    
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 block mb-2 uppercase">RECONSTRUCTED PERSONALITY TRAITS</span>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedFigure.traits.map(t => (
                          <span key={t} className="text-[10px] bg-slate-950 px-2 py-1 rounded text-slate-300 border border-slate-800">
                            ⚙️ {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 block mb-2 uppercase">DOMAINS OF RECONSTRUCTED KNOWLEDGE</span>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedFigure.knowledgeDomains.map(kd => (
                          <span key={kd} className="text-[10px] bg-slate-950 px-2 py-1 rounded text-cyan-300 border border-slate-800">
                            ⚛️ {kd}
                          </span>
                        ))}
                      </div>
                    </div>

                  </div>

                  {/* Quotes library container */}
                  <div className="bg-slate-950/50 rounded-xl p-4 border border-slate-900 flex flex-col gap-2.5">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block">Core Cognitive Maxims (Timeless Statements)</span>
                    <ul className="flex flex-col gap-3">
                      {selectedFigure.famousQuotes.map((q, idx) => (
                        <li key={idx} className="text-xs italic text-yellow-100 font-serif border-l-2 border-cyan-500/40 pl-3 leading-relaxed">
                          "{q}"
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Actions to load into Portal or Forge */}
                  <div className="flex flex-wrap gap-3 mt-2 border-t border-slate-900 pt-4">
                    <button
                      onClick={() => {
                        setSelectedFigure(selectedFigure);
                        setActiveTab('chat');
                      }}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-slate-950 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                    >
                      🗣️ Initiate Direct Portal Conversation
                    </button>
                    <button
                      onClick={() => {
                        setForgeFigure(selectedFigure);
                        setActiveTab('forge');
                      }}
                      className="px-4 py-2 bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100 rounded-lg text-xs transition-colors cursor-pointer"
                    >
                      🛠️ Load inside Schematic Forge
                    </button>
                  </div>

                </div>

              </div>

            </div>
          )}

        </section>

      </main>

      {/* Footer system */}
      <footer className="border-t border-slate-900 bg-slate-950 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[10px] font-mono text-slate-500" id="footer-details">
        <div>
          <span>© 3088 MUSEUM OF NEURAL CONSCIOUSNESS - LIVING SIMULATION LOGIC ACTIVATED</span>
        </div>
        <div className="flex gap-4">
          <span>PORT: 3000</span>
          <span>SYSTEM INTEGRATION: GEMINI-3.5-FLASH</span>
        </div>
      </footer>

    </div>
  );
}
