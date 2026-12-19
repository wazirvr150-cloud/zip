import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const DATA_DIR = path.resolve(__dirname, 'data');
const INQUIRIES_FILE = path.join(DATA_DIR, 'inquiries.json');
const RECIPIENT_EMAIL = process.env.CONTACT_TO_EMAIL?.trim() || 'akurivarun@gmail.com';

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  topic?: unknown;
  message?: unknown;
}

interface StoredInquiry {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  receivedAt: string;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function getDeliveryChannel(): 'resend' | 'webhook' | 'mailto_fallback' {
  if (process.env.RESEND_API_KEY?.trim()) return 'resend';
  if (process.env.CONTACT_WEBHOOK_URL?.trim()) return 'webhook';
  return 'mailto_fallback';
}

function persistDevInquiry(inquiry: StoredInquiry): void {
  if (process.env.NODE_ENV === 'production') return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  let existing: StoredInquiry[] = [];
  if (fs.existsSync(INQUIRIES_FILE)) {
    try {
      const raw = fs.readFileSync(INQUIRIES_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        existing = parsed;
      }
    } catch {
      existing = [];
    }
  }
  existing.push(inquiry);
  fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(existing, null, 2), 'utf8');
}

async function deliverInquiry(inquiry: StoredInquiry): Promise<'delivered' | 'unconfigured_fallback'> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const from = process.env.CONTACT_FROM_EMAIL?.trim() || 'Portfolio <onboarding@resend.dev>';
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [RECIPIENT_EMAIL],
        reply_to: inquiry.email,
        subject: `[Portfolio ${inquiry.topic}] from ${inquiry.name} (${inquiry.id})`,
        text: `Name: ${inquiry.name}\nEmail: ${inquiry.email}\nTopic: ${inquiry.topic}\nReference: ${inquiry.id}\nReceived: ${inquiry.receivedAt}\n\n${inquiry.message}`,
      }),
    });
    if (!resp.ok) {
      throw new Error(`Resend API error (${resp.status})`);
    }
    return 'delivered';
  }

  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    const resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...inquiry,
        recipientEmail: RECIPIENT_EMAIL,
      }),
    });
    if (!resp.ok) {
      throw new Error(`Contact webhook error (${resp.status})`);
    }
    return 'delivered';
  }

  persistDevInquiry(inquiry);
  return 'unconfigured_fallback';
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/contact/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/contact/status', (_req, res) => {
    const channel = getDeliveryChannel();
    res.json({
      ok: true,
      deliveryConfigured: channel !== 'mailto_fallback',
      channel,
    });
  });

  app.post('/api/contact', async (req, res) => {
    const body = (req.body ?? {}) as ContactPayload;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : 'General Inquiry';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    const fieldErrors: Record<string, string> = {};
    if (name.length < 2) {
      fieldErrors.name = 'Please enter your name (at least 2 characters).';
    }
    if (!isValidEmail(email)) {
      fieldErrors.email = 'Please enter a valid email address.';
    }
    if (message.length < 10) {
      fieldErrors.message = 'Please enter a message of at least 10 characters.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({
        ok: false,
        error: 'Validation failed. Please review the highlighted fields.',
        fieldErrors,
      });
      return;
    }

    const id = `INQ-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;
    const receivedAt = new Date().toISOString();

    const inquiry: StoredInquiry = {
      id,
      name: name.slice(0, 120),
      email: email.slice(0, 160),
      topic: topic.slice(0, 80) || 'General Inquiry',
      message: message.slice(0, 4000),
      receivedAt,
    };

    try {
      const deliveryStatus = await deliverInquiry(inquiry);
      res.status(201).json({
        ok: true,
        id,
        receivedAt,
        deliveryStatus,
        recipientEmail: RECIPIENT_EMAIL,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Automated delivery failed. Please send directly via email or copy your message below.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const publicModelsDir = path.resolve(__dirname, 'public', 'models');
    if (fs.existsSync(publicModelsDir)) {
      app.use(
        '/models',
        express.static(publicModelsDir, {
          setHeaders: (res, filePath) => {
            if (filePath.endsWith('.glb')) {
              res.setHeader('Content-Type', 'model/gltf-binary');
            } else if (filePath.endsWith('.gltf')) {
              res.setHeader('Content-Type', 'model/gltf+json');
            }
          },
        })
      );
    }
    app.use('/models', (_req, res) => {
      res.status(404).type('text/plain').send('Model asset not found');
    });

    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.glb')) {
            res.setHeader('Content-Type', 'model/gltf-binary');
          } else if (filePath.endsWith('.gltf')) {
            res.setHeader('Content-Type', 'model/gltf+json');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (/\.(glb|gltf|bin|js|css|map|png|jpg|jpeg|webp|svg|ico|woff2?|json)$/i.test(req.path)) {
        res.status(404).type('text/plain').send('Asset not found');
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
