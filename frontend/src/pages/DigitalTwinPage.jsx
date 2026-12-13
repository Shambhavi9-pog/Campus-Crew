import React, { useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Network, Play, ArrowUpRight, ArrowDownRight, Info } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

const NODE_COLORS = {
  operational: { bg: '#ecfdf5', border: '#10b981', text: '#065f46' },
  protected: { bg: '#e0f2fe', border: '#0284c7', text: '#075985' },
  warning: { bg: '#fffbeb', border: '#f59e0b', text: '#92400e' },
  failed: { bg: '#fef2f2', border: '#ef4444', text: '#991b1b' }
};

export default function DigitalTwinPage({ state }) {
  const { nodes: twinNodes = [], edges: twinEdges = [] } = state.evaluation;
  const [selectedNodeId, setSelectedNodeId] = useState(twinNodes[0]?.id || 'MAIN_POWER');
  const [animatePropagation, setAnimatePropagation] = useState(true);

  const selectedNode = twinNodes.find((n) => n.id === selectedNodeId) || twinNodes[0];

  const { rfNodes, rfEdges } = useMemo(() => {
    const mappedNodes = twinNodes.map((n) => {
      const st = NODE_COLORS[n.status] || NODE_COLORS.operational;
      const isSelected = n.id === selectedNodeId;
      return {
        id: n.id,
        position: n.pos || { x: 100, y: 100 },
        data: {
          label: (
            <div style={{ textAlign: 'left', fontSize: 11.5 }}>
              <div style={{ fontWeight: 800, color: st.text }}>{n.name}</div>
              <div style={{ fontSize: 10, color: '#475569', marginTop: 2 }}>
                {n.category} • <strong>{n.status.toUpperCase()}</strong>
              </div>
            </div>
          )
        },
        style: {
          background: st.bg,
          border: `${isSelected ? 3 : 2}px solid ${isSelected ? '#0f172a' : st.border}`,
          borderRadius: 10,
          padding: '8px 12px',
          width: 190,
          cursor: 'pointer',
          boxShadow: isSelected ? '0 0 0 4px rgba(2, 132, 199, 0.25)' : '0 2px 6px rgba(15, 23, 42, 0.08)'
        }
      };
    });

    const mappedEdges = twinEdges.map((e, idx) => {
      const src = twinNodes.find((n) => n.id === e.source);
      const tgt = twinNodes.find((n) => n.id === e.target);
      const isBackup = e.relation === 'backup_for';
      const isFailedFlow = !isBackup && (src?.status === 'failed' || tgt?.status === 'failed');
      const isProtectedFlow = isBackup && tgt?.status === 'protected';

      const stroke = isBackup
        ? isProtectedFlow
          ? '#0284c7'
          : '#94a3b8'
        : isFailedFlow
        ? '#ef4444'
        : '#64748b';

      return {
        id: `e-${idx}-${e.source}-${e.target}`,
        source: e.source,
        target: e.target,
        animated: animatePropagation && (isFailedFlow || isProtectedFlow),
        style: {
          stroke,
          strokeWidth: isFailedFlow || isProtectedFlow ? 2.5 : 1.5,
          strokeDasharray: isBackup ? '5 5' : undefined
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: stroke }
      };
    });

    return { rfNodes: mappedNodes, rfEdges: mappedEdges };
  }, [twinNodes, twinEdges, selectedNodeId, animatePropagation]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <div className="card-title"><Network size={18} color="#0284c7" /> Institutional Digital Twin Dependency Graph</div>
            <div className="card-subtitle">
              Interactive NetworkX-backed twin of 17 institutional systems. Click any node to inspect upstream/downstream dependencies.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              className={`btn btn-sm ${animatePropagation ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setAnimatePropagation(!animatePropagation)}
            >
              <Play size={14} /> {animatePropagation ? 'Propagation Animated' : 'Animation Paused'}
            </button>
          </div>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 12, fontSize: 12, fontWeight: 600 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: '#10b981', display: 'inline-block' }} /> Operational
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: '#0284c7', display: 'inline-block' }} /> Generator Protected
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: '#f59e0b', display: 'inline-block' }} /> Warning / Degraded
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: '#ef4444', display: 'inline-block' }} /> Failed
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)', gap: 16 }}>
          <div style={{ height: 560, border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden', background: '#f8fafc' }}>
            <ReactFlow
              nodes={rfNodes}
              edges={rfEdges}
              onNodeClick={(_, node) => setSelectedNodeId(node.id)}
              fitView
              attributionPosition="bottom-left"
            >
              <Background color="#cbd5e1" gap={18} />
              <Controls />
              <MiniMap nodeStrokeWidth={3} zoomable pannable />
            </ReactFlow>
          </div>

          {/* Node Details Panel */}
          {selectedNode && (
            <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#ffffff', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                  {selectedNode.category}
                </div>
                <div style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                  {selectedNode.name}
                </div>
                <div style={{ marginTop: 8 }}>
                  <StatusBadge status={selectedNode.status} />
                </div>
              </div>

              <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', fontSize: 12.5, color: '#334155' }}>
                <div style={{ fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Info size={14} color="#0284c7" /> Status Detail
                </div>
                {selectedNode.statusReason}
              </div>

              <div style={{ fontSize: 12.5, color: '#475569' }}>
                <strong>Capacity:</strong> {selectedNode.capacity} {selectedNode.unit}
                <div style={{ marginTop: 4 }}>{selectedNode.description}</div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ArrowUpRight size={14} color="#2563eb" /> Upstream Dependencies ({selectedNode.upstream?.length || 0})
                </div>
                {selectedNode.upstream?.length ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedNode.upstream.map((uid) => {
                      const u = twinNodes.find((x) => x.id === uid);
                      return (
                        <button
                          key={uid}
                          onClick={() => setSelectedNodeId(uid)}
                          className="badge badge-navy"
                          style={{ cursor: 'pointer', border: 'none' }}
                        >
                          {u?.name || uid}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>Root infrastructure node (no upstream)</span>
                )}
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ArrowDownRight size={14} color="#dc2626" /> Downstream Dependents ({selectedNode.downstream?.length || 0})
                </div>
                {selectedNode.downstream?.length ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedNode.downstream.map((did) => {
                      const d = twinNodes.find((x) => x.id === did);
                      return (
                        <button
                          key={did}
                          onClick={() => setSelectedNodeId(did)}
                          className="badge"
                          style={{ cursor: 'pointer', border: '1px solid #cbd5e1', background: '#f1f5f9', color: '#0f172a' }}
                        >
                          {d?.name || did}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>Leaf node</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
