import React, { useState } from 'react';
import { ShieldCheck, Check, Play, Eye, CheckCircle2, AlertCircle } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

export default function RecoveryPlannerPage({ state, loading, onSelectPlan, onApprovePlan, onApplyPlan }) {
  const { recoveryPlans, selectedPlanId } = state;
  const [expandedPlanId, setExpandedPlanId] = useState(selectedPlanId || recoveryPlans[0]?.id || null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title"><ShieldCheck size={18} color="#0284c7" /> Recovery Planner &amp; Approval Workflow</div>
            <div className="card-subtitle">
              Review feasible recovery options, select a plan, approve it, and apply recovery to update the Digital Twin and Dashboard.
            </div>
          </div>
        </div>
      </div>

      {recoveryPlans.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <CheckCircle2 size={36} color="#10b981" style={{ margin: '0 auto 10px' }} />
          <div style={{ fontWeight: 800, fontSize: 16 }}>No Active Disruptions Requiring Recovery</div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            Trigger a scenario in the Disruption Simulator to generate recovery plans.
          </div>
        </div>
      ) : (
        recoveryPlans.map((plan) => {
          const isSelected = plan.id === selectedPlanId || plan.status === 'selected';
          const isExpanded = expandedPlanId === plan.id;

          return (
            <div
              key={plan.id}
              className="card"
              style={{
                border: isSelected ? '2px solid #0284c7' : '1px solid #e2e8f0'
              }}
            >
              <div className="card-header">
                <div>
                  <div className="card-title">{plan.title}</div>
                  <div className="card-subtitle">{plan.recommendedAction}</div>
                </div>
                <StatusBadge
                  status={
                    plan.status === 'applied'
                      ? 'operational'
                      : plan.status === 'approved'
                      ? 'protected'
                      : plan.status === 'selected'
                      ? 'affected'
                      : 'warning'
                  }
                  customLabel={plan.status.toUpperCase()}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: isExpanded ? 16 : 0 }}>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                >
                  <Eye size={14} /> {isExpanded ? 'Hide Details' : 'View Recovery Plan'}
                </button>

                <button
                  className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                  disabled={loading || plan.status === 'approved' || plan.status === 'applied'}
                  onClick={() => onSelectPlan(plan.id)}
                >
                  Select Plan
                </button>

                <button
                  className="btn btn-primary btn-sm"
                  disabled={loading || plan.status === 'approved' || plan.status === 'applied'}
                  onClick={() => onApprovePlan(plan.id)}
                >
                  <Check size={14} /> Approve Plan
                </button>

                <button
                  className="btn btn-success btn-sm"
                  disabled={loading || plan.status !== 'approved'}
                  onClick={() => onApplyPlan(plan.id)}
                  title={plan.status !== 'approved' ? 'Approve plan first before applying' : 'Apply recovery'}
                >
                  <Play size={14} /> Apply Recovery
                </button>
              </div>

              {isExpanded && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
                  <div style={{ padding: 10, background: '#f8fafc', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>RESOURCES REQUIRED</div>
                    <ul style={{ marginTop: 4, paddingLeft: 16, fontSize: 12.5 }}>
                      {plan.resourcesRequired.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>

                  <div style={{ padding: 10, background: '#f8fafc', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>CONSTRAINTS CHECKED</div>
                    <ul style={{ marginTop: 4, paddingLeft: 16, fontSize: 12.5 }}>
                      {plan.constraintsChecked.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>

                  <div style={{ padding: 10, background: '#ecfdf5', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#065f46' }}>EXPECTED IMPACT &amp; RESTORED</div>
                    <div style={{ fontSize: 12.5, marginTop: 4, color: '#064e3b' }}>{plan.expectedImpact}</div>
                    <div style={{ fontSize: 11.5, marginTop: 6, fontWeight: 700 }}>
                      Systems: {plan.systemsRestored.join(', ')}
                    </div>
                  </div>

                  <div style={{ padding: 10, background: plan.remainingDisruptions.length ? '#fef2f2' : '#f8fafc', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>REMAINING DISRUPTIONS</div>
                    <div style={{ fontSize: 12.5, marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {plan.remainingDisruptions.length ? (
                        <>
                          <AlertCircle size={14} color="#dc2626" />
                          <span>{plan.remainingDisruptions.join(', ')}</span>
                        </>
                      ) : (
                        <span>None — full mitigation</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
