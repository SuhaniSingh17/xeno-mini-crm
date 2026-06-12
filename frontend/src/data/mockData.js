import { subDays, subHours, format } from 'date-fns';

const now = new Date();

export const mockCustomers = [
  { id: 'c1', name: 'Priya Sharma', email: 'priya@example.com', phone: '+91 98400 12345', city: 'Mumbai', totalSpend: 12400, orderCount: 8, lastOrderDate: subDays(now, 5), tags: ['VIP', 'Repeat'], segment: 'High Value' },
  { id: 'c2', name: 'Arjun Mehta', email: 'arjun@example.com', phone: '+91 99001 23456', city: 'Delhi', totalSpend: 3200, orderCount: 2, lastOrderDate: subDays(now, 72), tags: ['At Risk'], segment: 'Lapsed' },
  { id: 'c3', name: 'Sneha Reddy', email: 'sneha@example.com', phone: '+91 97890 34567', city: 'Hyderabad', totalSpend: 6800, orderCount: 5, lastOrderDate: subDays(now, 18), tags: ['Regular'], segment: 'Active' },
  { id: 'c4', name: 'Vikram Nair', email: 'vikram@example.com', phone: '+91 96780 45678', city: 'Bangalore', totalSpend: 1500, orderCount: 1, lastOrderDate: subDays(now, 2), tags: ['New'], segment: 'New' },
  { id: 'c5', name: 'Meera Iyer', email: 'meera@example.com', phone: '+91 95670 56789', city: 'Chennai', totalSpend: 9200, orderCount: 6, lastOrderDate: subDays(now, 30), tags: ['VIP'], segment: 'High Value' },
  { id: 'c6', name: 'Rahul Gupta', email: 'rahul@example.com', phone: '+91 94560 67890', city: 'Pune', totalSpend: 2100, orderCount: 3, lastOrderDate: subDays(now, 90), tags: ['Lapsed'], segment: 'Lapsed' },
  { id: 'c7', name: 'Ananya Singh', email: 'ananya@example.com', phone: '+91 93450 78901', city: 'Kolkata', totalSpend: 4500, orderCount: 4, lastOrderDate: subDays(now, 12), tags: ['Regular'], segment: 'Active' },
  { id: 'c8', name: 'Karan Malhotra', email: 'karan@example.com', phone: '+91 92340 89012', city: 'Ahmedabad', totalSpend: 800, orderCount: 1, lastOrderDate: subDays(now, 3), tags: ['New'], segment: 'New' },
  { id: 'c9', name: 'Divya Krishnan', email: 'divya@example.com', phone: '+91 91230 90123', city: 'Mumbai', totalSpend: 15600, orderCount: 12, lastOrderDate: subDays(now, 8), tags: ['VIP', 'Repeat'], segment: 'High Value' },
  { id: 'c10', name: 'Rohan Desai', email: 'rohan@example.com', phone: '+91 90120 01234', city: 'Surat', totalSpend: 3800, orderCount: 3, lastOrderDate: subDays(now, 55), tags: ['At Risk'], segment: 'Lapsed' },
];

export const mockSegments = [
  { id: 's1', name: 'High Value VIPs', description: 'Customers with spend > ₹8,000', customerCount: 3, rules: [{ field: 'totalSpend', op: 'gt', value: 8000 }], createdAt: subDays(now, 10), createdBy: 'manual' },
  { id: 's2', name: 'Lapsed (60+ days)', description: 'No purchase in over 60 days', customerCount: 3, rules: [{ field: 'lastOrderDate', op: 'days_ago_gt', value: 60 }], createdAt: subDays(now, 7), createdBy: 'ai' },
  { id: 's3', name: 'New This Week', description: 'Joined in the last 7 days', customerCount: 2, rules: [{ field: 'lastOrderDate', op: 'days_ago_lt', value: 7 }], createdAt: subDays(now, 3), createdBy: 'manual' },
  { id: 's4', name: 'Mumbai Loyalists', description: 'Mumbai customers, 3+ orders', customerCount: 2, rules: [{ field: 'city', op: 'eq', value: 'Mumbai' }, { field: 'orderCount', op: 'gte', value: 3 }], createdAt: subDays(now, 14), createdBy: 'ai' },
];

