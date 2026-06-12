import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Megaphone, TrendingUp, ShoppingBag, ArrowRight, CheckCircle2, Send } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useApi, usePoll } from '../lib/useApi.js';
import { api, DEMO_MODE } from '../lib/api.js';
import { mockAnalytics, mockCampaigns, mockCommunications } from '../data/mockData.js';

const channelIcon = { WhatsApp: '💬', Email: '📧', SMS: '📱', RCS: '🔵' };
const statusColor = {
  completed: 'bg-emerald-100 text-emerald-700',
  running: 'bg-brand-100 text-brand-700',
  scheduled: 'bg-amber-100 text-amber-700',
  draft: 'bg-ink-100 text-ink-500',
};

function StatCard({ label, value, icon: Icon, color, bg }) {
  return (
    <div className="stat-card">
      <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center mb-2`}>
        <Icon size={18} className={color} />
      </div>
      <p className="text-2xl font-semibold text-ink-900">{value}</p>
      <p className="text-xs text-ink-500">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const hour = new Date().getHours();

    let greeting = 'Good evening 🌙';

    if (hour < 12) {
      greeting = 'Good morning ☀️';
    } else if (hour < 17) {
      greeting = 'Good afternoon 🌤️';
    }

  // Live data or mock fallback
  const { data: overview } = useApi(() => DEMO_MODE ? Promise.resolve(null) : api.analytics.overview());
  const { data: campaignData } = usePoll(() => DEMO_MODE ? Promise.resolve(null) : api.campaigns.list(), 5000);

  const totalCustomers = overview?.totalCustomers ?? mockAnalytics.totalCustomers;
  const totalRevenue   = overview?.totalRevenue   ?? mockAnalytics.totalRevenue;
  const activeCampaigns = overview?.activeCampaigns ?? mockAnalytics.activeCampaigns;
  const campaigns = campaignData?.campaigns ?? mockCampaigns;

  const stats = [
    { label: 'Total customers',  value: totalCustomers.toLocaleString(), icon: Users,       color: 'text-brand-600',   bg: 'bg-brand-50'   },
    { label: 'Active campaigns', value: activeCampaigns,                  icon: Megaphone,   color: 'text-violet-600',  bg: 'bg-violet-50'  },
    { label: 'Total revenue',    value: `₹${(totalRevenue/1000).toFixed(1)}K`, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Avg. order value', value: `₹${Math.round(totalRevenue / Math.max(totalCustomers,1)).toLocaleString()}`, icon: ShoppingBag, color: 'text-amber-600', bg: 'bg-amber-50' },
  ];

  const commStatus = {
    sent: { icon: Send, color: 'text-ink-400' },
    delivered: { icon: CheckCircle2, color: 'text-brand-500' },
    opened: { icon: CheckCircle2, color: 'text-emerald-500' },
    clicked: { icon: CheckCircle2, color: 'text-violet-500' },
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-ink-900">{greeting}</h1>
        <p className="text-ink-500 mt-1 text-sm">Here's what's happening with StyleHub today.
          {DEMO_MODE && <span className="ml-2 text-amber-500 text-xs">⚡ Demo mode — set VITE_API_URL to connect backend</span>}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        {stats.map(s => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-ink-800">Revenue (last 7 days)</h2>
            <span className="text-xs text-ink-400">₹ INR</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={mockAnalytics.revenueByDay}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2a5de0" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#2a5de0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#b0aa9f' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#b0aa9f' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v/1000}K`} />
              <Tooltip contentStyle={{ background: '#fff', border: '1px solid #efede9', borderRadius: 8, fontSize: 12 }} formatter={v => [`₹${v.toLocaleString()}`, 'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke="#2a5de0" strokeWidth={2} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-ink-800">Campaigns</h2>
            <button onClick={() => navigate('/campaigns')} className="text-xs text-brand-600 hover:text-brand-700 flex items-center gap-1">
              View all <ArrowRight size={12} />
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {campaigns.slice(0, 5).map(c => (
              <div key={c.id} className="flex items-start gap-2.5">
                <span className="text-base mt-0.5">{channelIcon[c.channel]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-ink-800 truncate">{c.name}</p>
                  <p className="text-[11px] text-ink-400 mt-0.5">{c.segment?.name || c.segment}</p>
                </div>
                <span className={`badge text-[10px] ${statusColor[c.status]}`}>{c.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card mt-6 p-5">
        <h2 className="text-sm font-semibold text-ink-800 mb-4">Recent communications</h2>
        <div className="flex flex-col divide-y divide-ink-50">
          {mockCommunications.map(comm => {
            const { icon: StatusIcon, color } = commStatus[comm.status] || commStatus.sent;
            return (
              <div key={comm.id} className="flex items-center gap-4 py-2.5">
                <StatusIcon size={15} className={color} />
                <span className="text-sm text-ink-700 flex-1">{comm.customerName}</span>
                <span className="text-xs text-ink-400">{channelIcon[comm.channel]} {comm.channel}</span>
                <span className={`badge text-[10px] ${
                  comm.status === 'clicked' ? 'bg-violet-100 text-violet-700' :
                  comm.status === 'opened'  ? 'bg-emerald-100 text-emerald-700' :
                  'bg-brand-100 text-brand-700'}`}>{comm.status}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
