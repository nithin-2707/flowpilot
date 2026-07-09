/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { initializeSession, processMessage } from './src/flow/flowEngine';
import { ConversationState } from './src/types';

// In-memory store for user conversation sessions
const sessions: Record<string, ConversationState> = {};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  /**
   * Health Check Endpoint
   */
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  /**
   * POST /api/chat
   * Core conversation endpoint. Expects { message, sessionId }
   */
  app.post('/api/chat', async (req, res) => {
    try {
      let { message, sessionId } = req.body;

      // Generate session ID if not provided
      if (!sessionId) {
        sessionId = Math.random().toString(36).substring(2, 11);
      }

      let state = sessions[sessionId];
      let isNew = false;

      // If session doesn't exist, initialize it
      if (!state) {
        state = initializeSession(sessionId);
        sessions[sessionId] = state;
        isNew = true;
      }

      // If it's a brand new session, trigger the initial flow nodes
      if (isNew) {
        const result = await processMessage(state, null);
        sessions[sessionId] = result.state;

        // If the user also sent an initial message in the request, run that next
        if (message && message.trim() !== '') {
          const secondResult = await processMessage(result.state, message);
          sessions[sessionId] = secondResult.state;
          return res.json({
            reply: secondResult.reply,
            sessionId,
            state: secondResult.state
          });
        }

        return res.json({
          reply: result.reply,
          sessionId,
          state: result.state
        });
      }

      // Otherwise, process the incoming user message
      const result = await processMessage(state, message);
      sessions[sessionId] = result.state;

      return res.json({
        reply: result.reply,
        sessionId,
        state: result.state
      });
    } catch (error: any) {
      console.error('API Error in /api/chat:', error);
      return res.status(500).json({
        error: error.message || 'Internal Server Error'
      });
    }
  });

  /**
   * POST /api/chat/reset
   * Resets the session state for a given sessionId
   */
  app.post('/api/chat/reset', (req, res) => {
    const { sessionId } = req.body;
    if (sessionId && sessions[sessionId]) {
      delete sessions[sessionId];
    }
    res.json({ success: true, message: 'Session reset successfully' });
  });

  // Vite middleware integration for asset compilation and HMR
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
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
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
