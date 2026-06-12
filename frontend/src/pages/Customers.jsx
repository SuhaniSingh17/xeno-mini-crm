import { useState, useRef } from 'react';
import { Search, Upload, Users, TrendingUp, ShoppingBag, RefreshCw, AlertCircle } from 'lucide-react';
import { useApi } from '../lib/useApi.js';
import { api, DEMO_MODE } from '../lib/api.js';
import { mockCustomers } from '../data/mockData.js';
import { format } from 'date-fns';

const segmentColor = {
  'High Value': 'bg-violet-100 text-violet-700',
  'Active':     'bg-emerald-100 text-emerald-700',
  'Lapsed':     'bg-red-100 text-red-600',
  'New':        'bg-brand-100 text-brand-700',
};
const handleCSVUpload = async (e) => {
  const file = e.target.files[0];

  if (!file) return;

  const text = await file.text();

  const rows = text.split('\n').slice(1);

  const customers = rows
    .filter(row => row.trim())
    .map(row => {
      const [name, email, phone, city] = row.split(',');

      return {
        name: name?.trim(),
        email: email?.trim(),
        phone: phone?.trim(),
        city: city?.trim(),
      };
    });

  try {
    await api.customers.bulkImport(customers);
    await refetch();

    alert(`${customers.length} customers imported successfully`);
  } catch (err) {
    console.error(err);
    alert('Import failed');
  }
};

export default function Customers() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const segments = ['All', 'High Value', 'Active', 'Lapsed', 'New'];
  const fileInputRef = useRef(null);

  const { data, loading, error, refetch } = useApi(
    () => DEMO_MODE ? Promise.resolve({ customers: mockCustomers }) : api.customers.list()
  );

  const customers = data?.customers ?? [];

  const filtered = customers.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      (c.city || '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All' || c.segment === filter;
    return matchSearch && matchFilter;
  });

  const totalSpend   = customers.reduce((a, c) => a + (c.totalSpend || 0), 0);
  const totalOrders  = customers.reduce((a, c) => a + (c.orderCount || 0), 0);
  const avgOrders    = customers.length ? (totalOrders / customers.length).toFixed(1) : 0;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">Customers</h1>
          <p className="text-ink-500 mt-1 text-sm">{customers.length} shoppers in your database</p>
        </div>
        <div className="flex gap-2">
          <button onClick={refetch} className="btn-secondary flex items-center gap-2">
            <RefreshCw size={13} /> Refresh
          </button>
          <button  className="btn-primary flex items-center gap-2"  onClick={() => fileInputRef.current.click()}>
          <Upload size={14} />  Import CSV</button>
          <input  type="file"  accept=".csv"  ref={fileInputRef}  style={{ display: 'none' }}  onChange={handleCSVUpload}/>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center gap-2 mb-4 text-sm text-red-600">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { icon: Users,       bg: 'bg-brand-50',   color: 'text-brand-600',   value: customers.length,           label: 'Total customers' },
          { icon: TrendingUp,  bg: 'bg-emerald-50', color: 'text-emerald-600', value: `₹${(totalSpend/1000).toFixed(0)}K`, label: 'Total revenue' },
          { icon: ShoppingBag, bg: 'bg-amber-50',   color: 'text-amber-600',   value: avgOrders,                  label: 'Avg. orders per customer' },
        ].map(({ icon: Icon, bg, color, value, label }) => (
          <div key={label} className="stat-card">
            <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center mb-2`}><Icon size={18} className={color} /></div>
            <p className="text-2xl font-semibold">{value}</p>
            <p className="text-xs text-ink-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className="input pl-9" placeholder="Search by name, email, city..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1.5">
          {segments.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === s ? 'bg-ink-900 text-white' : 'bg-white border border-ink-200 text-ink-600 hover:bg-ink-50'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-ink-400 text-sm gap-2">
            <RefreshCw size={14} className="animate-spin" /> Loading customers...
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-ink-100 bg-ink-50">
                {['Customer', 'City', 'Orders', 'Total Spend', 'Last Order', 'Segment'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-ink-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <tr key={c.id} className={`border-b border-ink-50 hover:bg-ink-50 transition-colors ${i === filtered.length-1 ? 'border-0' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-semibold shrink-0">
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-ink-800">{c.name}</p>
                        <p className="text-xs text-ink-400">{c.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-ink-600">{c.city}</td>
                  <td className="px-4 py-3 text-sm font-medium text-ink-700">{c.orderCount}</td>
                  <td className="px-4 py-3 text-sm font-medium text-ink-800">₹{c.totalSpend.toLocaleString()}</td>
                  <td className="px-4 py-3 text-xs text-ink-500">{c.lastOrderDate ? format(new Date(c.lastOrderDate), 'dd MMM yyyy') : '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${segmentColor[c.segment] || 'bg-ink-100 text-ink-600'}`}>{c.segment || '—'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-12 text-ink-400 text-sm">No customers match your search.</div>
        )}
      </div>
    </div>
  );
}
