/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import smsExamples from './src/data/sms_examples.json' with { type: 'json' };
import officialFormats from './src/data/official_formats.json' with { type: 'json' };
import sampleCourses from './src/data/sample_courses.json' with { type: 'json' };
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

dotenv.config({ path: ['.env.local', '.env'] });

const { analyzeSmsWithGemma, handleLearningCommand } = await import('./src/server/gemmaService.ts');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health and Status
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    appName: 'Moov / T-Money Assistant & Fraude Scanner',
    model: 'gemini-3.8-flash',
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Provide test examples and official formats
app.get('/api/examples', (req, res) => {
  res.json({
    examples: smsExamples,
    formats: officialFormats,
  });
});

// Provide sample courses for the learning mode
app.get('/api/courses', (req, res) => {
  res.json(sampleCourses);
});

// Scanner route
app.post('/api/scan', async (req, res) => {
  try {
    const { text, sender, imageBase64, mimeType, language } = req.body;
    const result = await analyzeSmsWithGemma({
      text,
      sender,
      imageBase64,
      mimeType,
      language: language || 'fr',
    });
    res.json(result);
  } catch (error: any) {
    console.error('Scan endpoint error:', error);
    res.status(500).json({
      error: 'Erreur lors de l\'analyse du SMS',
      message: error.message || 'Erreur interne du serveur',
    });
  }
});

// Learning mode route (handles /apprendre, /plan, /quiz, /resume, /stop)
app.post('/api/learning', async (req, res) => {
  try {
    const result = await handleLearningCommand(req.body);
    res.json(result);
  } catch (error: any) {
    console.error('Learning endpoint error:', error);
    res.status(500).json({
      error: 'Erreur lors du traitement de la commande d\'apprentissage',
      message: error.message || 'Erreur interne du serveur',
    });
  }
});

app.post('/api/learning/extract', async (req, res) => {
  try {
    const { fileName, fileBase64 } = req.body as {
      fileName?: string;
      fileBase64?: string;
    };

    if (!fileName || typeof fileName !== 'string' || typeof fileBase64 !== 'string') {
      return res.status(400).json({ message: 'Le fichier envoyé est incomplet.' });
    }

    if (fileBase64.length > 21 * 1024 * 1024) {
      return res.status(413).json({ message: 'Le fichier dépasse la limite de 15 Mo.' });
    }

    const extension = path.extname(fileName).toLowerCase();
    if (!['.pdf', '.txt', '.md'].includes(extension)) {
      return res.status(415).json({ message: 'Formats acceptés : PDF, TXT et MD.' });
    }

    const fileBuffer = Buffer.from(fileBase64, 'base64');
    let content: string;

    if (extension === '.pdf') {
      const loadingTask = getDocument({
        data: new Uint8Array(fileBuffer),
        standardFontDataUrl: `${path.resolve('node_modules/pdfjs-dist/standard_fonts').replace(/\\/g, '/')}/`,
      });
      try {
        const pdf = await loadingTask.promise;
        if (pdf.numPages > 100) {
          return res.status(413).json({ message: 'Le PDF ne peut pas dépasser 100 pages.' });
        }

        const pages: string[] = [];
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          const pageContent = await page.getTextContent();
          pages.push(
            pageContent.items
              .map((item) => ('str' in item ? item.str : ''))
              .filter(Boolean)
              .join(' ')
          );
          await page.cleanup();
        }
        content = pages.join('\n\n');
      } finally {
        await loadingTask.destroy();
      }
    } else {
      content = new TextDecoder('utf-8', { fatal: true }).decode(fileBuffer);
    }

    content = content.replace(/\s+/g, ' ').trim().slice(0, 100_000);
    if (content.length < 30) {
      return res.status(422).json({
        message: 'Aucun texte exploitable trouvé. Pour un PDF scanné, utilisez une version avec texte sélectionnable.',
      });
    }

    res.json({
      title: path.basename(fileName, path.extname(fileName)),
      content,
      wordCount: content.split(/\s+/).length,
    });
  } catch (error) {
    console.error('Learning file extraction error:', error);
    res.status(422).json({
      message: 'Impossible de lire ce fichier. Vérifiez qu’il est valide et non protégé par mot de passe.',
    });
  }
});

// Serve frontend via Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve('dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve('dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Moov / T-Money Fraude Scanner server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
