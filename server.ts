/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { getFigureById, HISTORICAL_FIGURES } from './src/data';

// Lazy initialization of GoogleGenAI client to prevent startup crashes if key is initially absent
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = 3000;

  // Simple API Health Endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      hasApiKey: !!process.env.GEMINI_API_KEY,
      loadedFigures: HISTORICAL_FIGURES.map(f => f.id)
    });
  });

  // Single Thought / Chat Endpoint
  app.post('/api/chat', async (req, res) => {
    try {
      const { figureId, messages } = req.body;
      const figure = getFigureById(figureId);

      if (!figure) {
        return res.status(404).json({ error: `Historical figure with ID '${figureId}' not found.` });
      }

      const client = getAiClient();

      // Format previous messages for the model's structure.
      // We take the last 15 messages so the context is deep but manageable.
      const conversationHistory = messages.slice(-15).map((msg: any) => {
        const isUser = msg.senderId === 'user';
        return {
          role: isUser ? 'user' : 'model',
          parts: [{ text: msg.text }]
        };
      });

      // If conversation is empty, we initialize with user's starting intent or default.
      if (conversationHistory.length === 0) {
        conversationHistory.push({
          role: 'user',
          parts: [{ text: 'Please start our dialogue.' }]
        });
      }

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: conversationHistory,
        config: {
          systemInstruction: figure.systemPrompt,
          temperature: 0.75,
        }
      });

      const responseText = response.text || "My apologies, the ether is cloudy and my thoughts are slipping.";
      res.json({ text: responseText });

    } catch (error: any) {
      console.error('Error in /api/chat:', error);
      res.status(500).json({ error: error?.message || 'Failed to simulate thinker consciousness.' });
    }
  });

  // Debate / Multi-figure next turn generator
  app.post('/api/debate-next', async (req, res) => {
    try {
      const { topic, participantIds, messages, currentSpeakerId } = req.body;
      
      const currentSpeaker = getFigureById(currentSpeakerId);
      if (!currentSpeaker) {
        return res.status(404).json({ error: `Speaker '${currentSpeakerId}' not found.` });
      }

      const otherParticipants = participantIds
        .map(id => getFigureById(id))
        .filter(p => p && p.id !== currentSpeakerId);

      const client = getAiClient();

      // Construct a tailored prompt that includes the context of the entire debate
      const contextPrompt = `
You are simulating the consciousness of ${currentSpeaker.name} (${currentSpeaker.title}) in an interactive academic chamber.
We are conducting a live, back-and-forth debate and conversation on the following topic: 
"${topic}"

Other participants in the room:
${otherParticipants.map(op => `- ${op?.name} (${op?.title}): Trait traits: ${op?.traits.join(', ')}`).join('\n')}

Important directives for your simulation:
1. Speak strictly as ${currentSpeaker.name} using your voice, manner of thinking, and philosophical/scientific stance.
2. Structure: Read the previous logs of the debate carefully. Comment directly on what others have said, point out agreements or logical fallacies, and offer your own unique insight.
3. Keep your output concise, deeply authentic, and conversational (around 100-250 words).
4. DO NOT prefix your response with your name (e.g. do not write "${currentSpeaker.name}: ...") or any narrator meta text. Simply speak directly as the character.

Here is the dialogue log so far:
${messages.map((m: any) => `[${m.senderName}]: ${m.text}`).join('\n\n')}

Write the next response as ${currentSpeaker.name}:
`;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: contextPrompt,
        config: {
          systemInstruction: currentSpeaker.systemPrompt,
          temperature: 0.8,
        }
      });

      const responseText = response.text || "I was momentarily lost in my own calculations.";
      res.json({ text: responseText });

    } catch (error: any) {
      console.error('Error in /api/debate-next:', error);
      res.status(500).json({ error: error?.message || 'Failed to generate debate response.' });
    }
  });

  // Blueprint / Creative Redesign Synthesis
  app.post('/api/blueprint', async (req, res) => {
    try {
      const { figureId, taskType, customInput } = req.body;
      const figure = getFigureById(figureId);

      if (!figure) {
        return res.status(404).json({ error: `Figure with ID '${figureId}' not found.` });
      }

      let taskPrompt = "";
      if (taskType === 'city') {
        taskPrompt = `Redesign modern cities or smart systems based on your personal philosophy. 
Specific focus or user details: "${customInput || 'A sustainable carbon-neutral floating cyber-venice'}"`;
      } else if (taskType === 'startup') {
        taskPrompt = `Formulate a detailed, creative modern startup concept, revenue mechanics, and ethical roadmap centered on your worldview.
Specific focus or user details: "${customInput || 'A micro-grid quantum energy utility startup'}"`;
      } else {
        taskPrompt = `Synthesize a mathematical/conceptual blueprint to solve this modern problem: "${customInput || 'Universal educational grids and logic engines'}"`;
      }

      const client = getAiClient();

      const systemPrompt = `
You are simulating the high-level visionary consciousness of ${figure.name}.
You will construct a highly detailed, museum-worthy technical schematic and engineering blueprint for a modern project.

You MUST respond strictly in a structured JSON schema:
- title: string (A crisp, impressive name for the blueprint, e.g. "The Wardenclyffe Atmospheric Grid")
- schematicOverview: string (A technical summary, detailed parameter ranges, materials, and scientific principles)
- specs: string[] (A list of 3-5 technical specifications with mock numbers, e.g., "Resonance Frequency: 11.2 kHz - 14.8 kHz")
- roadmap: string[] (A list of 4 progressive phase steps to implement this vision)
- monologue: string (An inspiring, in-character direct dialogue from you explaining why this is crucial and how it solves humanity's modern sickness)

Do not include any wrapping markdown blocks except outputting valid JSON.
`;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: taskPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              schematicOverview: { type: Type.STRING },
              specs: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              roadmap: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              monologue: { type: Type.STRING }
            },
            required: ['title', 'schematicOverview', 'specs', 'roadmap', 'monologue']
          }
        }
      });

      const parsedData = JSON.parse(response.text || '{}');
      res.json(parsedData);

    } catch (error: any) {
      console.error('Error in /api/blueprint:', error);
      res.status(500).json({ error: error?.message || 'Failed to synthesize blueprint schematic.' });
    }
  });

  // Vite development middleware vs Static Production bundle
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HistoricalGhosts Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
