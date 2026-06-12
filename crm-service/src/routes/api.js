import { Router } from 'express';
import prisma from '../prisma/client.js';
import { resolveSegmentCustomers } from '../services/segmentEngine.js';
import { fireCampaign } from '../services/campaignSender.js';

const router = Router();

/* ─────────────────────────────────────────
   CUSTOMERS
───────────────────────────────────────── */

// GET /api/customers
router.get('/customers', async (req, res) => {
  const { search, segment, city } = req.query;
  const where = {};
  if (search) {
    where.OR = [
      { name:  { contains: search } },
      { email: { contains: search } },
      { city:  { contains: search } },
    ];
  }
  if (segment) where.segment = segment;
  if (city)    where.city = city;

  const customers = await prisma.customer.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });
  res.json({ customers });
});

// GET /api/customers/:id
router.get('/customers/:id', async (req, res) => {
  const customer = await prisma.customer.findUniqueOrThrow({ where: { id: req.params.id } });
  const orders = await prisma.order.findMany({ where: { customerId: customer.id }, orderBy: { orderedAt: 'desc' } });
  res.json({ customer, orders });
});

// POST /api/customers  — ingest a single customer
router.post('/customers', async (req, res) => {
  const { name, email, phone, city, tags } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'name and email are required' });

  const customer = await prisma.customer.upsert({
    where: { email },
    update: { name, phone, city, tags: JSON.stringify(tags || []) },
    create: { name, email, phone, city, tags: JSON.stringify(tags || []) },
  });
  res.status(201).json({ customer });
});

// POST /api/customers/bulk  — ingest CSV rows
router.post('/customers/bulk', async (req, res) => {
  const { customers } = req.body;
  if (!Array.isArray(customers)) return res.status(400).json({ error: 'customers must be an array' });

  let created = 0, updated = 0;
  for (const c of customers) {
    if (!c.email) continue;
    const existing = await prisma.customer.findUnique({ where: { email: c.email } });
    if (existing) {
      await prisma.customer.update({ where: { email: c.email }, data: c });
      updated++;
    } else {
      await prisma.customer.create({ data: { ...c, tags: JSON.stringify(c.tags || []) } });
      created++;
    }
  }
  res.json({ created, updated });
});

// POST /api/orders  — ingest an order and update customer stats
router.post('/orders', async (req, res) => {
  const { customerId, amount, items, category } = req.body;
  if (!customerId || !amount) return res.status(400).json({ error: 'customerId and amount required' });

  const order = await prisma.order.create({
    data: { customerId, amount, items: JSON.stringify(items || []), category },
  });

  // Update customer aggregate stats
  await prisma.customer.update({
    where: { id: customerId },
    data: {
      totalSpend:    { increment: amount },
      orderCount:    { increment: 1 },
      lastOrderDate: new Date(),
    },
  });

  res.status(201).json({ order });
});

/* ─────────────────────────────────────────
   SEGMENTS
───────────────────────────────────────── */

// GET /api/segments
router.get('/segments', async (req, res) => {
  const segments = await prisma.segment.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ segments });
});

// POST /api/segments
router.post('/segments', async (req, res) => {
  const { name, description, rules, createdBy } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const rulesArr = Array.isArray(rules) ? rules : [];

  // Count how many customers match
  const matched = await resolveSegmentCustomers(prisma, rulesArr);

  const segment = await prisma.segment.create({
    data: {
      name, description,
      rules: JSON.stringify(rulesArr),
      customerCount: matched.length,
      createdBy: createdBy || 'manual',
    },
  });

  res.status(201).json({ segment, matchedCustomers: matched.length });
});

// GET /api/segments/:id/preview  — preview which customers match
router.get('/segments/:id/preview', async (req, res) => {
  const segment = await prisma.segment.findUniqueOrThrow({ where: { id: req.params.id } });
  const rules = JSON.parse(segment.rules || '[]');
  const customers = await resolveSegmentCustomers(prisma, rules);
  res.json({ customers, count: customers.length });
});

// DELETE /api/segments/:id
router.delete('/segments/:id', async (req, res) => {
  console.log("NEW DELETE ROUTE HIT");

  const segmentId = req.params.id;

  const campaignCount = await prisma.campaign.count({
    where: { segmentId }
  });

  console.log("Campaign Count:", campaignCount);

  if (campaignCount > 0) {
    return res.status(400).json({
      error: 'Cannot delete segment because campaigns are using it'
    });
  }

  await prisma.segment.delete({
    where: { id: segmentId }
  });

  res.json({ success: true });
});

/* ─────────────────────────────────────────
   CAMPAIGNS
───────────────────────────────────────── */

// GET /api/campaigns
router.get('/campaigns', async (req, res) => {
  const campaigns = await prisma.campaign.findMany({
    include: { segment: true },
    orderBy: { createdAt: 'desc' },
  });

  // Attach live stats to each
  const withStats = await Promise.all(campaigns.map(async (camp) => {
    const stats = await getCampaignStats(camp.id);
    return { ...camp, stats };
  }));

  res.json({ campaigns: withStats });
});

