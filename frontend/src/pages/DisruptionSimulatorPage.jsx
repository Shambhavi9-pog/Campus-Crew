import React, { useState } from 'react';
import { Zap, RotateCcw, Play, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

export default function DisruptionSimulatorPage({ state, loading, onSimulate, onReset }) {
  const { scenarios, departments, faculty, classrooms, labs, days, timeSlots, evaluation, activeScenario } = state;

  const [selectedScenarioId, setSelectedScenarioId] = useState(activeScenario?.scenarioId || 'power_failure');
  const [day, setDay] = useState(activeScenario?.day || 'Monday');
  const [slot, setSlot] = useState(activeScenario?.slot || '10:00 - 11:00');
  const [affectedDept, setAffectedDept] = useState(activeScenario?.affectedDept || 'CSE');
  const [selectedFacultyId, setSelectedFacultyId] = useState('FAC_01');
  const [selectedRoomId, setSelectedRoomId] = useState('CR_102');
  const [selectedLabId, setSelectedLabId] = useState('LAB_01');
  const [busFailures, setBusFailures] = useState(2);

  const currentScenario = scenarios.find((s) => s.id === selectedScenarioId) || scenarios[0];

  const handleSelectScenario = (sc) => {
    setSelectedScenarioId(sc.id);
    if (sc.defaultDay) setDay(sc.defaultDay);
    if (sc.defaultSlot) setSlot(sc.defaultSlot);
  };

  const handleStartSimulation = () => {
    let failedOrigins = [currentScenario.defaultOrigin];
    let unavailableFacultyIds = [];
    let unavailableRoomIds = [];
    let busFailCount = 0;

    if (selectedScenarioId === 'faculty_unavailable') {
      unavailableFacultyIds = [selectedFacultyId];
    } else if (selectedScenarioId === 'lab_breakdown') {
      failedOrigins = [selectedLabId];
      unavailableRoomIds = [selectedLabId];
    } else if (selectedScenarioId === 'classroom_unavailable') {
      unavailableRoomIds = [selectedRoomId];
    } else if (selectedScenarioId === 'bus_breakdown') {
      busFailCount = busFailures;
    }

    onSimulate({
      scenarioId: selectedScenarioId,
      failedOrigins,
      day,
      slot,
      affectedDept,
      unavailableFacultyIds,
      unavailableRoomIds,
      busFailures: busFailCount
    });
  };

  const s = evaluation.summary;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Scenario Selection Cards */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><Zap size={18} color="#dc2626" /> 8 Disruption Scenarios</div>
            <div className="card-subtitle">Select an institutional disruption scenario to run deterministic NetworkX cascade analysis.</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
          {scenarios.map((sc) => {
            const active = sc.id === selectedScenarioId;
            return (
              <button
                key={sc.id}
                onClick={() => handleSelectScenario(sc)}
                style={{
                  textAlign: 'left',
                  padding: 14,
                  borderRadius: 10,
                  border: `2px solid ${active ? '#0284c7' : '#e2e8f0'}`,
                  background: active ? '#f0f9ff' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontWeight: 800, fontSize: 13.5, color: '#0f172a' }}>{sc.title}</span>
                  <StatusBadge status={sc.severity === 'critical' ? 'failed' : 'affected'} customLabel={sc.severity} />
                </div>
                <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.4 }}>{sc.description}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Parameters & Results */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Simulation Parameters</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2" style={{ gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Day</label>
                <select className="form-select" style={{ width: '100%' }} value={day} onChange={(e) => setDay(e.target.value)}>
                  {days.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Time Slot</label>
                <select className="form-select" style={{ width: '100%' }} value={slot} onChange={(e) => setSlot(e.target.value)}>
                  {timeSlots.map((ts) => <option key={ts} value={ts}>{ts}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Affected Department</label>
              <select className="form-select" style={{ width: '100%' }} value={affectedDept} onChange={(e) => setAffectedDept(e.target.value)}>
                {departments.map((d) => <option key={d.id} value={d.code}>{d.code} — {d.name}</option>)}
              </select>
            </div>

            {selectedScenarioId === 'faculty_unavailable' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Select Unavailable Faculty</label>
                <select className="form-select" style={{ width: '100%' }} value={selectedFacultyId} onChange={(e) => setSelectedFacultyId(e.target.value)}>
                  {faculty.slice(0, 12).map((f) => (
                    <option key={f.id} value={f.id}>{f.name} ({f.dept} — {f.specializations.join(', ')})</option>
                  ))}
                </select>
              </div>
            )}

            {selectedScenarioId === 'lab_breakdown' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Select Failed Laboratory</label>
                <select className="form-select" style={{ width: '100%' }} value={selectedLabId} onChange={(e) => setSelectedLabId(e.target.value)}>
                  {labs.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.block})</option>)}
                </select>
              </div>
            )}

            {selectedScenarioId === 'classroom_unavailable' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Select Unavailable Classroom</label>
                <select className="form-select" style={{ width: '100%' }} value={selectedRoomId} onChange={(e) => setSelectedRoomId(e.target.value)}>
                  {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name} (Cap: {c.capacity})</option>)}
                </select>
              </div>
            )}

            {selectedScenarioId === 'bus_breakdown' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Number of Failed Buses (out of 3)</label>
                <select className="form-select" style={{ width: '100%' }} value={busFailures} onChange={(e) => setBusFailures(Number(e.target.value))}>
                  <option value={1}>1 Bus Breakdown (~50 students)</option>
                  <option value={2}>2 Buses Breakdown (~100 students)</option>
                  <option value={3}>All 3 Buses Unavailable (~150 students)</option>
                </select>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-danger" disabled={loading} onClick={handleStartSimulation}>
                {loading ? <Loader2 size={16} className="spin" /> : <Play size={16} />} Start Simulation
              </button>
              <button className="btn btn-outline" disabled={loading} onClick={() => onReset('nominal')}>
                <RotateCcw size={16} /> Reset Simulation
              </button>
            </div>
          </div>
        </div>

        {/* Impact Summary */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Deterministic Impact Output</div>
            <StatusBadge status={s.severity === 'Critical' ? 'failed' : s.severity === 'Warning' ? 'affected' : 'operational'} customLabel={s.severity} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
            <div style={{ padding: 10, background: '#f8fafc', borderRadius: 8 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700 }}>FAILURE ORIGIN</div>
              <div style={{ fontSize: 13.5, fontWeight: 800 }}>{activeScenario.failedOrigins?.join(', ') || 'None (Nominal)'}</div>
            </div>
            <div style={{ padding: 10, background: '#f8fafc', borderRadius: 8 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700 }}>AFFECTED CLASSES / STUDENTS</div>
              <div style={{ fontSize: 13.5, fontWeight: 800 }}>{s.affectedClassesCount} Classes • {s.affectedStudentsCount} Students</div>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Directly Affected Resources ({evaluation.directlyAffected.length})</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {evaluation.directlyAffected.length === 0 ? (
                <span style={{ fontSize: 12, color: '#64748b' }}>None</span>
              ) : (
                evaluation.directlyAffected.map((d) => (
                  <span key={d.id} className="badge badge-failed">{d.name}</span>
                ))
              )}
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Indirectly Affected Systems ({evaluation.indirectlyAffected.length})</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {evaluation.indirectlyAffected.length === 0 ? (
                <span style={{ fontSize: 12, color: '#64748b' }}>None</span>
              ) : (
                evaluation.indirectlyAffected.map((d) => (
                  <span key={d.id} className="badge badge-affected">{d.name}</span>
                ))
              )}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Propagation Stages</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {evaluation.stages.map((st) => (
                <div key={st.stage} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                  {st.status === 'operational' ? <CheckCircle2 size={14} color="#10b981" /> : <AlertTriangle size={14} color={st.status === 'failed' ? '#ef4444' : '#0284c7'} />}
                  <strong>Stage {st.stage}:</strong> {st.title}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
