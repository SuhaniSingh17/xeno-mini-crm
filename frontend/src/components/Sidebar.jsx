import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Filter, Megaphone, BarChart2, Bot, Zap } from 'lucide-react';

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/customers', icon: Users, label: 'Customers' },
  { to: '/segments', icon: Filter, label: 'Segments' },
  { to: '/campaigns', icon: Megaphone, label: 'Campaigns' },
  { to: '/analytics', icon: BarChart2, label: 'Analytics' },
  { to: '/copilot', icon: Bot, label: 'AI Copilot', highlight: true },
];

export default function Sidebar() {
  return (
    <aside className="w-56 min-h-screen bg-ink-900 flex flex-col shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 flex items-center gap-2.5 border-b border-ink-800">
        <div className="w-7 h-7 bg-brand-500 rounded-lg flex items-center justify-center">
          <Zap size={14} className="text-white" />
        </div>
        <span className="text-white font-semibold text-sm tracking-wide">Xeno CRM</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
        {nav.map(({ to, icon: Icon, label, highlight }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-brand-600 text-white'
                  : highlight
                  ? 'text-brand-400 hover:bg-ink-800 hover:text-brand-300'
                  : 'text-ink-400 hover:bg-ink-800 hover:text-white'
              }`
            }
          >
            <Icon size={16} />
            {label}
            {highlight && (
              <span className="ml-auto text-[10px] bg-brand-500 text-white px-1.5 py-0.5 rounded-full font-semibold">AI</span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-ink-800">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-brand-700 flex items-center justify-center text-white text-xs font-semibold">M</div>
          <div>
            <p className="text-white text-xs font-medium">StyleHub Brand</p>
            <p className="text-ink-500 text-[10px]">Admin</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
