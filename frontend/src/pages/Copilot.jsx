import { useState, useRef, useEffect } from 'react';
import { Send, Bot, Sparkles, Loader2, CheckCircle2, Users, Megaphone } from 'lucide-react';
import { mockSegments, mockCampaigns } from '../data/mockData';
import { api, DEMO_MODE } from '../lib/api.js';
import toast from "react-hot-toast";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';

const systemPrompt = `You are "Campaign Copilot", an AI marketing assistant built into Xeno CRM — a platform that helps consumer brands reach their shoppers.

You help marketers build customer segments and campaigns by understanding their intent in plain English.

When a user describes who they want to reach and what they want to say, you must respond with a JSON block (wrapped in \`\`\`json ... \`\`\`) that contains:
{
  "message": "Your conversational reply explaining what you did",
  "segment": {
    "name": "Segment name",
    "description": "Short description",
    "rules": [{ "field": "totalSpend|orderCount|lastOrderDate|city", "op": "gt|gte|lt|lte|eq|days_ago_gt|days_ago_lt", "value": "..." }],
    "estimatedCount": number
  },
  "campaign": {
    "name": "Campaign name",
    "channel": "WhatsApp|Email|SMS",
    "message": "Personalised message text using {name} for personalisation"
  }
}

Rules for fields:
- totalSpend: numeric spend in INR
- orderCount: number of orders placed
- lastOrderDate: use days_ago_gt (inactive more than X days) or days_ago_lt (active within X days)
- city: exact city name

Always sound helpful, concise, and like a smart marketing partner. Keep estimatedCount realistic (1-8 for a 10-customer database).

If the user is just chatting or asking questions (not requesting a campaign), respond with just a plain text message — no JSON block needed.`;

const suggestions = [
  "Re-engage customers who haven't bought in 60+ days with a 20% discount",
  "Send a VIP early access message to customers who spent over ₹8000",
  "Welcome new customers who joined this week",
  "Target Mumbai customers with 3+ orders for a weekend flash sale",
];

function parseAIResponse(text) {
  const jsonMatch = text.match(/```json\s*([\s\S]*?)```/);
  if (!jsonMatch) return { message: text, segment: null, campaign: null };
  try {
    const parsed = JSON.parse(jsonMatch[1]);
    return parsed;
  } catch {
    return { message: text, segment: null, campaign: null };
  }
}

toast.success("Campaign created successfully!");
toast.error("Failed to create campaign");
export default function Copilot() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: null,
      parsed: {
        message: "Hi! I'm your Campaign Copilot 🚀\n\nTell me who you want to reach and what you want to say — I'll build the segment, write the message, and set up the campaign for you.\n\nTry one of the suggestions below, or describe your own idea.",
        segment: null,
        campaign: null,
      }
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [createdCampaigns, setCreatedCampaigns] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (text) => {
    const userText = text || input.trim();
    if (!userText || loading) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userText }]);
    setLoading(true);

    // Build history for API
    const history = messages
      .filter(m => m.role !== 'assistant' || m.content)
      .map(m => ({ role: m.role, content: m.content || m.parsed?.message || '' }));
    history.push({ role: 'user', content: userText });

    try {
      let assistantText = '';

      if (!GROQ_API_KEY) {
  await new Promise(r => setTimeout(r, 1500));
  assistantText = generateMockResponse(userText);
} else {
  const prompt = `
${systemPrompt}

Conversation History:
${history.map(m => `${m.role}: ${m.content}`).join('\n')}

Respond to the latest user request.
`;

  const res = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    }
  );

  const data = await res.json();

  console.log('Groq Response:', data);

  assistantText =
    data?.choices?.[0]?.message?.content ||
    'Sorry, something went wrong.';
}

      const parsed = parseAIResponse(assistantText);
      setMessages(prev => [...prev, { role: 'assistant', content: assistantText, parsed }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: 'assistant', content: null,
        parsed: { message: 'Sorry, I ran into an error. Please check your API key or try again.', segment: null, campaign: null }
      }]);
    } finally {
      setLoading(false);
    }
  };

