import React, { useState } from 'react';
import {
  Zap,
  ShieldAlert,
  RotateCcw,
  Save,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  BatteryCharging,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { fetchAiRecoveryPlan } from '../../services/simulationEngine';

const STATUS_BADGE = {
  Operational: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  'Backup Power': 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  Degraded: 'bg-orange-500/15 text-orange-500 border-orange-500/30',
  Offline: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
};

export default function SimulationModule() {
  const {
    db,
    simFaults,
    setSimFaults,
    upsActive,
    setUpsActive,
    facultySimCount,
    setFacultySimCount,
    simulationState,
    upsertItem,
    addToast,
  } = useApp();

  const [aiPlan, setAiPlan] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const toggleFault = (id) => {
    setSimFaults((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const applyPreset = (preset) => {
    if (preset === 'power') {
      setSimFaults(['res_grid']);
      setUpsActive(true);
      setFacultySimCount(0);
    } else if (preset === 'blackout') {
      setSimFaults(['res_grid', 'res_ups']);
      setUpsActive(false);
      setFacultySimCount(0);
    } else if (preset === 'lab_classroom') {
      setSimFaults(['room_lab_cs1', 'room_lh201']);
      setUpsActive(true);
      setFacultySimCount(2);
    } else {
      setSimFaults([]);
      setUpsActive(true);
      setFacultySimCount(0);
      setAiPlan(null);
    }
  };

  const handleSaveSimulation = async () => {
    await upsertItem('simulations', {
      timestamp: new Date().toISOString(),
      faultedIds: simFaults,
      upsActive,
      facultyUnavailableCount: facultySimCount,
      summary: simulationState.summary,
    });
    addToast('Simulation snapshot saved to database!');
  };

  const handleGenerateAiRecovery = async () => {
    setLoadingAi(true);
    const impacted = simulationState.resources.filter((r) => r.simStatus !== 'Operational');
    const result = await fetchAiRecoveryPlan(simFaults, impacted);
    if (result?.recommendations) {
      setAiPlan(result.recommendations);
      addToast('Gemini AI recovery plan generated!');
    } else {
      setAiPlan(simulationState.recommendations);
      addToast('Generated deterministic recovery plan (Gemini API key not configured).', 'info');
    }
    setLoadingAi(false);
  };

  const { summary, resources, affectedClasses, recommendations } = simulationState;
  const activeRecommendations = aiPlan || recommendations;

  return (
    <div className="space-y-6">
      {/* Scenario Controls */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-rose-500" /> Cascading Failure & Resilience Simulator
            </h3>
            <p className="text-xs text-slate-500">
              Trigger faults below to visualize dependency propagation, affected classes, and 3D
              Digital Twin status in real time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => applyPreset('power')} className="btn-secondary text-xs">
              Grid Power Failure (UPS On)
            </button>
            <button onClick={() => applyPreset('blackout')} className="btn-danger text-xs">
              Grid + UPS Total Failure
            </button>
            <button onClick={() => applyPreset('lab_classroom')} className="btn-secondary text-xs">
              Lab + Classroom + Faculty Disruption
            </button>
            <button onClick={() => applyPreset('reset')} className="btn-secondary text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> Restore All
            </button>
          </div>
        </div>

        {/* Fine-Grained Toggles */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <button
            onClick={() => toggleFault('res_grid')}
            className={`p-3 rounded-xl border text-left text-xs transition-all ${
              simFaults.includes('res_grid')
                ? 'bg-rose-500/15 border-rose-500 text-rose-500 font-semibold'
                : 'bg-slate-100/70 dark:bg-slate-800/60 border-transparent'
            }`}
          >
            <div>BESCOM 11kV Grid</div>
            <div className="text-[11px] opacity-80 mt-0.5">
              {simFaults.includes('res_grid') ? 'FAULTED (Offline)' : 'Click to fault grid'}
            </div>
          </button>

          <button
            onClick={() => setUpsActive((p) => !p)}
            className={`p-3 rounded-xl border text-left text-xs transition-all ${
              !upsActive
                ? 'bg-rose-500/15 border-rose-500 text-rose-500 font-semibold'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 font-semibold'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <BatteryCharging className="h-3.5 w-3.5" /> 250kVA Gen & UPS Bank
            </div>
            <div className="text-[11px] opacity-80 mt-0.5">
              {upsActive ? 'Auto-Standby Ready' : 'UPS Offline / Failed'}
            </div>
          </button>

          <button
            onClick={() => toggleFault('room_lab_cs1')}
            className={`p-3 rounded-xl border text-left text-xs transition-all ${
              simFaults.includes('room_lab_cs1')
                ? 'bg-rose-500/15 border-rose-500 text-rose-500 font-semibold'
                : 'bg-slate-100/70 dark:bg-slate-800/60 border-transparent'
            }`}
          >
            <div>CS Microprocessor & AI Lab</div>
            <div className="text-[11px] opacity-80 mt-0.5">
              {simFaults.includes('room_lab_cs1') ? 'DISRUPTED' : 'Click to disrupt lab'}
            </div>
          </button>

          <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 text-xs">
            <div className="flex justify-between font-semibold mb-1">
              <span>Faculty Unavailable</span>
              <span>{facultySimCount}</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              value={facultySimCount}
              onChange={(e) => setFacultySimCount(Number(e.target.value))}
              className="w-full accent-brand-500"
            />
          </div>
        </div>
      </div>

      {/* KPI Impact Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">Operational Nodes</div>
          <div className="font-display text-2xl font-bold text-emerald-500 mt-1">
            {summary.operational} / {summary.totalResources}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">On UPS / Gen Backup</div>
          <div className="font-display text-2xl font-bold text-amber-500 mt-1">
            {summary.backupPower}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">Degraded / Offline</div>
          <div className="font-display text-2xl font-bold text-rose-500 mt-1">
            {summary.degraded + summary.offline}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">Impacted Classes</div>
          <div className="font-display text-2xl font-bold mt-1">
            {summary.affectedClassesCount}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">Campus Capacity Loss</div>
          <div className="font-display text-2xl font-bold text-rose-500 mt-1">
            {summary.capacityLossPct}%
          </div>
        </div>
      </div>

      {/* Resource Dependency Grid & Recovery Recommendations */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-base">
              Resource Dependency & Operational Status
            </h4>
            <button onClick={handleSaveSimulation} className="btn-secondary text-xs">
              <Save className="h-3.5 w-3.5" /> Save Snapshot
            </button>
          </div>

          <div className="space-y-2.5">
            {resources.map((res) => (
              <div
                key={res.id}
                onClick={() => toggleFault(res.id)}
                className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer flex flex-wrap items-center justify-between gap-2 transition-colors"
              >
                <div>
                  <div className="font-semibold text-sm flex items-center gap-2">
                    {res.simStatus === 'Operational' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : res.simStatus === 'Backup Power' ? (
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                    {res.name}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {res.impactReason} • Depends on:{' '}
                    {res.dependsOn?.length ? res.dependsOn.join(', ') : 'None (Root)'}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    STATUS_BADGE[res.simStatus]
                  }`}
                >
                  {res.simStatus}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-base flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-brand-500" /> Recovery Recommendations
              </h4>
              <button
                onClick={handleGenerateAiRecovery}
                disabled={loadingAi}
                className="btn-primary text-xs py-1.5 px-3"
              >
                <Sparkles className="h-3.5 w-3.5" /> {loadingAi ? 'Analyzing...' : 'AI Plan'}
              </button>
            </div>

            <div className="space-y-3">
              {activeRecommendations.map((rec, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2 py-0.5 rounded bg-brand-500/15 text-brand-500 font-mono font-bold">
                      {rec.priority} • {rec.target}
                    </span>
                    <span className="text-slate-500">Est. {rec.estimatedRecoveryMins} min</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
                    {rec.action}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {affectedClasses.length > 0 && (
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <h4 className="font-display font-bold text-sm text-rose-500">
                Impacted Scheduled Classes ({affectedClasses.length})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {affectedClasses.map((cls) => (
                  <div
                    key={cls.id}
                    className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs"
                  >
                    <div className="font-semibold">
                      {cls.subject} ({cls.branch} {cls.semester})
                    </div>
                    <div className="text-slate-500">
                      {cls.day} {cls.period} • {cls.roomName}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {db.simulations.length > 0 && (
            <div className="glass-card rounded-2xl p-5 space-y-2">
              <h4 className="font-display font-bold text-sm">Saved Simulation Snapshots</h4>
              <p className="text-xs text-slate-500">
                {db.simulations.length} snapshot(s) persisted in database.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
