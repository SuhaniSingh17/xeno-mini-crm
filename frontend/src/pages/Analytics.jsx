import { usePoll } from '../lib/useApi.js';
import { api, DEMO_MODE } from '../lib/api.js';
import { mockAnalytics, mockCampaigns } from '../data/mockData.js';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, MousePointerClick, Mail, CheckCircle2, RefreshCw } from 'lucide-react';

const COLORS = ['#2a5de0', '#7c3aed', '#059669', '#d97706'];

export default function Analytics() {
  const { data: overview, loading } = usePoll(
    () => DEMO_MODE ? Promise.resolve(null) : api.analytics.overview(), 5000
  );
  const { data: campData } = usePoll(
    () => DEMO_MODE ? Promise.resolve(null) : api.analytics.campaigns(), 5000
  );

  const campaigns = campData?.campaigns ?? mockCampaigns;
  const totalSent      = campaigns.reduce((a, c) => a + (c.stats?.sent ?? 0), 0);
  const totalDelivered = campaigns.reduce((a, c) => a + (c.stats?.delivered ?? 0), 0);
  const totalOpened    = campaigns.reduce((a, c) => a + (c.stats?.opened ?? 0), 0);
  const totalClicked   = campaigns.reduce((a, c) => a + (c.stats?.clicked ?? 0), 0);

  const kpis = [
    { label: 'Messages sent',  value: overview?.communications ? Object.values(overview.communications).reduce((a,b)=>a+b,0) : totalSent, icon: Mail,              color: 'text-brand-600',   bg: 'bg-brand-50'   },
    { label: 'Delivery rate',  value: `${totalSent>0 ? Math.round((totalDelivered/totalSent)*100) : 0}%`,   icon: CheckCircle2,      color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Open rate',      value: `${totalDelivered>0 ? Math.round((totalOpened/totalDelivered)*100) : 0}%`, icon: TrendingUp,   color: 'text-violet-600',  bg: 'bg-violet-50'  },
    { label: 'Click rate',     value: `${totalOpened>0 ? Math.round((totalClicked/totalOpened)*100) : 0}%`,  icon: MousePointerClick, color: 'text-amber-600',   bg: 'bg-amber-50'   },
  ];

  const perfData = campaigns
    .filter(c => c.stats?.sent > 0)
    .map(c => ({ name: c.name.length > 18 ? c.name.slice(0,18)+'…' : c.name, sent: c.stats.sent, delivered: c.stats.delivered, opened: c.stats.opened, clicked: c.stats.clicked }));

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">Analytics</h1>
          <p className="text-ink-500 mt-1 text-sm">Track how your campaigns are performing
            {!DEMO_MODE && <span className="ml-2 text-emerald-600 text-xs">● Live</span>}
          </p>
        </div>
        {loading && <RefreshCw size={14} className="animate-spin text-ink-400" />}
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        {kpis.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="stat-card">
            <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center mb-2`}><Icon size={18} className={color} /></div>
            <p className="text-2xl font-semibold text-ink-900">{value}</p>
            <p className="text-xs text-ink-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        <div className="col-span-2 card p-5">
          <h2 className="text-sm font-semibold text-ink-800 mb-4">Revenue trend (7 days)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={mockAnalytics.revenueByDay}>
              <defs>
                <linearGradient id="rev2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2a5de0" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#2a5de0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#b0aa9f' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#b0aa9f' }} axisLine={false} tickLine={false} tickFormatter={v=>`₹${v/1000}K`} />
              <Tooltip contentStyle={{ background:'#fff', border:'1px solid #efede9', borderRadius:8, fontSize:12 }} formatter={v=>[`₹${v.toLocaleString()}`,'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke="#2a5de0" strokeWidth={2} fill="url(#rev2)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-ink-800 mb-4">Channel breakdown</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={mockAnalytics.channelBreakdown} dataKey="count" nameKey="channel" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {mockAnalytics.channelBreakdown.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background:'#fff', border:'1px solid #efede9', borderRadius:8, fontSize:12 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-sm font-semibold text-ink-800 mb-4">Campaign performance</h2>
        {perfData.length === 0 ? (
          <p className="text-sm text-ink-400 text-center py-8">No campaign data yet. Fire a campaign to see stats here.</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={perfData} barSize={18} barGap={4}>
              <XAxis dataKey="name" tick={{ fontSize:11, fill:'#b0aa9f' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:11, fill:'#b0aa9f' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background:'#fff', border:'1px solid #efede9', borderRadius:8, fontSize:12 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
              <Bar dataKey="sent"      name="Sent"      fill="#dce6fd" radius={[4,4,0,0]} />
              <Bar dataKey="delivered" name="Delivered" fill="#6b9ef8" radius={[4,4,0,0]} />
              <Bar dataKey="opened"    name="Opened"    fill="#2a5de0" radius={[4,4,0,0]} />
              <Bar dataKey="clicked"   name="Clicked"   fill="#7c3aed" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