export const mockCampaigns = [
  {
    id: 'camp1', name: 'Diwali Win-Back', segment: 'Lapsed (60+ days)', segmentId: 's2',
    channel: 'WhatsApp', status: 'completed', message: 'Hey {name}! 🪔 Diwali is around the corner. Come back with 20% off your next order. Use DIWALI20.',
    scheduledAt: subDays(now, 3), sentAt: subDays(now, 3),
    stats: { total: 3, sent: 3, delivered: 3, opened: 2, clicked: 1, failed: 0, revenue: 2400 }
  },
  {
    id: 'camp2', name: 'VIP Early Access', segment: 'High Value VIPs', segmentId: 's1',
    channel: 'Email', status: 'completed', message: 'Dear {name}, as a valued VIP member, enjoy early access to our Winter collection before anyone else.',
    scheduledAt: subDays(now, 1), sentAt: subDays(now, 1),
    stats: { total: 3, sent: 3, delivered: 3, opened: 3, clicked: 2, failed: 0, revenue: 5800 }
  },
  {
    id: 'camp3', name: 'New Member Welcome', segment: 'New This Week', segmentId: 's3',
    channel: 'SMS', status: 'running',
    message: 'Welcome to StyleHub, {name}! 🎉 Your first order gets free shipping. Shop now at stylehub.in',
    scheduledAt: now, sentAt: subHours(now, 1),
    stats: { total: 2, sent: 2, delivered: 1, opened: 1, clicked: 0, failed: 0, revenue: 0 }
  },
  {
    id: 'camp4', name: 'Mumbai Weekend Sale', segment: 'Mumbai Loyalists', segmentId: 's4',
    channel: 'WhatsApp', status: 'scheduled',
    message: 'Hey {name}! Special weekend deals just for our Mumbai family. Flat 15% off everything this Sat & Sun.',
    scheduledAt: subDays(now, -2), sentAt: null,
    stats: { total: 2, sent: 0, delivered: 0, opened: 0, clicked: 0, failed: 0, revenue: 0 }
  },
];

export const mockCommunications = [
  { id: 'com1', campaignId: 'camp1', customerId: 'c2', customerName: 'Arjun Mehta', channel: 'WhatsApp', status: 'clicked', sentAt: subDays(now, 3), deliveredAt: subDays(now, 3), openedAt: subDays(now, 3) },
  { id: 'com2', campaignId: 'camp1', customerId: 'c6', customerName: 'Rahul Gupta', channel: 'WhatsApp', status: 'opened', sentAt: subDays(now, 3), deliveredAt: subDays(now, 3), openedAt: subDays(now, 3) },
  { id: 'com3', campaignId: 'camp1', customerId: 'c10', customerName: 'Rohan Desai', channel: 'WhatsApp', status: 'delivered', sentAt: subDays(now, 3), deliveredAt: subDays(now, 3) },
  { id: 'com4', campaignId: 'camp2', customerId: 'c1', customerName: 'Priya Sharma', channel: 'Email', status: 'clicked', sentAt: subDays(now, 1), deliveredAt: subDays(now, 1), openedAt: subDays(now, 1) },
  { id: 'com5', campaignId: 'camp2', customerId: 'c5', customerName: 'Meera Iyer', channel: 'Email', status: 'clicked', sentAt: subDays(now, 1), deliveredAt: subDays(now, 1), openedAt: subDays(now, 1) },
  { id: 'com6', campaignId: 'camp2', customerId: 'c9', customerName: 'Divya Krishnan', channel: 'Email', status: 'opened', sentAt: subDays(now, 1), deliveredAt: subDays(now, 1), openedAt: subDays(now, 1) },
];

export const mockAnalytics = {
  totalCustomers: 10,
  totalRevenue: 59600,
  activeCampaigns: 1,
  avgOrderValue: 5960,
  revenueByDay: [
    { date: 'Jun 3', revenue: 1200 },
    { date: 'Jun 4', revenue: 3400 },
    { date: 'Jun 5', revenue: 2100 },
    { date: 'Jun 6', revenue: 5800 },
    { date: 'Jun 7', revenue: 4200 },
    { date: 'Jun 8', revenue: 8200 },
    { date: 'Jun 9', revenue: 3100 },
  ],
  campaignPerformance: [
    { name: 'Diwali Win-Back', sent: 3, delivered: 3, opened: 2, clicked: 1 },
    { name: 'VIP Early Access', sent: 3, delivered: 3, opened: 3, clicked: 2 },
    { name: 'New Member Welcome', sent: 2, delivered: 1, opened: 1, clicked: 0 },
  ],
  channelBreakdown: [
    { channel: 'WhatsApp', count: 5 },
    { channel: 'Email', count: 3 },
    { channel: 'SMS', count: 2 },
  ]
};

export const aiChatHistory = [
  { role: 'assistant', content: "Hi! I'm your Campaign Copilot 🚀 Tell me who you want to reach and what you want to say — I'll build the segment, write the message, and set up the campaign for you." }
];
