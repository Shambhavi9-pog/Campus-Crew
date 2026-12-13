import React, { useState } from 'react';
import { Settings, RotateCcw, Save } from 'lucide-react';

export default function SettingsPage({ state, loading, onUpdateSettings, onReset }) {
  const [generatorEnabled, setGeneratorEnabled] = useState(state.settings?.generatorEnabled ?? true);
  const [generatorCapacityKva, setGeneratorCapacityKva] = useState(state.settings?.generatorCapacityKva ?? 250);
  const [autoTriggerRescheduling, setAutoTriggerRescheduling] = useState(state.settings?.autoTriggerRescheduling ?? true);

  const handleSave = () => {
    onUpdateSettings({
      generatorEnabled,
      generatorCapacityKva: Number(generatorCapacityKva),
      autoTriggerRescheduling
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 760 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><Settings size={18} color="#0284c7" /> Digital Twin &amp; Simulation Settings</div>
            <div className="card-subtitle">
              Configure backup generator capacity, failover rules, and demonstration state.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={generatorEnabled}
              onChange={(e) => setGeneratorEnabled(e.target.checked)}
            />
            Enable 250 kVA Backup Generator Auto-Transfer
          </label>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 700, display: 'block', marginBottom: 4 }}>
              Backup Generator Capacity (kVA)
            </label>
            <select
              className="form-select"
              value={generatorCapacityKva}
              onChange={(e) => setGeneratorCapacityKva(Number(e.target.value))}
            >
              <option value={120}>120 kVA (Restricted — Sheds Lab 03 &amp; Exam Hall)</option>
              <option value={250}>250 kVA (Standard Institutional Backup)</option>
              <option value={400}>400 kVA (Expanded Capacity)</option>
            </select>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={autoTriggerRescheduling}
              onChange={(e) => setAutoTriggerRescheduling(e.target.checked)}
            />
            Automatically trigger 12-Check Smart Rescheduling on disruption
          </label>

          <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" disabled={loading} onClick={handleSave}>
              <Save size={16} /> Save &amp; Re-evaluate Twin
            </button>
            <button className="btn btn-outline" disabled={loading} onClick={() => onReset('demo')}>
              <RotateCcw size={16} /> Reset Preloaded Demo
            </button>
            <button className="btn btn-success" disabled={loading} onClick={() => onReset('nominal')}>
              <RotateCcw size={16} /> Restore All Nominal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
