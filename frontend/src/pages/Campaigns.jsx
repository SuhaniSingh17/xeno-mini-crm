import { useState } from 'react';
import { Plus, Send, Clock, CheckCircle2, Loader2, ChevronRight, RefreshCw, AlertCircle } from 'lucide-react';
import { usePoll } from '../lib/useApi.js';
import { api, DEMO_MODE } from '../lib/api.js';
import { mockCampaigns, mockSegments } from '../data/mockData.js';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const statusConfig = {
  completed: { color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
  running:   { color: 'bg-brand-100 text-brand-700',   icon: Loader2 },
  scheduled: { color: 'bg-amber-100 text-amber-700',   icon: Clock },
  draft:     { color: 'bg-ink-100 text-ink-500',       icon: Clock },
};
const channelIcon = { WhatsApp: '💬', Email: '📧', SMS: '📱', RCS: '🔵' };

export default function Campaigns() {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: '', segmentId: '', channel: 'WhatsApp', message: '' });
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(null);

  // Poll every 3s so stats update live as channel service fires callbacks
  const { data, loading, error, refetch } = usePoll(
    () => DEMO_MODE ? Promise.resolve({ campaigns: mockCampaigns }) : api.campaigns.list(),
    3000
  );

  const { data: segData } = usePoll(
    () => DEMO_MODE ? Promise.resolve({ segments: mockSegments }) : api.segments.list(),
    10000
  );

  const campaigns = data?.campaigns ?? [];
  const segments  = segData?.segments ?? mockSegments;

  const handleCreate = async () => {
    if (!form.name || !form.segmentId || !form.message) return;
    setSaving(true);
    try {
      if (!DEMO_MODE) {
        await api.campaigns.create({ name: form.name, segmentId: form.segmentId, channel: form.channel, message: form.message });
        await refetch();
      }
      setShowModal(false);
      setForm({ name: '', segmentId: '', channel: 'WhatsApp', message: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async (id) => {
    setSending(id);
    try {
      if (!DEMO_MODE) {
        await api.campaigns.send(id);
      }
      // refetch will pick up status changes via polling
    } finally {
      setTimeout(() => setSending(null), 2000);
    }
  };
const handleDelete = async (id) => {
  try {
    if (!DEMO_MODE) {
      await api.campaigns.delete(id);
      await refetch();
    }
  } catch (err) {
    console.error(err);
    alert(err.message);
  }
};
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">Campaigns</h1>
          <p className="text-ink-500 mt-1 text-sm">Send personalised messages to your audiences
            {!DEMO_MODE && <span className="ml-2 text-emerald-600 text-xs">● Live — refreshing every 3s</span>}
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus size={14} /> New Campaign</button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center gap-2 mb-4 text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

      <div className="flex flex-col gap-3">
        {campaigns.map(camp => {
          const stats = camp.stats || {};
          const { color, icon: StatusIcon } = statusConfig[camp.status] || statusConfig.draft;
          const deliveryRate = stats.sent > 0 ? Math.round((stats.delivered / stats.sent) * 100) : 0;
          const openRate     = stats.delivered > 0 ? Math.round((stats.opened / stats.delivered) * 100) : 0;
          const clickRate    = stats.opened > 0 ? Math.round((stats.clicked / stats.opened) * 100) : 0;
          const segName      = camp.segment?.name || camp.segment || '—';
          const handleDelete = async (id) => {
            try {
              if (!DEMO_MODE) {
                await api.campaigns.delete(id);
                await refetch();
              }
            } catch (err) {
              console.error(err);
            }
          };
          return (
            <div key={camp.id} className="card p-5 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelected(selected === camp.id ? null : camp.id)}>
              <div className="flex items-center gap-4">
                <span className="text-xl">{channelIcon[camp.channel]}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <h3 className="text-sm font-semibold text-ink-800">{camp.name}</h3>
                    <span className={`badge text-[10px] ${color}`}>{camp.status}</span>
                  </div>
                  <p className="text-xs text-ink-400">{segName} · {camp.channel}</p>
                </div>
                <div className="flex items-center gap-8 text-center">
                  {[['Sent', stats.sent ?? 0], ['Delivered', `${deliveryRate}%`], ['Opened', `${openRate}%`], ['Clicked', `${clickRate}%`]].map(([label, val]) => (
                    <div key={label}><p className="text-sm font-semibold text-ink-800">{val}</p><p className="text-[11px] text-ink-400">{label}</p></div>
                  ))}
                </div>
              <div className="flex gap-2 shrink-0">

            {camp.status === 'scheduled' && (
              <button
                className="btn-primary flex items-center gap-1.5"
                onClick={e => {
                  e.stopPropagation();
                  handleSend(camp.id);
                }}
              >
                {sending === camp.id
                  ? <Loader2 size={13} className="animate-spin" />
                  : <Send size={13} />}
                {sending === camp.id ? 'Sending...' : 'Send now'}
              </button>
            )}

            <button
              className="btn-secondary text-red-600"
              onClick={e => {
                e.stopPropagation();
                handleDelete(camp.id);
              }}
            >
              Delete
            </button>

          </div>
                {camp.status === 'running' && (
                  <div className="flex items-center gap-1.5 text-brand-600 text-sm shrink-0">
                    <Loader2 size={14} className="animate-spin" /> Sending...
                  </div>
                )}
                <ChevronRight size={16} className={`text-ink-300 transition-transform ${selected === camp.id ? 'rotate-90' : ''}`} />
              </div>

              {selected === camp.id && (
                <div className="mt-4 pt-4 border-t border-ink-100">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="label">Message preview</p>
                      <div className="bg-ink-50 rounded-lg p-3 text-xs text-ink-600 leading-relaxed">{camp.message}</div>
                    </div>
                    <div>
                      <p className="label">Stats breakdown</p>
                      <div className="flex flex-col gap-2">
                        {[
                          { label: 'Total',     value: stats.total ?? 0,     color: 'bg-ink-200'     },
                          { label: 'Delivered', value: stats.delivered ?? 0, color: 'bg-brand-400'   },
                          { label: 'Opened',    value: stats.opened ?? 0,    color: 'bg-emerald-400' },
                          { label: 'Clicked',   value: stats.clicked ?? 0,   color: 'bg-violet-400'  },
                        ].map(({ label, value, color }) => (
                          <div key={label} className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${color}`} />
                            <span className="text-xs text-ink-500 w-16">{label}</span>
                            <div className="flex-1 bg-ink-100 rounded-full h-1.5">
                              <div className={`${color} h-1.5 rounded-full transition-all`}
                                style={{ width: `${(stats.total ?? 0) > 0 ? (value / stats.total) * 100 : 0}%` }} />
                            </div>
                            <span className="text-xs font-medium text-ink-700 w-4 text-right">{value}</span>
                          </div>
                        ))}
                        {stats.revenue > 0 && <p className="text-xs text-emerald-600 font-medium mt-1">₹{stats.revenue.toLocaleString()} revenue attributed</p>}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg p-6">
            <h2 className="text-base font-semibold text-ink-900 mb-5">Create campaign</h2>
            <div className="flex flex-col gap-4">
              <div><label className="label">Campaign name</label><input className="input" placeholder="e.g. Diwali Win-Back" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Audience segment</label>
                  <select className="input" value={form.segmentId} onChange={e => setForm({...form, segmentId: e.target.value})}>
                    <option value="">Select segment</option>
                    {segments.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div><label className="label">Channel</label>
                  <select className="input" value={form.channel} onChange={e => setForm({...form, channel: e.target.value})}>
                    {['WhatsApp','Email','SMS','RCS'].map(ch => <option key={ch} value={ch}>{channelIcon[ch]} {ch}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Message</label>
                <textarea className="input resize-none" rows={4} placeholder="Write your message. Use {name} for personalisation." value={form.message} onChange={e => setForm({...form, message: e.target.value})} />
                <p className="text-[11px] text-ink-400 mt-1">Tip: Use {'{name}'}, {'{city}'} for personalisation.</p>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button className="btn-secondary flex-1" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={handleCreate} disabled={saving}>
                {saving && <RefreshCw size={13} className="animate-spin" />} Create & schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
