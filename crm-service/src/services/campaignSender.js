import axios from 'axios';
import prisma from '../prisma/client.js';
import { resolveSegmentCustomers, personaliseMessage } from './segmentEngine.js';

const CHANNEL_SERVICE_URL = process.env.CHANNEL_SERVICE_URL || 'http://localhost:4000';
const CRM_RECEIPT_URL = process.env.CRM_RECEIPT_URL || 'http://localhost:3000';

/**
 * Main entry point: fire a campaign to all customers in its segment.
 * 
 * Flow:
 * 1. Resolve segment → get matching customers
 * 2. Personalise message for each customer
 * 3. Create Communication records (status: queued)
 * 4. POST each to the channel service (fire-and-forget per message)
 * 5. Channel service simulates delivery and POSTs back to /api/receipt
 */
export async function fireCampaign(campaignId) {
  const campaign = await prisma.campaign.findUniqueOrThrow({
    where: { id: campaignId },
    include: { segment: true },
  });

  // Update campaign status to running
  await prisma.campaign.update({
    where: { id: campaignId },
    data: { status: 'running', sentAt: new Date() },
  });

  // Resolve which customers are in this segment
  const rules = JSON.parse(campaign.segment.rules || '[]');
  const customers = await resolveSegmentCustomers(prisma, rules);

  if (customers.length === 0) {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'completed', completedAt: new Date() },
    });
    return { dispatched: 0 };
  }

  // Create communication records and fire each to channel service
  const dispatched = [];

  for (const customer of customers) {
    const personalised = personaliseMessage(campaign.message, customer);

    // Create communication record
    const comm = await prisma.communication.create({
      data: {
        campaignId,
        customerId: customer.id,
        channel: campaign.channel,
        message: personalised,
        status: 'queued',
      },
    });

    // Dispatch to channel service (non-blocking)
    dispatchToChannel({
      communicationId: comm.id,
      recipient: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      },
      channel: campaign.channel,
      message: personalised,
      callbackUrl: `${CRM_RECEIPT_URL}/api/receipt`,
    }).catch(err => {
      console.error(`[CampaignSender] Failed to dispatch comm ${comm.id}:`, err.message);
    });

    dispatched.push(comm.id);
  }

  console.log(`[CampaignSender] Campaign ${campaignId} → dispatched ${dispatched.length} messages`);

  // Schedule a check to mark campaign completed after all callbacks expected
  // Give generous time: 30s per message + 5s buffer
  const timeout = customers.length * 1000 + 15000;
  setTimeout(() => markCampaignCompleted(campaignId), timeout);

  return { dispatched: dispatched.length };
}

async function dispatchToChannel(payload) {
  await axios.post(`${CHANNEL_SERVICE_URL}/send`, payload, {
    timeout: 5000,
  });
}

async function markCampaignCompleted(campaignId) {
  const pending = await prisma.communication.count({
    where: { campaignId, status: { in: ['queued', 'sent'] } },
  });

  if (pending === 0) {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'completed', completedAt: new Date() },
    });
    console.log(`[CampaignSender] Campaign ${campaignId} marked completed`);
  }
}
