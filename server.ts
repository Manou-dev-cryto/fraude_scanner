/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { type ErrorRequestHandler } from 'express';
import path from 'path';
import { pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import smsExamples from './src/data/sms_examples.json' with { type: 'json' };
import officialFormats from './src/data/official_formats.json' with { type: 'json' };
import sampleCourses from './src/data/sample_courses.json' with { type: 'json' };
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { LOCAL_UPLOAD_LIMIT_BYTES, VERCEL_UPLOAD_LIMIT_BYTES } from './src/uploadLimits.ts';

dotenv.config({ path: ['.env.local', '.env'] });

const { analyzeSmsWithGemma, handleLearningCommand } = await import('./src/server/gemmaService.ts');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isVercel = process.env.VERCEL === '1';
const uploadLimitBytes = isVercel ? VERCEL_UPLOAD_LIMIT_BYTES : LOCAL_UPLOAD_LIMIT_BYTES;
const requestBodyLimit = isVercel ? '4.25mb' : '50mb';

app.use(express.json({ limit: requestBodyLimit }));
app.use(express.urlencoded({ extended: true, limit: requestBodyLimit }));

function getBase64ByteLength(value: string): number | null {
  const base64 = value.trim();
  if (
    !base64 ||
    base64.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)
  ) {
    return null;
  }

  const firstPaddingIndex = base64.indexOf('=');
  const dataLength = firstPaddingIndex === -1 ? base64.length : firstPaddingIndex;
  const padding = base64.length - dataLength;
  if (
    (padding === 1 && dataLength % 4 !== 3) ||
    (padding === 2 && dataLength % 4 !== 2)
  ) {
    return null;
  }

  return (base64.length / 4) * 3 - padding;
}

function logServerError(context: string, error: unknown): void {
  console.error(context, {
    errorName: error instanceof Error ? error.name : 'UnknownError',
  });
}

function getPublicErrorMessage(error: unknown, fallback: string): string {
  if (process.env.NODE_ENV === 'production' || isVercel) {
    return fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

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

    if (imageBase64 !== undefined && imageBase64 !== null) {
      if (typeof imageBase64 !== 'string') {
        return res.status(400).json({
          error: 'Capture invalide',
          message: 'La capture envoyée est invalide.',
        });
      }

      if (imageBase64) {
        const imageSizeBytes = getBase64ByteLength(imageBase64);
        if (imageSizeBytes === null) {
          return res.status(400).json({
            error: 'Capture invalide',
            message: 'La capture envoyée est invalide.',
          });
        }

        if (isVercel && imageSizeBytes > VERCEL_UPLOAD_LIMIT_BYTES) {
          return res.status(413).json({
            error: 'Capture trop volumineuse',
            message: 'La capture dépasse la limite autorisée de 3 MiB en production.',
          });
        }
      }
    }

    const result = await analyzeSmsWithGemma({
      text,
      sender,
      imageBase64,
      mimeType,
      language: language || 'fr',
    });
    res.json(result);
  } catch (error: any) {
    logServerError('Scan endpoint error', error);
    res.status(500).json({
      error: 'Erreur lors de l\'analyse du SMS',
      message: getPublicErrorMessage(error, 'Erreur interne du serveur'),
    });
  }
});

// Learning mode route (handles /apprendre, /plan, /quiz, /resume, /stop)
app.post('/api/learning', async (req, res) => {
  try {
    const result = await handleLearningCommand(req.body);
    res.json(result);
  } catch (error: any) {
    logServerError('Learning endpoint error', error);
    res.status(500).json({
      error: 'Erreur lors du traitement de la commande d\'apprentissage',
      message: getPublicErrorMessage(error, 'Erreur interne du serveur'),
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

    const base64 = fileBase64.trim();
    const fileSizeBytes = getBase64ByteLength(base64);
    if (fileSizeBytes === null) {
      return res.status(400).json({ message: 'Le contenu du fichier est invalide.' });
    }

    if (fileSizeBytes > uploadLimitBytes) {
      const uploadLimitMiB = uploadLimitBytes / (1024 * 1024);
      return res.status(413).json({
        message: `Le fichier dépasse la limite autorisée de ${uploadLimitMiB} MiB${isVercel ? ' en production' : ' en local'}.`,
      });
    }

    const extension = path.extname(fileName).toLowerCase();
    if (!['.pdf', '.txt', '.md'].includes(extension)) {
      return res.status(415).json({ message: 'Formats acceptés : PDF, TXT et MD.' });
    }

    const fileBuffer = Buffer.from(base64, 'base64');
    let content: string;

    if (extension === '.pdf') {
      if (fileBuffer.subarray(0, 1024).indexOf(Buffer.from('%PDF-')) === -1) {
        return res.status(422).json({ message: 'Le fichier PDF semble invalide.' });
      }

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
    logServerError('Learning file extraction error', error);
    res.status(422).json({
      message: 'Impossible de lire ce fichier. Vérifiez qu’il est valide et non protégé par mot de passe.',
    });
  }
});

const requestErrorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const status = typeof error === 'object' && error !== null && 'status' in error
    ? Number(error.status)
    : undefined;

  if (status === 413) {
    res.status(413).json({
      error: 'Requête trop volumineuse',
      message: isVercel
        ? 'La requête dépasse la limite autorisée en production.'
        : 'La requête dépasse la limite autorisée.',
    });
    return;
  }

  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({
      error: 'Requête invalide',
      message: 'Le contenu JSON de la requête est invalide.',
    });
    return;
  }

  logServerError('Unhandled request error', error);
  res.status(500).json({
    error: 'Erreur interne du serveur',
    message: getPublicErrorMessage(error, 'Erreur interne du serveur'),
  });
};

app.use(requestErrorHandler);

async function startLocalServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve('public')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve('public', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Moov / T-Money Fraude Scanner server running on http://0.0.0.0:${PORT}`);
  });
}

const isDirectExecution = Boolean(
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
);

if (!isVercel && isDirectExecution) {
  startLocalServer().catch((error) => {
    logServerError('Failed to start local server', error);
    process.exit(1);
  });
}

export default app;
