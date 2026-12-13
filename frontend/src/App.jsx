import React, { useEffect, useState } from 'react';
import { Menu, RefreshCw } from 'lucide-react';
import { api } from './api';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import StatusBadge from './components/StatusBadge';
import DashboardPage from './pages/DashboardPage';
import DigitalTwinPage from './pages/DigitalTwinPage';
import DisruptionSimulatorPage from './pages/DisruptionSimulatorPage';
import CascadeAnalysisPage from './pages/CascadeAnalysisPage';
import SmartReschedulingPage from './pages/SmartReschedulingPage';
import BeforeAfterPage from './pages/BeforeAfterPage';
import RecoveryPlannerPage from './pages/RecoveryPlannerPage';
import IncidentHistoryPage from './pages/IncidentHistoryPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadState = async () => {
    try {
      setError(null);
      const data = await api.getState();
      setState(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to CAMPUS CREW FastAPI backend');
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const runAction = async (fn) => {
    setLoading(true);
    setError(null);
    try {
      const updated = await fn();
      setState(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const pageMeta = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  if (!state && !error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b162a', color: 'white', flexDirection: 'column', gap: 12 }}>
        <div className="brand-logo" style={{ width: 52, height: 52, fontSize: 20 }}>CC</div>
        <div style={{ fontWeight: 700, letterSpacing: '0.06em' }}>LOADING CAMPUS CREW DIGITAL TWIN...</div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        state={state}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <span className="topbar-brand-pill">CAMPUS CREW</span>
            <h1 className="topbar-page-title">{pageMeta.label}</h1>
          </div>

          <div className="topbar-actions">
            {state && (
              <>
                <StatusBadge
                  status={state.evaluation.summary.electricityStatus === 'Failed' ? 'failed' : 'operational'}
                  customLabel={`Grid: ${state.evaluation.summary.electricityStatus}`}
                />
                <span className="badge badge-navy">
                  Health: {state.evaluation.summary.healthScore}/100
                </span>
              </>
            )}
            <button
              className="btn btn-outline btn-sm"
              onClick={loadState}
              disabled={loading}
              title="Refresh from backend"
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} /> Sync
            </button>
          </div>
        </header>

        <main className="content-container">
          {error && (
            <div className="alert-banner alert-danger">
              <strong>Error:</strong> {error}
            </div>
          )}

          {state && activePage === 'dashboard' && (
            <DashboardPage
              state={state}
              onSimulate={(payload) => runAction(() => api.simulate(payload))}
              onReset={(mode) => runAction(() => api.reset(mode))}
              onNavigate={setActivePage}
            />
          )}

          {state && activePage === 'digital-twin' && <DigitalTwinPage state={state} />}

          {state && activePage === 'simulator' && (
            <DisruptionSimulatorPage
              state={state}
              loading={loading}
              onSimulate={(payload) => runAction(() => api.simulate(payload))}
              onReset={(mode) => runAction(() => api.reset(mode))}
            />
          )}

          {state && activePage === 'cascade' && <CascadeAnalysisPage state={state} />}

          {state && activePage === 'rescheduling' && (
            <SmartReschedulingPage state={state} onNavigate={setActivePage} />
          )}

          {state && activePage === 'before-after' && <BeforeAfterPage state={state} />}

          {state && activePage === 'recovery' && (
            <RecoveryPlannerPage
              state={state}
              loading={loading}
              onSelectPlan={(id) => runAction(() => api.selectPlan(id))}
              onApprovePlan={(id) => runAction(() => api.approvePlan(id))}
              onApplyPlan={(id) => runAction(() => api.applyPlan(id))}
            />
          )}

          {state && activePage === 'history' && <IncidentHistoryPage state={state} />}

          {state && activePage === 'settings' && (
            <SettingsPage
              state={state}
              loading={loading}
              onUpdateSettings={(payload) => runAction(() => api.updateSettings(payload))}
              onReset={(mode) => runAction(() => api.reset(mode))}
            />
          )}
        </main>
      </div>
    </div>
  );
}
