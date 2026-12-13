import React from 'react';
import { GitBranch, Zap, AlertTriangle, CheckCircle2, ShieldAlert, BatteryCharging } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

export default function CascadeAnalysisPage({ state }) {
  const { evaluation } = state;
  const { stages, generator, directlyAffected, indirectlyAffected, interruptedClasses, summary } = evaluation;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Visual Failure Propagation Timeline */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><GitBranch size={18} color="#dc2626" /> NetworkX Failure Propagation Timeline</div>
            <div className="card-subtitle">
              Step-by-step dependency traversal from origin failure to academic timetable impact
            </div>
          </div>
          <StatusBadge
            status={summary.severity === 'Critical' ? 'failed' : summary.severity === 'Warning' ? 'affected' : 'operational'}
            customLabel={`Impact Severity: ${summary.severity}`}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {stages.map((st) => {
            const borderColor =
              st.status === 'failed'
                ? '#ef4444'
                : st.status === 'protected'
                ? '#0284c7'
                : st.status === 'warning'
                ? '#f59e0b'
                : '#10b981';
            const bgColor =
              st.status === 'failed'
                ? '#fef2f2'
                : st.status === 'protected'
                ? '#f0f9ff'
                : st.status === 'warning'
                ? '#fffbeb'
                : '#ecfdf5';

            return (
              <div
                key={st.stage}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                  padding: '12px 16px',
                  borderRadius: 10,
                  borderLeft: `5px solid ${borderColor}`,
                  background: bgColor
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: borderColor,
                    color: 'white',
                    fontWeight: 800,
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  {st.stage}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>{st.title}</div>
                  <div style={{ fontSize: 13, color: '#334155', marginTop: 2 }}>{st.detail}</div>
                </div>
                <StatusBadge status={st.status} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Backup Generator Capacity Validation */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><BatteryCharging size={18} color="#0284c7" /> Backup Generator Capacity &amp; Load Validation</div>
            <div className="card-subtitle">
              Generator does not blindly restore all systems; capacity (kVA) and circuit wiring are strictly validated.
            </div>
          </div>
          <StatusBadge
            status={generator.active ? 'protected' : generator.available ? 'operational' : 'failed'}
            customLabel={generator.active ? 'ACTIVE' : generator.available ? 'STANDBY' : 'OFFLINE'}
          />
        </div>

        <div className="grid-3">
          <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>GENERATOR LOAD</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a' }}>
              {generator.usedKva} / {generator.capacityKva} kVA
            </div>
          </div>
          <div style={{ padding: 12, background: '#f0f9ff', borderRadius: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#0369a1' }}>PROTECTED LOADS ({generator.protectedNodes.length})</div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0c4a6e', marginTop: 4 }}>
              {generator.protectedNodes.length ? generator.protectedNodes.join(', ') : 'None currently on backup'}
            </div>
          </div>
          <div style={{ padding: 12, background: '#fef2f2', borderRadius: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#991b1b' }}>SHED / UNBACKED LOADS</div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#7f1d1d', marginTop: 4 }}>
              {generator.shedNodes.length ? generator.shedNodes.join(', ') : 'Block A & Lab 01 (No backup circuit)'}
            </div>
          </div>
        </div>
      </div>

      {/* Direct vs Indirect Affected */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div className="card-title"><Zap size={18} color="#ef4444" /> Directly Affected Systems ({directlyAffected.length})</div>
          </div>
          {directlyAffected.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: 13 }}>No direct downstream failures.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {directlyAffected.map((d) => (
                <div key={d.id} style={{ padding: 10, borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca' }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{d.name}</div>
                  <div style={{ fontSize: 12, color: '#7f1d1d' }}>{d.reason}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title"><AlertTriangle size={18} color="#f59e0b" /> Indirectly Affected Systems ({indirectlyAffected.length})</div>
          </div>
          {indirectlyAffected.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: 13 }}>No indirect system degradation.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {indirectlyAffected.map((d) => (
                <div key={d.id} style={{ padding: 10, borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a' }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{d.name}</div>
                  <div style={{ fontSize: 12, color: '#92400e' }}>{d.reason}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Interrupted Academic Activities */}
      <div className="card">
        <div className="card-header">
          <div className="card-title"><ShieldAlert size={18} color="#dc2626" /> Interrupted Academic Activities ({interruptedClasses.length})</div>
        </div>
        {interruptedClasses.length === 0 ? (
          <div style={{ padding: 14, background: '#ecfdf5', color: '#065f46', borderRadius: 8, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={18} /> No academic classes are interrupted in the current window.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Subject</th>
                  <th>Faculty</th>
                  <th>Room / Lab</th>
                  <th>Students</th>
                  <th>Interruption Cause</th>
                </tr>
              </thead>
              <tbody>
                {interruptedClasses.map((cls) => (
                  <tr key={cls.id}>
                    <td><strong>{cls.section}</strong></td>
                    <td>{cls.subject}</td>
                    <td>{cls.faculty}</td>
                    <td>{cls.roomName}</td>
                    <td>{cls.students}</td>
                    <td style={{ color: '#991b1b', fontSize: 12.5 }}>{cls.interruptionReason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