const handleApprove = async (parsed) => {
  try {
    const segmentRes = await api.segments.create({
      name: parsed.segment.name,
      description: parsed.segment.description,
      rules: parsed.segment.rules,
      createdBy: 'ai'
    });

    console.log("Segment Response:", segmentRes);
    console.log("Campaign Payload:", {
  name: parsed.campaign.name,
  segmentId: segmentRes.id,
  channel: parsed.campaign.channel,
  message: parsed.campaign.message
});

    await api.campaigns.create({
      name: parsed.campaign.name,
      segmentId: segmentRes.segment.id,
      channel: parsed.campaign.channel,
      message: parsed.campaign.message
    });

    setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        parsed: {
          message: '✅ Campaign created successfully!',
          segment: null,
          campaign: null
        }
      }
    ]);
  } catch (err) {
    console.error(err);
  }
};

  return (
    <div className="flex flex-col h-screen max-h-screen bg-ink-50">
      {/* Header */}
      <div className="px-8 py-4 bg-white border-b border-ink-100 flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-violet-600 rounded-lg flex items-center justify-center">
          <Sparkles size={15} className="text-white" />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-ink-900">Campaign Copilot</h1>
          <p className="text-xs text-ink-400">AI-powered campaign builder</p>
        </div>
        {createdCampaigns.length > 0 && (
          <div className="ml-auto flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full">
            <CheckCircle2 size={12} /> {createdCampaigns.length} campaign{createdCampaigns.length > 1 ? 's' : ''} created
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-8 py-6 flex flex-col gap-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 bg-gradient-to-br from-brand-500 to-violet-600 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={14} className="text-white" />
              </div>
            )}
            <div className={`max-w-lg ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-2`}>
              {/* Message bubble */}
              <div className={`px-4 py-3 rounded-xl text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-brand-600 text-white rounded-tr-sm'
                  : 'bg-white border border-ink-100 text-ink-800 rounded-tl-sm shadow-sm'
              }`}>
                {msg.role === 'assistant' ? (msg.parsed?.message || msg.content) : msg.content}
              </div>

              {/* Segment card */}
              {msg.parsed?.segment && (
                <div className="bg-white border border-brand-200 rounded-xl p-4 w-full shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Users size={14} className="text-brand-600" />
                    <span className="text-xs font-semibold text-brand-700">Segment created</span>
                  </div>
                  <p className="text-sm font-medium text-ink-800">{msg.parsed.segment.name}</p>
                  <p className="text-xs text-ink-500 mt-0.5">{msg.parsed.segment.description}</p>
                  <div className="mt-2 bg-ink-50 rounded-lg px-2.5 py-1.5">
                    {msg.parsed.segment.rules?.map((r, ri) => (
                      <p key={ri} className="text-xs text-ink-600 font-mono">{r.field} {r.op} {r.value}</p>
                    ))}
                  </div>
                  <p className="text-xs text-brand-600 font-medium mt-2">~{msg.parsed.segment.estimatedCount} customers match</p>
                </div>
              )}

              {/* Campaign card */}
              {msg.parsed?.campaign && (
                <div className="bg-white border border-violet-200 rounded-xl p-4 w-full shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Megaphone size={14} className="text-violet-600" />
                    <span className="text-xs font-semibold text-violet-700">Campaign ready</span>
                    <span className="text-xs bg-violet-100 text-violet-600 px-2 py-0.5 rounded-full ml-auto">{msg.parsed.campaign.channel}</span>
                  </div>
                  <p className="text-sm font-medium text-ink-800">{msg.parsed.campaign.name}</p>
                  <div className="mt-2 bg-ink-50 rounded-lg px-3 py-2.5 text-xs text-ink-600 leading-relaxed italic">
                    "{msg.parsed.campaign.message}"
                  </div>
                  <button
                    onClick={() => handleApprove(msg.parsed)}
                    className="mt-3 w-full btn-primary flex items-center justify-center gap-2 text-xs py-2"
                  >
                    <CheckCircle2 size={13} /> Approve & create campaign
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Loading */}
        {loading && (
          <div className="flex gap-3">
            <div className="w-7 h-7 bg-gradient-to-br from-brand-500 to-violet-600 rounded-lg flex items-center justify-center shrink-0">
              <Bot size={14} className="text-white" />
            </div>
            <div className="bg-white border border-ink-100 rounded-xl rounded-tl-sm px-4 py-3 flex items-center gap-2 shadow-sm">
              <Loader2 size={14} className="animate-spin text-brand-500" />
              <span className="text-sm text-ink-400">Building your campaign...</span>
            </div>
          </div>
        )}

        {/* Suggestions (only first load) */}
        {messages.length === 1 && !loading && (
          <div className="flex flex-col gap-2 mt-2">
            <p className="text-xs text-ink-400 text-center">Quick starts</p>
            <div className="grid grid-cols-2 gap-2">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => send(s)}
                  className="bg-white border border-ink-200 rounded-xl px-4 py-3 text-xs text-ink-600 hover:bg-ink-50 hover:border-brand-300 hover:text-brand-700 transition-all text-left leading-relaxed">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-8 py-4 bg-white border-t border-ink-100 shrink-0">
        <div className="flex gap-3 items-end">
          <textarea
            className="input flex-1 resize-none py-3 min-h-[48px] max-h-32"
            rows={1}
            placeholder="Describe who you want to reach and what to say..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          />
          <button onClick={() => send()} disabled={!input.trim() || loading}
            className="btn-primary h-12 w-12 flex items-center justify-center shrink-0 p-0">
            <Send size={16} />
          </button>
        </div>
        <p className="text-[11px] text-ink-400 mt-2">
          {GROQ_API_KEY  ? 'Powered by Groq AI'  : '⚡ Demo mode — add VITE_GROQ_API_KEY to .env for live AI'}
        </p>
      </div>
    </div>
  );
}

// Smart mock responses for demo mode
function generateMockResponse(input) {
  const lower = input.toLowerCase();

  if (lower.includes('laps') || lower.includes('60') || lower.includes('win-back') || lower.includes('haven\'t bought')) {
    return `\`\`\`json
{
  "message": "Got it! I've identified your lapsed customers and written a win-back message. Here's what I've built:",
  "segment": {
    "name": "Lapsed Shoppers (60+ days)",
    "description": "Customers who haven't placed an order in over 60 days",
    "rules": [{ "field": "lastOrderDate", "op": "days_ago_gt", "value": "60" }],
    "estimatedCount": 3
  },
  "campaign": {
    "name": "Win-Back with Discount",
    "channel": "WhatsApp",
    "message": "Hey {name}! We miss you 💙 It's been a while since your last order. Here's 20% off just for you — use code COMEBACK20. Shop now at stylehub.in"
  }
}
\`\`\``;
  }

  if (lower.includes('vip') || lower.includes('high value') || lower.includes('8000') || lower.includes('spent')) {
    return `\`\`\`json
{
  "message": "Perfect — your VIPs deserve special treatment. I've built an exclusive early access campaign for them:",
  "segment": {
    "name": "High Value VIPs",
    "description": "Customers who have spent over ₹8,000 in total",
    "rules": [{ "field": "totalSpend", "op": "gt", "value": "8000" }],
    "estimatedCount": 3
  },
  "campaign": {
    "name": "VIP Early Access Drop",
    "channel": "Email",
    "message": "Dear {name}, as one of our most valued members, you get first access to our new collection — 24 hours before everyone else. Shop the drop: stylehub.in/vip"
  }
}
\`\`\``;
  }

  if (lower.includes('new') || lower.includes('welcome') || lower.includes('week')) {
    return `\`\`\`json
{
  "message": "Great idea — a warm welcome goes a long way. Here's a campaign for your newest shoppers:",
  "segment": {
    "name": "New This Week",
    "description": "Customers who made their first purchase in the last 7 days",
    "rules": [{ "field": "lastOrderDate", "op": "days_ago_lt", "value": "7" }],
    "estimatedCount": 2
  },
  "campaign": {
    "name": "Welcome to StyleHub",
    "channel": "WhatsApp",
    "message": "Welcome to the StyleHub family, {name}! 🎉 We're so glad you're here. Enjoy free shipping on your next order with code WELCOME. Questions? We're always here."
  }
}
\`\`\``;
  }

  if (lower.includes('mumbai') || lower.includes('weekend') || lower.includes('flash')) {
    return `\`\`\`json
{
  "message": "Mumbai loyalists are a great audience for a weekend sale! Here's the campaign:",
  "segment": {
    "name": "Mumbai Loyalists",
    "description": "Mumbai customers with 3 or more orders",
    "rules": [{ "field": "city", "op": "eq", "value": "Mumbai" }, { "field": "orderCount", "op": "gte", "value": "3" }],
    "estimatedCount": 2
  },
  "campaign": {
    "name": "Mumbai Weekend Flash Sale",
    "channel": "WhatsApp",
    "message": "Hey {name}! Exclusive weekend deal for our Mumbai family 🧡 Flat 15% off everything — this Saturday & Sunday only. Use code MUMBAI15 at checkout."
  }
}
\`\`\``;
  }

  return `\`\`\`json
{
  "message": "I've built a campaign based on your request. Take a look at the segment and message below — approve it when you're ready to go!",
  "segment": {
    "name": "Targeted Shoppers",
    "description": "Customers matching your criteria",
    "rules": [{ "field": "orderCount", "op": "gte", "value": "1" }],
    "estimatedCount": 5
  },
  "campaign": {
    "name": "Personalised Outreach",
    "channel": "WhatsApp",
    "message": "Hi {name}! We have something special for you today. Check out our latest offers at stylehub.in — just for you 🎁"
  }
}
\`\`\``;
}
