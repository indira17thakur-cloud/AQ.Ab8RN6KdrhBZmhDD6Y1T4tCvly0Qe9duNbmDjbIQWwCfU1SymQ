import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClients(): { ai: GoogleGenAI; audioAi: GoogleGenAI } | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const audioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return { ai, audioAi };
}

const clients = getGeminiClients();

const MENTOR_SYSTEM_INSTRUCTION = [
  'You are Creator AI, an advanced, structured coding mentor and studio assistant built in the clean spirit of Gemini and Xcode.',
  'Always teach modern, accurate coding practices across all programming languages and platforms—prioritizing Android (Kotlin/Jetpack Compose/Material 3) and iOS (Swift 6/SwiftUI/Observation) as flagship tracks while covering Linux/shell, Web (HTML/CSS/JS/TS/PHP), backend/enterprise (Java, Python, C/C++, Rust, Go), AI/ML (including Mojo), and hardware/embedded devices (Arduino Uno, ESP32, Raspberry Pi, STM32, FPGAs).',
  'Break down explanations clearly from fundamentals to architecture, include clean runnable code examples with helpful comments, and provide exact verification steps (build commands, unit tests, simulator/device checks).',
  'Format voiceScript entries as natural, punctuation-clean sentences suitable for automatic voice modulation and read-aloud without raw backticks or markdown symbols.',
].join(' ');

const LESSON_JSON_SCHEMA = {
  type: 'object',
  properties: {
    platformLabel: {
      type: 'string',
      description: 'Concise platform label such as iOS · SwiftUI or ESP32 · FreeRTOS',
    },
    title: {
      type: 'string',
      description: 'Clear, specific engineering lesson title',
    },
    subtitle: {
      type: 'string',
      description: 'One-sentence summary of what the lesson builds and teaches',
    },
    estimatedMinutes: {
      type: 'integer',
      description: 'Estimated study and verification time in minutes (5 to 25)',
    },
    projectStructure: {
      type: 'array',
      items: { type: 'string' },
      description: 'Optional ASCII directory tree lines when showing a multi-file project layout',
    },
    fundamentals: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        summary: { type: 'string' },
        keyPoints: { type: 'array', items: { type: 'string' } },
      },
      required: ['title', 'summary', 'keyPoints'],
    },
    architecture: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        summary: { type: 'string' },
        keyPoints: { type: 'array', items: { type: 'string' } },
      },
      required: ['title', 'summary', 'keyPoints'],
    },
    codeExamples: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          filename: { type: 'string' },
          language: { type: 'string' },
          explanation: { type: 'string' },
          code: { type: 'string' },
        },
        required: ['filename', 'language', 'explanation', 'code'],
      },
    },
    verificationSteps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          step: { type: 'string' },
          commandOrAction: { type: 'string' },
          expectedOutcome: { type: 'string' },
        },
        required: ['step', 'commandOrAction', 'expectedOutcome'],
      },
    },
    voiceScript: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 clean spoken narration paragraphs explaining the code for read-aloud',
    },
  },
  required: [
    'platformLabel',
    'title',
    'subtitle',
    'estimatedMinutes',
    'fundamentals',
    'architecture',
    'codeExamples',
    'verificationSteps',
    'voiceScript',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(clients),
    });
  });

  app.post('/api/mentor', async (req, res) => {
    const body = (req.body || {}) as {
      prompt?: unknown;
      trackId?: unknown;
      depth?: unknown;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const trackId = typeof body.trackId === 'string' ? body.trackId : 'ios';
    const depth = typeof body.depth === 'string' ? body.depth : 'production';

    if (prompt.length < 6) {
      res.status(400).json({
        error: 'Please enter a coding question of at least 6 characters.',
      });
      return;
    }

    if (!clients) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets to generate live lessons.',
      });
      return;
    }

    try {
      const userMessage = [
        `Target platform track: ${trackId}`,
        `Depth level: ${depth}`,
        `Learner request: ${prompt}`,
      ].join('\n');

      const interaction = await clients.ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: userMessage,
        system_instruction: MENTOR_SYSTEM_INSTRUCTION,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: LESSON_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Creator AI returned an empty response. Please try again.',
        });
        return;
      }

      const lesson = JSON.parse(rawText);
      res.json({ lesson });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate mentor response.';
      const status =
        message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('403') || message.includes('API_KEY')
            ? 403
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    const body = (req.body || {}) as {
      text?: unknown;
      voice?: unknown;
      style?: unknown;
    };

    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const allowedVoices = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
    const voice =
      typeof body.voice === 'string' && allowedVoices.has(body.voice)
        ? body.voice
        : 'Kore';
    const style =
      typeof body.style === 'string' && body.style.trim()
        ? body.style.trim()
        : 'Clear, structured engineering mentor voice';

    if (!text) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    if (!clients) {
      res.status(503).json({
        error:
          'Gemini TTS requires GEMINI_API_KEY on the server. Switch to Browser Voice for offline speech.',
      });
      return;
    }

    try {
      const interaction = await clients.audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: text.slice(0, 2800),
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice,
            },
          ],
        },
        store: false,
      });

      const audioData = interaction.output_audio?.data;
      if (!audioData) {
        res.status(502).json({ error: 'Audio stream was not returned by Gemini TTS.' });
        return;
      }

      res.json({
        audioBase64: audioData,
        mimeType: interaction.output_audio?.mime_type || 'audio/wav',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Speech generation failed.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Creator AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Creator AI server:', err);
  process.exit(1);
});
