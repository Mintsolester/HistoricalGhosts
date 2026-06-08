/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface HistoricalFigure {
  id: string;
  name: string;
  title: string;
  era: string;
  category: 'Science' | 'Philosophy' | 'Arts & Polymath' | 'Leadership';
  avatarEmoji: string;
  accentColor: string; // Tailwind class like "cyan-500", "amber-500", "purple-500"
  glowColor: string; // Hex glow e.g., "rgba(6, 182, 212, 0.4)"
  shortBio: string;
  traits: string[];
  knowledgeDomains: string[];
  famousQuotes: string[];
  voiceParams: {
    pitch: number; // For web speech
    rate: number;
    lang: string;
    gender: 'male' | 'female';
  };
  systemPrompt: string;
  initialGreeting: string;
  blueprintCapabilities: {
    cityIdea: string;
    startupIdea: string;
    paradoxIdea: string;
  };
}

export interface Message {
  id: string;
  senderId: string; //figure ID, or 'user', or 'moderator'
  senderName: string;
  text: string;
  timestamp: string;
  isAudioPlaying?: boolean;
}

export interface DebateState {
  topic: string;
  participants: string[]; // Figure IDs
  messages: Message[];
  status: 'idle' | 'running' | 'paused';
  turnIndex: number;
}
