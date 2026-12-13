import React from 'react';
import {
  LayoutDashboard,
  Network,
  Zap,
  GitBranch,
  Cpu,
  Columns2,
  ShieldCheck,
  History,
  Settings,
  X
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Command Center' },
  { id: 'digital-twin', label: 'Digital Twin', icon: Network, group: 'Twin & Simulation' },
  { id: 'simulator', label: 'Disruption Simulator', icon: Zap, group: 'Twin & Simulation' },
  { id: 'cascade', label: 'Cascade Analysis', icon: GitBranch, group: 'Twin & Simulation' },
  { id: 'rescheduling', label: 'Smart Rescheduling', icon: Cpu, group: 'Academic Recovery' },
  { id: 'before-after', label: 'Before & After Timetable', icon: Columns2, group: 'Academic Recovery' },
  { id: 'recovery', label: 'Recovery Planner', icon: ShieldCheck, group: 'Operations' },
  { id: 'history', label: 'Incident History', icon: History, group: 'Operations' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'System' }
];

export default function Sidebar({ activePage, onNavigate, open, onClose, state }) {
  const activeDisruptions = state?.evaluation?.summary?.activeDisruptions || 0;
  const pendingProposals = state?.proposals?.length || 0;
  const pendingPlans = state?.recoveryPlans?.filter((p) => p.status !== 'applied').length || 0;

  let currentGroup = '';

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <div className="brand-logo">CC</div>
        <div style={{ flex: 1 }}>
          <div className="brand-title">CAMPUS CREW</div>
          <div className="brand-sub">Institutional Digital Twin</div>
        </div>
        {open && (
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const showGroup = item.group !== currentGroup;
          currentGroup = item.group;

          let badge = null;
          if (item.id === 'cascade' && activeDisruptions > 0) badge = activeDisruptions;
          if (item.id === 'rescheduling' && pendingProposals > 0) badge = pendingProposals;
          if (item.id === 'recovery' && pendingPlans > 0) badge = pendingPlans;

          return (
            <React.Fragment key={item.id}>
              {showGroup && <div className="nav-section-label">{item.group}</div>}
              <button
                className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
                {badge !== null && <span className="nav-badge">{badge}</span>}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ fontWeight: 600, color: '#e2e8f0', marginBottom: 3 }}>
          500 Students • 30 Faculty
        </div>
        <div>FastAPI + NetworkX Engine</div>
      </div>
    </aside>
  );
}
