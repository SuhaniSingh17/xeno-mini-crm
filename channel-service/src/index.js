import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import axios from 'axios';
import { v4 as uuid } from 'uuid';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// In-memory queue tracker (for visibility)
const messageLog = new Map();

/**
 * POST /send
 * Called by the CRM service when a campaign fires.
 * 
 * Body: {
 *   communicationId,
 *   recipient: { id, name, email, phone },
 *   channel: "WhatsApp" | "Email" | "SMS" | "RCS",
 *   message,
 *   callbackUrl
 * }
 * 
 * Responds immediately with 202 Accepted.
 * Asynchronously simulates delivery lifecycle and fires callbacks.
 */
app.post('/send', async (req, res) => {
  const { communicationId, recipient, channel, message, callbackUrl } = req.body;

  if (!communicationId || !recipient || !channel || !callbackUrl) {
    return res.status(400).json({ error: 'communicationId, recipient, channel, callbackUrl are required' });
  }

  console.log(`\n📨 [ChannelService] Received: ${communicationId} → ${recipient.name} via ${channel}`);

  // Log it
  messageLog.set(communicationId, {
    communicationId, recipient, channel,
    status: 'received', receivedAt: new Date().toISOString(),
  });

  // Respond immediately — we don't block the CRM
  res.status(202).json({ accepted: true, communicationId });

  // Simulate the full async delivery lifecycle
  simulateDelivery({ communicationId, recipient, channel, message, callbackUrl });
});

/**
 * GET /messages  — for debugging/demo: see all processed messages
 */
app.get('/messages', (req, res) => {
  const messages = Array.from(messageLog.values());
  res.json({ total: messages.length, messages });
});

/**
 * GET /health
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'channel-service', processed: messageLog.size });
});

/**
 * Simulates the full message lifecycle asynchronously.
 *
 * Real channels work like this:
 *   CRM → Channel Provider → Carrier/App → Recipient
 *   Each hop fires a webhook back to the CRM.
 *
 * We simulate: sent → delivered → (maybe) opened → (maybe) clicked
 * With realistic delays and failure rates per channel.
 */
async function simulateDelivery({ communicationId, recipient, channel, message, callbackUrl }) {
  const config = channelConfig(channel);

  try {
    // Step 1: "sent" — message accepted by the provider
    await delay(config.sentDelay());
    await fireCallback(callbackUrl, { communicationId, event: 'sent' });
    updateLog(communicationId, 'sent');

    // Step 2: "delivered" — or "failed" 
    await delay(config.deliveredDelay());

    if (Math.random() < config.failureRate) {
      await fireCallback(callbackUrl, {
        communicationId,
        event: 'failed',
        failureReason: randomFailureReason(channel),
      });
      updateLog(communicationId, 'failed');
      return;
    }

    await fireCallback(callbackUrl, { communicationId, event: 'delivered' });
    updateLog(communicationId, 'delivered');

    // Step 3: "opened" — probabilistic, with delay
    await delay(config.openDelay());
    if (Math.random() < config.openRate) {
      await fireCallback(callbackUrl, { communicationId, event: 'opened' });
      updateLog(communicationId, 'opened');

      // Step 4: "clicked" — subset of opens
      await delay(config.clickDelay());
      if (Math.random() < config.clickRate) {
        await fireCallback(callbackUrl, { communicationId, event: 'clicked' });
        updateLog(communicationId, 'clicked');
      }
    }
  } catch (err) {
    console.error(`[ChannelService] Error simulating ${communicationId}:`, err.message);
  }
}

/**
 * Channel-specific behaviour config.
 * Real channels have different delivery speeds, open rates, etc.
 */
function channelConfig(channel) {
  switch (channel) {
    case 'WhatsApp':
      return {
        sentDelay:      () => randMs(500, 1500),
        deliveredDelay: () => randMs(1000, 3000),
        openDelay:      () => randMs(2000, 8000),
        clickDelay:     () => randMs(1000, 5000),
        failureRate: 0.05,
        openRate:    0.70,  // WhatsApp has high open rates
        clickRate:   0.35,
      };
    case 'Email':
      return {
        sentDelay:      () => randMs(200, 800),
        deliveredDelay: () => randMs(500, 2000),
        openDelay:      () => randMs(5000, 15000),
        clickDelay:     () => randMs(2000, 8000),
        failureRate: 0.08,
        openRate:    0.35,  // Email open rates are lower
        clickRate:   0.25,
      };
    case 'SMS':
      return {
        sentDelay:      () => randMs(300, 1000),
        deliveredDelay: () => randMs(800, 2500),
        openDelay:      () => randMs(1000, 5000),
        clickDelay:     () => randMs(500, 3000),
        failureRate: 0.04,
        openRate:    0.85,  // SMS open rates are very high
        clickRate:   0.15,
      };
    case 'RCS':
      return {
        sentDelay:      () => randMs(400, 1200),
        deliveredDelay: () => randMs(600, 2000),
        openDelay:      () => randMs(2000, 7000),
        clickDelay:     () => randMs(1000, 4000),
        failureRate: 0.10, // RCS has lower reach
        openRate:    0.60,
        clickRate:   0.30,
      };
    default:
      return {
        sentDelay:      () => randMs(500, 2000),
        deliveredDelay: () => randMs(1000, 4000),
        openDelay:      () => randMs(3000, 10000),
        clickDelay:     () => randMs(1000, 5000),
        failureRate: 0.10,
        openRate:    0.50,
        clickRate:   0.20,
      };
  }
}

function randomFailureReason(channel) {
  const reasons = {
    WhatsApp: ['Number not on WhatsApp', 'User blocked messages', 'Invalid number'],
    Email:    ['Mailbox full', 'Address not found', 'Spam filter blocked'],
    SMS:      ['Number unreachable', 'DND registry', 'Invalid number format'],
    RCS:      ['Device not RCS-capable', 'Carrier not supported'],
  };
  const list = reasons[channel] || ['Unknown failure'];
  return list[Math.floor(Math.random() * list.length)];
}

async function fireCallback(url, payload, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await axios.post(url, payload, { timeout: 5000 });
      console.log(`  ✅ [Callback] ${payload.communicationId} → ${payload.event}`);
      return;
    } catch (err) {
      console.warn(`  ⚠️  [Callback] Attempt ${attempt}/${retries} failed for ${payload.communicationId}: ${err.message}`);
      if (attempt < retries) await delay(1000 * attempt); // exponential backoff
    }
  }
  console.error(`  ❌ [Callback] All retries failed for ${payload.communicationId}`);
}

function updateLog(id, status) {
  const entry = messageLog.get(id);
  if (entry) messageLog.set(id, { ...entry, status, updatedAt: new Date().toISOString() });
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function randMs(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Error handler
app.use((err, req, res, next) => {
  console.error('[ChannelService Error]', err.message);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`\n📡 Channel Service running on http://localhost:${PORT}`);
  console.log(`📬 Send endpoint:  POST http://localhost:${PORT}/send`);
  console.log(`🔍 Message log:    GET  http://localhost:${PORT}/messages\n`);
});
