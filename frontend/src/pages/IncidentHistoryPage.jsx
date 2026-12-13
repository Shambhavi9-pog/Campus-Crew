import React, { useState } from 'react';
import { History, Search, Clock } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

export default function IncidentHistoryPage({ state }) {
  const { incidentHistory = [] } = state;
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(incidentHistory[0]?.id || null);

  const filtered = incidentHistory.filter((inc) => {
    const matchesSearch =
      inc.id.toLowerCase().includes(search.toLowerCase()) ||
      inc.disruptionType.toLowerCase().includes(search.toLowerCase()) ||
      inc.failureOrigin.toLowerCase().includes(search.toLowerCase());
    const matchesSeverity = severityFilter === 'ALL' || inc.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  const selectedIncident = incidentHistory.find((i) => i.id === selectedId) || filtered[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><History size={18} color="#0284c7" /> Persistent Incident History</div>
            <div className="card-subtitle">Audit log of all simulated disruptions, cascade impacts, approvals, and recovery timelines.</div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
              <input
                type="text"
                placeholder="Search ID, type, origin..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-select"
                style={{ paddingLeft: 30, minWidth: 210 }}
              />
            </div>

            <select
              className="form-select"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
              <option value="ALL">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="Warning">Warning</option>
              <option value="Nominal">Nominal</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Incident ID</th>
                <th>Date &amp; Time</th>
                <th>Disruption Type</th>
                <th>Failure Origin</th>
                <th>Severity</th>
                <th>Classes / Students</th>
                <th>Recovery Plan</th>
                <th>Approval</th>
                <th>Resolution</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inc) => (
                <tr
                  key={inc.id}
                  onClick={() => setSelectedId(inc.id)}
                  style={{
                    cursor: 'pointer',
                    background: selectedIncident?.id === inc.id ? '#f0f9ff' : undefined
                  }}
                >
                  <td className="mono" style={{ fontWeight: 700 }}>{inc.id}</td>
                  <td style={{ fontSize: 12 }}>{inc.timestamp.replace('T', ' ')}</td>
                  <td><strong>{inc.disruptionType}</strong></td>
                  <td style={{ fontSize: 12 }}>{inc.failureOrigin}</td>
                  <td>
                    <StatusBadge
                      status={inc.severity === 'Critical' ? 'failed' : inc.severity === 'Warning' ? 'affected' : 'operational'}
                      customLabel={inc.severity}
                    />
                  </td>
                  <td>{inc.affectedClasses} cls / {inc.affectedStudents} std</td>
                  <td style={{ fontSize: 12 }}>{inc.recoveryPlan}</td>
                  <td><span className="badge badge-navy">{inc.approvalStatus}</span></td>
                  <td>
                    <StatusBadge
                      status={inc.resolutionStatus === 'Resolved' ? 'operational' : 'affected'}
                      customLabel={inc.resolutionStatus}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedIncident && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <Clock size={18} color="#0284c7" /> Incident Details &amp; Recovery Timeline — {selectedIncident.id}
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>AFFECTED SYSTEMS</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {selectedIncident.affectedSystems?.length ? (
                selectedIncident.affectedSystems.map((sys, idx) => (
                  <span key={idx} className="badge badge-affected">{sys}</span>
                ))
              ) : (
                <span style={{ fontSize: 12.5, color: '#64748b' }}>None</span>
              )}
            </div>
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>RECOVERY TIMELINE</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {selectedIncident.timeline?.map((step, i) => (
              <div key={i} style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: 8, fontSize: 13 }}>
                <strong>Step {i + 1}:</strong> {step}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
