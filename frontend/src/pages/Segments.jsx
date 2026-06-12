import { useState } from 'react';
import { Plus, Bot, Users, Trash2, ChevronRight, Zap, RefreshCw, AlertCircle } from 'lucide-react';
import { useApi } from '../lib/useApi.js';
import { api, DEMO_MODE } from '../lib/api.js';
import { mockSegments } from '../data/mockData.js';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const ruleLabels = { gt:'>', gte:'≥', lt:'<', lte:'≤', eq:'=', days_ago_gt:'inactive more than', days_ago_lt:'active within' };
const fieldLabels = { totalSpend:'Total Spend (₹)', orderCount:'Order Count', lastOrderDate:'Last Order', city:'City' };

export default function Segments() {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', field: 'totalSpend', op: 'gt', value: '' });
  const [saving, setSaving] = useState(false);

  const { data, loading, error, refetch } = useApi(
    () => DEMO_MODE ? Promise.resolve({ segments: mockSegments }) : api.segments.list()
  );
  const segments = data?.segments ?? [];

  const handleCreate = async () => {
    if (!form.name || !form.value) return;
    setSaving(true);
    try {
      const rules = [{ field: form.field, op: form.op, value: form.value }];
      if (DEMO_MODE) {
        // Demo: just refetch (no-op, mock data is static)
        await new Promise(r => setTimeout(r, 500));
      } else {
        await api.segments.create({ name: form.name, description: form.description, rules, createdBy: 'manual' });
        await refetch();
      }
      setShowModal(false);
      setForm({ name: '', description: '', field: 'totalSpend', op: 'gt', value: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (DEMO_MODE) return;
    await api.segments.delete(id);
    refetch();
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">Segments</h1>
          <p className="text-ink-500 mt-1 text-sm">Carve out audiences from your shopper base</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/copilot')} className="btn-secondary flex items-center gap-2"><Bot size={14} /> Build with AI</button>
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus size={14} /> New Segment</button>
        </div>
      </div>

      <div className="bg-gradient-to-r from-brand-600 to-violet-600 rounded-xl p-5 mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Zap size={18} className="text-white" /></div>
          <div>
            <p className="text-white font-semibold text-sm">Let AI build your segment</p>
            <p className="text-white/70 text-xs mt-0.5">Describe who you want to reach — Campaign Copilot does the rest.</p>
          </div>
        </div>
        <button onClick={() => navigate('/copilot')} className="bg-white text-brand-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-50 transition-colors flex items-center gap-1.5 shrink-0">
          Try Copilot <ChevronRight size={14} />
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center gap-2 mb-4 text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-ink-400 gap-2 text-sm"><RefreshCw size={14} className="animate-spin" /> Loading...</div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {segments.map(seg => {
            const rules = typeof seg.rules === 'string' ? JSON.parse(seg.rules) : seg.rules;
            return (
              <div key={seg.id} className="card p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-semibold text-ink-800">{seg.name}</h3>
                      {seg.createdBy === 'ai' && <span className="badge bg-brand-100 text-brand-700 text-[10px]"><Bot size={9} className="mr-0.5" />AI</span>}
                    </div>
                    <p className="text-xs text-ink-400">{seg.description}</p>
                  </div>
                  <button onClick={() => handleDelete(seg.id)} className="text-ink-300 hover:text-red-400 transition-colors ml-3"><Trash2 size={14} /></button>
                </div>
                <div className="bg-ink-50 rounded-lg px-3 py-2 mb-3">
                  {(rules || []).map((r, i) => (
                    <p key={i} className="text-xs text-ink-600 font-mono">
                      {fieldLabels[r.field] || r.field} {ruleLabels[r.op] || r.op} <span className="text-brand-600 font-semibold">{r.value}</span>
                      {r.op?.includes('days') ? ' days' : ''}
                    </p>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-ink-500"><Users size={13} /><span className="text-xs font-medium">{seg.customerCount} customers</span></div>
                  <span className="text-[11px] text-ink-400">{format(new Date(seg.createdAt), 'dd MMM yyyy')}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md p-6">
            <h2 className="text-base font-semibold text-ink-900 mb-5">Create segment</h2>
            <div className="flex flex-col gap-4">
              <div><label className="label">Segment name</label><input className="input" placeholder="e.g. High Value Mumbai" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
              <div><label className="label">Description (optional)</label><input className="input" placeholder="What makes this audience special?" value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="label">Field</label>
                  <select className="input" value={form.field} onChange={e => setForm({...form, field: e.target.value})}>
                    <option value="totalSpend">Total Spend</option>
                    <option value="orderCount">Order Count</option>
                    <option value="city">City</option>
                    <option value="lastOrderDate">Last Order</option>
                  </select>
                </div>
                <div><label className="label">Condition</label>
                  <select className="input" value={form.op} onChange={e => setForm({...form, op: e.target.value})}>
                    <option value="gt">greater than</option>
                    <option value="gte">at least</option>
                    <option value="lt">less than</option>
                    <option value="eq">equals</option>
                    <option value="days_ago_gt">older than (days)</option>
                    <option value="days_ago_lt">within (days)</option>
                  </select>
                </div>
                <div><label className="label">Value</label><input className="input" placeholder="e.g. 5000" value={form.value} onChange={e => setForm({...form, value: e.target.value})} /></div>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button className="btn-secondary flex-1" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={handleCreate} disabled={saving}>
                {saving && <RefreshCw size={13} className="animate-spin" />} Create segment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
