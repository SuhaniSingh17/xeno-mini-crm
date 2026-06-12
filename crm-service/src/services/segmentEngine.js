/**
 * Segment Engine
 * Evaluates a set of rules against a customer object and returns true/false.
 * This is the core logic that decides who belongs in a segment.
 *
 * Rules format: [{ field, op, value }]
 * Supported fields: totalSpend, orderCount, lastOrderDate, city, segment, tags
 * Supported ops: gt, gte, lt, lte, eq, neq, days_ago_gt, days_ago_lt, contains
 */

export function matchesRules(customer, rules) {
  if (!rules || rules.length === 0) return true;
  // All rules must match (AND logic)
  return rules.every(rule => evaluateRule(customer, rule));
}

function evaluateRule(customer, { field, op, value }) {
  const customerValue = getField(customer, field);

  switch (op) {
    case 'gt':          return Number(customerValue) > Number(value);
    case 'gte':         return Number(customerValue) >= Number(value);
    case 'lt':          return Number(customerValue) < Number(value);
    case 'lte':         return Number(customerValue) <= Number(value);
    case 'eq':          return String(customerValue).toLowerCase() === String(value).toLowerCase();
    case 'neq':         return String(customerValue).toLowerCase() !== String(value).toLowerCase();
    case 'contains':    return String(customerValue).toLowerCase().includes(String(value).toLowerCase());

    case 'days_ago_gt': {
      if (!customerValue) return false;
      const date = new Date(customerValue);
      const daysAgo = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
      return daysAgo > Number(value);
    }
    case 'days_ago_lt': {
      if (!customerValue) return false;
      const date = new Date(customerValue);
      const daysAgo = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
      return daysAgo < Number(value);
    }
    default:
      return false;
  }
}

function getField(customer, field) {
  switch (field) {
    case 'totalSpend':    return customer.totalSpend;
    case 'orderCount':    return customer.orderCount;
    case 'lastOrderDate': return customer.lastOrderDate;
    case 'city':          return customer.city;
    case 'segment':       return customer.segment;
    case 'tags': {
      try {
        const tags = JSON.parse(customer.tags || '[]');
        return tags.join(',');
      } catch { return ''; }
    }
    default: return customer[field];
  }
}

/**
 * Given a list of rules, return all matching customers from DB
 */
export async function resolveSegmentCustomers(prisma, rules) {
  const allCustomers = await prisma.customer.findMany();
  return allCustomers.filter(c => matchesRules(c, rules));
}

/**
 * Personalise a message template for a specific customer
 * Supports: {name}, {city}, {totalSpend}, {orderCount}
 */
export function personaliseMessage(template, customer) {
  return template
    .replace(/\{name\}/gi, customer.name.split(' ')[0])
    .replace(/\{city\}/gi, customer.city || '')
    .replace(/\{totalSpend\}/gi, `₹${customer.totalSpend.toLocaleString()}`)
    .replace(/\{orderCount\}/gi, customer.orderCount);
}
