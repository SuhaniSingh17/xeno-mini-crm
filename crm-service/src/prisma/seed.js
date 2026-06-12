import { PrismaClient } from '@prisma/client';
import { subDays } from './dateUtils.js';

const prisma = new PrismaClient();

const customers = [
  { name: 'Priya Sharma',    email: 'priya@example.com',   phone: '+91 98400 12345', city: 'Mumbai',    totalSpend: 12400, orderCount: 8,  lastOrderDate: subDays(5),  tags: JSON.stringify(['VIP','Repeat']),  segment: 'High Value' },
  { name: 'Arjun Mehta',     email: 'arjun@example.com',   phone: '+91 99001 23456', city: 'Delhi',     totalSpend: 3200,  orderCount: 2,  lastOrderDate: subDays(72), tags: JSON.stringify(['At Risk']),       segment: 'Lapsed' },
  { name: 'Sneha Reddy',     email: 'sneha@example.com',   phone: '+91 97890 34567', city: 'Hyderabad', totalSpend: 6800,  orderCount: 5,  lastOrderDate: subDays(18), tags: JSON.stringify(['Regular']),       segment: 'Active' },
  { name: 'Vikram Nair',     email: 'vikram@example.com',  phone: '+91 96780 45678', city: 'Bangalore', totalSpend: 1500,  orderCount: 1,  lastOrderDate: subDays(2),  tags: JSON.stringify(['New']),           segment: 'New' },
  { name: 'Meera Iyer',      email: 'meera@example.com',   phone: '+91 95670 56789', city: 'Chennai',   totalSpend: 9200,  orderCount: 6,  lastOrderDate: subDays(30), tags: JSON.stringify(['VIP']),           segment: 'High Value' },
  { name: 'Rahul Gupta',     email: 'rahul@example.com',   phone: '+91 94560 67890', city: 'Pune',      totalSpend: 2100,  orderCount: 3,  lastOrderDate: subDays(90), tags: JSON.stringify(['Lapsed']),        segment: 'Lapsed' },
  { name: 'Ananya Singh',    email: 'ananya@example.com',  phone: '+91 93450 78901', city: 'Kolkata',   totalSpend: 4500,  orderCount: 4,  lastOrderDate: subDays(12), tags: JSON.stringify(['Regular']),       segment: 'Active' },
  { name: 'Karan Malhotra',  email: 'karan@example.com',   phone: '+91 92340 89012', city: 'Ahmedabad', totalSpend: 800,   orderCount: 1,  lastOrderDate: subDays(3),  tags: JSON.stringify(['New']),           segment: 'New' },
  { name: 'Divya Krishnan',  email: 'divya@example.com',   phone: '+91 91230 90123', city: 'Mumbai',    totalSpend: 15600, orderCount: 12, lastOrderDate: subDays(8),  tags: JSON.stringify(['VIP','Repeat']), segment: 'High Value' },
  { name: 'Rohan Desai',     email: 'rohan@example.com',   phone: '+91 90120 01234', city: 'Surat',     totalSpend: 3800,  orderCount: 3,  lastOrderDate: subDays(55), tags: JSON.stringify(['At Risk']),       segment: 'Lapsed' },
];

const segments = [
  { name: 'High Value VIPs',    description: 'Customers with spend > ₹8,000',          rules: JSON.stringify([{ field: 'totalSpend',    op: 'gt',          value: '8000' }]), customerCount: 3, createdBy: 'manual' },
  { name: 'Lapsed (60+ days)',  description: 'No purchase in over 60 days',             rules: JSON.stringify([{ field: 'lastOrderDate', op: 'days_ago_gt', value: '60'   }]), customerCount: 3, createdBy: 'ai'     },
  { name: 'New This Week',      description: 'Joined/purchased in the last 7 days',     rules: JSON.stringify([{ field: 'lastOrderDate', op: 'days_ago_lt', value: '7'    }]), customerCount: 2, createdBy: 'manual' },
  { name: 'Mumbai Loyalists',   description: 'Mumbai customers with 3+ orders',         rules: JSON.stringify([{ field: 'city', op: 'eq', value: 'Mumbai' }, { field: 'orderCount', op: 'gte', value: '3' }]), customerCount: 2, createdBy: 'ai' },
];

async function main() {
  console.log('🌱 Seeding database...');

  // Clean slate
  await prisma.communication.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.segment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();

  // Create customers
  const createdCustomers = [];
  for (const c of customers) {
    const customer = await prisma.customer.create({ data: c });
    createdCustomers.push(customer);
  }
  console.log(`✅ Created ${createdCustomers.length} customers`);

  // Create some orders
  const categories = ['Clothing', 'Accessories', 'Footwear', 'Beauty', 'Home'];
  for (const customer of createdCustomers) {
    for (let i = 0; i < customer.orderCount; i++) {
      await prisma.order.create({
        data: {
          customerId: customer.id,
          amount: Math.floor(customer.totalSpend / customer.orderCount),
          items: JSON.stringify([`Item ${i + 1}`]),
          category: categories[Math.floor(Math.random() * categories.length)],
          status: 'completed',
          orderedAt: subDays(Math.floor(Math.random() * 120)),
        }
      });
    }
  }
  console.log(`✅ Created orders for all customers`);

  // Create segments
  const createdSegments = [];
  for (const s of segments) {
    const seg = await prisma.segment.create({ data: s });
    createdSegments.push(seg);
  }
  console.log(`✅ Created ${createdSegments.length} segments`);

  // Create a sample completed campaign
  const campaign = await prisma.campaign.create({
    data: {
      name: 'Diwali Win-Back',
      segmentId: createdSegments[1].id, // Lapsed
      channel: 'WhatsApp',
      message: 'Hey {name}! 🪔 Diwali is around the corner. Come back with 20% off — use DIWALI20.',
      status: 'completed',
      scheduledAt: subDays(3),
      sentAt: subDays(3),
      completedAt: subDays(3),
    }
  });

  // Create communications for lapsed customers
  const lapsedCustomers = createdCustomers.filter(c => c.segment === 'Lapsed');
  const statuses = ['clicked', 'opened', 'delivered'];
  for (let i = 0; i < lapsedCustomers.length; i++) {
    const cust = lapsedCustomers[i];
    const status = statuses[i] || 'delivered';
    await prisma.communication.create({
      data: {
        campaignId: campaign.id,
        customerId: cust.id,
        channel: 'WhatsApp',
        message: `Hey ${cust.name}! 🪔 Diwali is around the corner. Come back with 20% off — use DIWALI20.`,
        status,
        sentAt: subDays(3),
        deliveredAt: subDays(3),
        openedAt: status === 'opened' || status === 'clicked' ? subDays(3) : null,
        clickedAt: status === 'clicked' ? subDays(3) : null,
      }
    });
  }

  console.log('✅ Sample campaign + communications created');
  console.log('🎉 Seed complete!');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