// GET /api/campaigns/:id
router.get('/campaigns/:id', async (req, res) => {
  const campaign = await prisma.campaign.findUniqueOrThrow({
    where: { id: req.params.id },
    include: { segment: true },
  });
  const stats = await getCampaignStats(campaign.id);
  const communications = await prisma.communication.findMany({
    where: { campaignId: campaign.id },
    include: { customer: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ campaign, stats, communications });
});

// POST /api/campaigns
router.post('/campaigns', async (req, res) => {
  const { name, segmentId, channel, message, scheduledAt } = req.body;
  if (!name || !segmentId || !channel || !message) {
    return res.status(400).json({ error: 'name, segmentId, channel, message are required' });
  }

  const campaign = await prisma.campaign.create({
    data: {
      name, segmentId, channel, message,
      status: 'scheduled',
      scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(),
    },
    include: { segment: true },
  });

  res.status(201).json({ campaign });
});

// POST /api/campaigns/:id/send  — TRIGGER SEND
router.post('/campaigns/:id/send', async (req, res) => {
  const campaign = await prisma.campaign.findUniqueOrThrow({ where: { id: req.params.id } });

  if (!['scheduled', 'draft'].includes(campaign.status)) {
    return res.status(400).json({ error: `Campaign is already ${campaign.status}` });
  }

  // Fire async — don't await, respond immediately
  fireCampaign(campaign.id).catch(err => {
    console.error('[CampaignSend] Error:', err.message);
  });

  res.json({ message: 'Campaign dispatched', campaignId: campaign.id });
});

router.delete('/campaigns/:id', async (req, res) => {
  console.log('DELETE campaign called');

  const campaignId = req.params.id;

  await prisma.communication.deleteMany({
    where: { campaignId }
  });

  await prisma.campaign.delete({
    where: { id: campaignId }
  });

  res.json({ success: true });
});
/* ─────────────────────────────────────────
   RECEIPT  — called by Channel Service
───────────────────────────────────────── */

// POST /api/receipt
router.post('/receipt', async (req, res) => {
  const { communicationId, event, failureReason } = req.body;

  // event: "sent" | "delivered" | "opened" | "clicked" | "failed"
  if (!communicationId || !event) {
    return res.status(400).json({ error: 'communicationId and event are required' });
  }

  const validEvents = ['sent', 'delivered', 'opened', 'clicked', 'failed'];
  if (!validEvents.includes(event)) {
    return res.status(400).json({ error: `Invalid event: ${event}` });
  }

  const now = new Date();
  const updateData = { status: event };

  // Set the timestamp for the specific event
  switch (event) {
    case 'sent':      updateData.sentAt = now; break;
    case 'delivered': updateData.deliveredAt = now; break;
    case 'opened':    updateData.openedAt = now; break;
    case 'clicked':   updateData.clickedAt = now; break;
    case 'failed':
      updateData.failedAt = now;
      if (failureReason) updateData.failureReason = failureReason;
      break;
  }

  // Status progression: only update if it's a "later" state
  // (prevent "delivered" overwriting "clicked")
  const statusOrder = ['queued', 'sent', 'delivered', 'opened', 'clicked', 'failed'];
  const comm = await prisma.communication.findUnique({ where: { id: communicationId } });

  if (!comm) return res.status(404).json({ error: 'Communication not found' });

  const currentIdx = statusOrder.indexOf(comm.status);
  const newIdx     = statusOrder.indexOf(event);

  // Always allow failed; for others only advance
  if (event !== 'failed' && newIdx <= currentIdx) {
    return res.json({ message: 'No update needed (status already ahead)', status: comm.status });
  }

  await prisma.communication.update({
    where: { id: communicationId },
    data: updateData,
  });

  console.log(`[Receipt] comm=${communicationId} event=${event}`);
  res.json({ success: true, communicationId, event });
});

/* ─────────────────────────────────────────
   ANALYTICS
───────────────────────────────────────── */

// GET /api/analytics/overview
router.get('/analytics/overview', async (req, res) => {
  const [totalCustomers, totalOrders, campaigns, comms] = await Promise.all([
    prisma.customer.count(),
    prisma.order.aggregate({ _sum: { amount: true }, _count: true }),
    prisma.campaign.count({ where: { status: { in: ['running', 'scheduled'] } } }),
    prisma.communication.groupBy({ by: ['status'], _count: { id: true } }),
  ]);

  const statusMap = {};
  comms.forEach(c => { statusMap[c.status] = c._count.id; });

  res.json({
    totalCustomers,
    totalRevenue: totalOrders._sum.amount || 0,
    totalOrders: totalOrders._count,
    activeCampaigns: campaigns,
    communications: statusMap,
  });
});

// GET /api/analytics/campaigns
router.get('/analytics/campaigns', async (req, res) => {
  const campaigns = await prisma.campaign.findMany({
    where: { status: { in: ['running', 'completed'] } },
    include: { segment: true },
    orderBy: { sentAt: 'desc' },
    take: 10,
  });

  const withStats = await Promise.all(campaigns.map(async camp => ({
    ...camp,
    stats: await getCampaignStats(camp.id),
  })));

  res.json({ campaigns: withStats });
});

/* ─────────────────────────────────────────
   HELPERS
───────────────────────────────────────── */

async function getCampaignStats(campaignId) {
  const comms = await prisma.communication.findMany({ where: { campaignId } });
  const total     = comms.length;
  const sent      = comms.filter(c => ['sent','delivered','opened','clicked'].includes(c.status)).length;
  const delivered = comms.filter(c => ['delivered','opened','clicked'].includes(c.status)).length;
  const opened    = comms.filter(c => ['opened','clicked'].includes(c.status)).length;
  const clicked   = comms.filter(c => c.status === 'clicked').length;
  const failed    = comms.filter(c => c.status === 'failed').length;

  return { total, sent, delivered, opened, clicked, failed };
}

export default router;
