import React from 'react';
import { Cpu, CheckCircle2, XCircle, ArrowRight, Columns2 } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

export default function SmartReschedulingPage({ state, onNavigate }) {
  const { proposals } = state;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title"><Cpu size={18} color="#0284c7" /> Constraint-Based Smart Rescheduling Engine</div>
            <div className="card-subtitle">
              12-check automated solver evaluating rooms, labs, power, faculty specialization, capacity, and conflicts.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('before-after')}>
              <Columns2 size={14} /> Compare Before &amp; After
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate('recovery')}>
              Recovery Planner <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {proposals.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <CheckCircle2 size={36} color="#10b981" style={{ margin: '0 auto 10px' }} />
          <div style={{ fontWeight: 800, fontSize: 16 }}>No Rescheduling Needed</div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            All CSE A and CSE B classes are unaffected under the current system state.
          </div>
        </div>
      ) : (
        proposals.map((p) => (
          <div key={p.id} className="card">
            <div className="card-header">
              <div>
                <div className="card-title">
                  {p.section} — {p.subject}
                </div>
                <div className="card-subtitle">
                  Original: {p.originalDay} {p.originalSlot} • {p.originalRoomName} • {p.originalFaculty}
                </div>
              </div>
              <StatusBadge
                status={p.resolvable ? 'operational' : 'failed'}
                customLabel={p.resolvable ? 'FEASIBLE ALTERNATIVE FOUND' : 'UNRESOLVED'}
              />
            </div>

            {p.resolvable ? (
              <div style={{ padding: 12, borderRadius: 8, background: '#ecfdf5', border: '1px solid #a7f3d0', marginBottom: 14, fontSize: 13.5 }}>
                <strong>Proposed Assignment:</strong> {p.proposedDay} {p.proposedSlot} in <strong>{p.proposedRoomName}</strong> with <strong>{p.proposedFaculty}</strong>
              </div>
            ) : (
              <div style={{ padding: 12, borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', marginBottom: 14, fontSize: 13.5, color: '#991b1b' }}>
                <strong>Unresolved Constraint:</strong> {p.unresolvedReason}
              </div>
            )}

            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
              12-Point Constraint Verification Log
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 8 }}>
              {p.checks.map((ck, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    background: '#f8fafc',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8
                  }}
                >
                  {ck.passed ? (
                    <CheckCircle2 size={15} color="#10b981" style={{ flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <XCircle size={15} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
                  )}
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{ck.check}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{ck.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
