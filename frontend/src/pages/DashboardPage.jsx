import React from 'react';
import {
  Activity,
  AlertTriangle,
  Bus,
  Building2,
  Cpu,
  GraduationCap,
  Home,
  Layers,
  Monitor,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Users,
  Zap
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage({ state, onSimulate, onReset, onNavigate }) {
  const { institution, evaluation, departments, incidentHistory, activeScenario } = state;
  const s = evaluation.summary;

  const healthColor =
    s.healthScore >= 80 ? '#10b981' : s.healthScore >= 50 ? '#f59e0b' : '#ef4444';

  const utilizationData = [
    {
      name: 'Classrooms',
      available: s.availableClassrooms,
      total: s.totalClassrooms,
      pct: Math.round((s.availableClassrooms / s.totalClassrooms) * 100),
      color: '#0284c7'
    },
    {
      name: 'Laboratories',
      available: s.availableLabs,
      total: s.totalLabs,
      pct: Math.round((s.availableLabs / s.totalLabs) * 100),
      color: '#06b6d4'
    },
    {
      name: 'Faculty',
      available: s.availableFaculty,
      total: s.totalFaculty,
      pct: Math.round((s.availableFaculty / s.totalFaculty) * 100),
      color: '#2563eb'
    }
  ];

  const opStatuses = [
    { label: 'Electricity', value: s.electricityStatus, ok: s.electricityStatus === 'Operational' },
    { label: 'Generator', value: s.generatorStatus, ok: s.generatorStatus !== 'Failed' },
    { label: 'Internet', value: s.internetStatus, ok: s.internetStatus !== 'Failed' },
    { label: 'Water Supply', value: s.waterStatus, ok: s.waterStatus !== 'Failed' },
    { label: 'Classrooms', value: s.classroomStatus, ok: s.classroomStatus === 'Operational' },
    { label: 'Laboratories', value: s.labStatus, ok: s.labStatus === 'Operational' },
    { label: 'Transportation', value: s.transportStatus, ok: s.transportStatus === 'Operational' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Status Banner */}
      <div className={`alert-banner ${s.activeDisruptions > 0 ? 'alert-danger' : 'alert-success'}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {s.activeDisruptions > 0 ? <AlertTriangle size={20} /> : <ShieldCheck size={20} />}
          <div>
            <strong>
              {s.activeDisruptions > 0
                ? `ACTIVE DISRUPTION (${activeScenario.day} ${activeScenario.slot}): `
                : 'INSTITUTIONAL STATUS NOMINAL: '}
            </strong>
            {s.activeDisruptions > 0
              ? `${s.failedNodesCount} system(s) failed, ${s.affectedClassesCount} class(es) interrupted (${s.affectedStudentsCount} students impacted).`
              : 'All 17 Digital Twin nodes, 12 classrooms, 5 labs, and utilities are operational.'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-danger btn-sm"
            onClick={() =>
              onSimulate({
                scenarioId: 'power_failure',
                failedOrigins: ['MAIN_POWER'],
                day: 'Monday',
                slot: '10:00 - 11:00',
                affectedDept: 'CSE'
              })
            }
          >
            <Zap size={14} /> Demo: Power Failure
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => onReset('nominal')}>
            <RotateCcw size={14} /> Reset Nominal
          </button>
        </div>
      </div>

      {/* Institution Overview Strip */}
      <div className="card" style={{ padding: '14px 20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GraduationCap size={18} color="#0284c7" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>{institution.totalStudents} Students</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="#0284c7" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>{institution.totalFaculty} Faculty</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} color="#0284c7" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>{institution.departmentsCount} Departments</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} color="#0284c7" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>{institution.classroomsCount} Classrooms</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Monitor size={18} color="#0284c7" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>{institution.labsCount} Laboratories</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bus size={18} color="#0284c7" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>{institution.busesCount} College Buses</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Home size={18} color="#0284c7" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>{institution.hostelsCount} Hostel Blocks</span>
          </div>
        </div>
      </div>

      {/* A. Institutional Health + Operational KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card" style={{ borderLeft: `4px solid ${healthColor}` }}>
          <span className="kpi-label">Institutional Health Score</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span className="kpi-value" style={{ color: healthColor }}>{s.healthScore}</span>
            <span style={{ fontSize: 13, color: '#64748b', fontWeight: 700 }}>/ 100</span>
          </div>
          <div style={{ height: 6, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}>
            <div style={{ width: `${s.healthScore}%`, height: '100%', background: healthColor, transition: 'width 0.4s ease' }} />
          </div>
        </div>

        <div className="kpi-card kpi-protected">
          <span className="kpi-label">System Availability</span>
          <span className="kpi-value">{s.systemAvailabilityPct}%</span>
          <span className="kpi-meta">{17 - s.failedNodesCount} / 17 Twin Nodes Online</span>
        </div>

        <div className={`kpi-card ${s.activeDisruptions > 0 ? 'kpi-failed' : 'kpi-operational'}`}>
          <span className="kpi-label">Active Disruptions</span>
          <span className="kpi-value">{s.activeDisruptions}</span>
          <span className="kpi-meta">Severity: {s.severity}</span>
        </div>

        <div className={`kpi-card ${s.affectedClassesCount > 0 ? 'kpi-affected' : 'kpi-operational'}`}>
          <span className="kpi-label">Affected Classes</span>
          <span className="kpi-value">{s.affectedClassesCount}</span>
          <span className="kpi-meta">{activeScenario.day} • {activeScenario.slot}</span>
        </div>

        <div className={`kpi-card ${s.affectedStudentsCount > 0 ? 'kpi-affected' : ''}`}>
          <span className="kpi-label">Affected Students</span>
          <span className="kpi-value">{s.affectedStudentsCount}</span>
          <span className="kpi-meta">Out of {institution.totalStudents} total</span>
        </div>

        <div className="kpi-card kpi-operational">
          <span className="kpi-label">Available Classrooms</span>
          <span className="kpi-value">{s.availableClassrooms} / {s.totalClassrooms}</span>
          <span className="kpi-meta">Powered or backup-fed</span>
        </div>

        <div className="kpi-card kpi-protected">
          <span className="kpi-label">Available Laboratories</span>
          <span className="kpi-value">{s.availableLabs} / {s.totalLabs}</span>
          <span className="kpi-meta">Power &amp; Internet verified</span>
        </div>

        <div className="kpi-card kpi-operational">
          <span className="kpi-label">Faculty Availability</span>
          <span className="kpi-value">{s.availableFaculty} / {s.totalFaculty}</span>
          <span className="kpi-meta">Across 6 departments</span>
        </div>
      </div>

      {/* B. Operational Status & F. Resource Utilization */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><Activity size={18} color="#0284c7" /> Operational Status Matrix</div>
              <div className="card-subtitle">Live status of core campus infrastructure &amp; academic utilities</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            {opStatuses.map((item) => (
              <div
                key={item.label}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#f8fafc'
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600 }}>{item.label}</span>
                <StatusBadge
                  status={
                    item.value === 'Failed' || item.value === 'Unavailable' || item.value === 'Disrupted'
                      ? 'failed'
                      : item.value === 'Active' || item.value === 'Protected'
                      ? 'protected'
                      : 'operational'
                  }
                  customLabel={item.value}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><Cpu size={18} color="#0284c7" /> Resource Availability &amp; Utilization</div>
              <div className="card-subtitle">Percentage of classrooms, labs &amp; faculty currently available</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={utilizationData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#334155' }} />
                <Tooltip formatter={(val, _, props) => [`${val}% (${props.payload.available}/${props.payload.total})`, 'Available']} />
                <Bar dataKey="pct" radius={[6, 6, 0, 0]}>
                  {utilizationData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* C. Active Alerts & D. Department Status */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><ShieldAlert size={18} color="#dc2626" /> Active Alerts</div>
              <div className="card-subtitle">Current infrastructure &amp; academic failures</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate('recovery')}>
              Open Recovery Planner
            </button>
          </div>
          {evaluation.nodes.filter((n) => n.status === 'failed' || n.status === 'warning').length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: '#065f46', background: '#ecfdf5', borderRadius: 8, fontWeight: 600 }}>
              No active alerts. All systems operating within nominal parameters.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {evaluation.nodes
                .filter((n) => n.status === 'failed' || n.status === 'warning')
                .map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      borderLeft: `4px solid ${n.status === 'failed' ? '#ef4444' : '#f59e0b'}`,
                      background: n.status === 'failed' ? '#fef2f2' : '#fffbeb',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{n.name}</div>
                      <div style={{ fontSize: 12, color: '#475569' }}>{n.statusReason}</div>
                    </div>
                    <StatusBadge status={n.status} />
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><Layers size={18} color="#0284c7" /> Department Status (6 Departments)</div>
              <div className="card-subtitle">Real-time academic continuity across engineering branches</div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dept</th>
                  <th>Students</th>
                  <th>Faculty</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((d) => {
                  const deptImpacted =
                    (activeScenario.affectedDept === d.code && s.activeDisruptions > 0) ||
                    (d.code === 'CSE' && s.affectedClassesCount > 0);
                  return (
                    <tr key={d.id}>
                      <td>
                        <strong>{d.code}</strong>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{d.head}</div>
                      </td>
                      <td>{d.students}</td>
                      <td>{d.facultyCount}</td>
                      <td>
                        <StatusBadge
                          status={deptImpacted ? 'affected' : 'operational'}
                          customLabel={deptImpacted ? 'Impacted' : 'Operational'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* E. Recent Incidents */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Recent Incidents &amp; Recovery Actions</div>
            <div className="card-subtitle">Latest simulations and administrator recovery decisions</div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => onNavigate('history')}>
            View Full History
          </button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Incident ID</th>
                <th>Disruption</th>
                <th>Severity</th>
                <th>Affected Classes</th>
                <th>Recovery Plan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {incidentHistory.slice(0, 4).map((inc) => (
                <tr key={inc.id}>
                  <td className="mono" style={{ fontWeight: 700 }}>{inc.id}</td>
                  <td>{inc.disruptionType}</td>
                  <td>
                    <StatusBadge
                      status={inc.severity === 'Critical' ? 'failed' : inc.severity === 'Warning' ? 'affected' : 'operational'}
                      customLabel={inc.severity}
                    />
                  </td>
                  <td>{inc.affectedClasses}</td>
                  <td>{inc.recoveryPlan}</td>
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
    </div>
  );
}
