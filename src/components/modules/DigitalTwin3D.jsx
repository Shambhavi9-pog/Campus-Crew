import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Layers, Maximize2, Minimize2, Info, Users, Building2, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const STATUS_COLORS = {
  Operational: '#10b981',
  'Backup Power': '#f59e0b',
  Degraded: '#f97316',
  Offline: '#ef4444',
};

function AnimatedPart({ targetPos, children }) {
  const groupRef = useRef();
  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.lerp(new THREE.Vector3(...targetPos), Math.min(1, delta * 5));
  });
  return <group ref={groupRef}>{children}</group>;
}

function CampusModel({
  exploded,
  selectedId,
  onSelect,
  auditoriumCapacity,
  resourceStatusMap,
}) {
  const e = exploded ? 1 : 0;

  const getColor = (buildingId, fallback) => {
    const status = resourceStatusMap[buildingId];
    if (!status || status === 'Operational') return fallback;
    return STATUS_COLORS[status] || fallback;
  };

  // Compute dynamic seating tiers for the Auditorium based on capacity (200 - 1200)
  const seatRows = useMemo(() => {
    const count = Math.max(3, Math.min(10, Math.round(auditoriumCapacity / 120)));
    return Array.from({ length: count }, (_, i) => i);
  }, [auditoriumCapacity]);

  return (
    <group>
      {/* Campus Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[32, 24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} />
      </mesh>
      <gridHelper args={[32, 32, '#334155', '#1e293b']} position={[0, -0.02, 0]} />

      {/* MAIN ACADEMIC BLOCK (Explodable Foundation -> Ground -> Floor 1 -> Floor 2 -> Roof) */}
      <group position={[0, 0, 0]}>
        {/* Foundation */}
        <AnimatedPart targetPos={[0, 0.2 - e * 0.6, 0]}>
          <mesh
            onClick={(ev) => {
              ev.stopPropagation();
              onSelect({
                id: 'main_foundation',
                name: 'Main Block Foundation & Plinth',
                type: 'Structural Base',
                details: 'Reinforced concrete plinth & underground cable ducts.',
                status: 'Operational',
              });
            }}
          >
            <boxGeometry args={[7.4, 0.4, 3.8]} />
            <meshStandardMaterial
              color={selectedId === 'main_foundation' ? '#38bdf8' : '#475569'}
              roughness={0.8}
            />
          </mesh>
        </AnimatedPart>

        {/* Ground Floor */}
        <AnimatedPart targetPos={[0, 1.0 + e * 0.6, 0]}>
          <mesh
            onClick={(ev) => {
              ev.stopPropagation();
              onSelect({
                id: 'main_ground',
                name: 'Ground Floor — Admin & Exam Cell',
                type: 'Academic Floor',
                details: 'Principal Office, Placement Cell, and Lecture Halls LH-101 to LH-106.',
                status: resourceStatusMap.main_block || 'Operational',
              });
            }}
          >
            <boxGeometry args={[7, 1.1, 3.4]} />
            <meshStandardMaterial
              color={
                selectedId === 'main_ground'
                  ? '#38bdf8'
                  : getColor('main_block', '#3b82f6')
              }
              roughness={0.5}
            />
          </mesh>
        </AnimatedPart>

        {/* First Floor (CS & IS Wing) */}
        <AnimatedPart targetPos={[0, 2.2 + e * 1.9, 0]}>
          <mesh
            onClick={(ev) => {
              ev.stopPropagation();
              onSelect({
                id: 'cs_block',
                name: '1st Floor — CS & IS Wing (LH-201, LH-302, AI Lab)',
                type: 'Department Floor',
                details: 'Houses CSE & ISE classrooms, Microprocessor Lab, and Data Center.',
                status: resourceStatusMap.cs_block || 'Operational',
              });
            }}
          >
            <boxGeometry args={[7, 1.1, 3.4]} />
            <meshStandardMaterial
              color={
                selectedId === 'cs_block' ? '#38bdf8' : getColor('cs_block', '#6366f1')
              }
              roughness={0.45}
            />
          </mesh>
        </AnimatedPart>

        {/* Second Floor (ECE & Seminar) */}
        <AnimatedPart targetPos={[0, 3.4 + e * 3.2, 0]}>
          <mesh
            onClick={(ev) => {
              ev.stopPropagation();
              onSelect({
                id: 'ece_block',
                name: '2nd Floor — ECE & EEE Wing (EC-101, VLSI Lab)',
                type: 'Department Floor',
                details: 'Electronics, VLSI Design Lab, and Digital Signal Processing Hall.',
                status: resourceStatusMap.ece_block || 'Operational',
              });
            }}
          >
            <boxGeometry args={[7, 1.1, 3.4]} />
            <meshStandardMaterial
              color={
                selectedId === 'ece_block' ? '#38bdf8' : getColor('ece_block', '#8b5cf6')
              }
              roughness={0.45}
            />
          </mesh>
        </AnimatedPart>

        {/* Roof & Solar Array */}
        <AnimatedPart targetPos={[0, 4.2 + e * 4.5, 0]}>
          <mesh
            onClick={(ev) => {
              ev.stopPropagation();
              onSelect({
                id: 'main_roof',
                name: 'Main Block Roof & Solar Microgrid',
                type: 'Roof Structure',
                details: 'Weatherproof slab with 40kWp rooftop solar panels.',
                status: 'Operational',
              });
            }}
          >
            <boxGeometry args={[7.4, 0.35, 3.8]} />
            <meshStandardMaterial
              color={selectedId === 'main_roof' ? '#38bdf8' : '#0f172a'}
              metalness={0.4}
              roughness={0.4}
            />
          </mesh>
        </AnimatedPart>

        <Html position={[0, 5.1 + e * 4.6, 0]} center distanceFactor={16}>
          <div className="px-2.5 py-1 rounded-lg bg-slate-900/90 text-white text-[10px] font-semibold border border-slate-700 whitespace-nowrap shadow">
            Main Academic Block (Placeholder)
          </div>
        </Html>
      </group>

      {/* AUDITORIUM WITH CONFIGURABLE SEATING CAPACITY */}
      <AnimatedPart targetPos={[-7.2 - e * 1.4, 1.1, 1.2 + e * 0.6]}>
        <mesh
          onClick={(ev) => {
            ev.stopPropagation();
            onSelect({
              id: 'auditorium',
              name: 'UBDT Central Auditorium',
              type: 'Configurable Auditorium',
              details: `Configured seating capacity: ${auditoriumCapacity} seats. Supports hackathons, seminars & convocation.`,
              status: resourceStatusMap.auditorium || 'Operational',
            });
          }}
        >
          <boxGeometry args={[5.2, 2.2, 4.4]} />
          <meshStandardMaterial
            color={
              selectedId === 'auditorium' ? '#38bdf8' : getColor('auditorium', '#d97706')
            }
            transparent
            opacity={0.78}
            roughness={0.35}
          />
        </mesh>

        {/* Auditorium Roof (lifts up in exploded view to reveal configurable seating) */}
        <AnimatedPart targetPos={[0, 1.25 + e * 2.1, 0]}>
          <mesh>
            <boxGeometry args={[5.5, 0.25, 4.7]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
        </AnimatedPart>

        {/* Dynamic Tiered Seating Rows inside Auditorium */}
        {seatRows.map((rowIdx) => (
          <mesh
            key={rowIdx}
            position={[0, -0.7 + rowIdx * 0.14, -1.3 + rowIdx * 0.32]}
          >
            <boxGeometry args={[4.2, 0.1, 0.24]} />
            <meshStandardMaterial color="#fbbf24" />
          </mesh>
        ))}

        <Html position={[0, 2.1 + e * 2.2, 0]} center distanceFactor={16}>
          <div className="px-2.5 py-1 rounded-lg bg-amber-950/90 text-amber-200 text-[10px] font-semibold border border-amber-600/50 whitespace-nowrap">
            Auditorium ({auditoriumCapacity} Seats)
          </div>
        </Html>
      </AnimatedPart>

      {/* CENTRAL DIGITAL LIBRARY */}
      <AnimatedPart targetPos={[7.2 + e * 1.4, 1.0, -1.5 - e * 0.5]}>
        <mesh
          onClick={(ev) => {
            ev.stopPropagation();
            onSelect({
              id: 'library',
              name: 'Central Digital Library',
              type: 'Academic Resource',
              details: '300 reading seats, VTU e-resources, and reference archives.',
              status: resourceStatusMap.library || 'Operational',
            });
          }}
        >
          <boxGeometry args={[4.4, 2.0, 3.6]} />
          <meshStandardMaterial
            color={
              selectedId === 'library' ? '#38bdf8' : getColor('library', '#0d9488')
            }
            roughness={0.4}
          />
        </mesh>
        <Html position={[0, 1.5, 0]} center distanceFactor={16}>
          <div className="px-2 py-0.5 rounded bg-slate-900/90 text-teal-300 text-[10px] font-semibold border border-teal-700/50 whitespace-nowrap">
            Central Library
          </div>
        </Html>
      </AnimatedPart>

      {/* MECHANICAL & WORKSHOP BLOCK */}
      <AnimatedPart targetPos={[6.8 + e * 1.2, 0.85, 3.6 + e * 1.0]}>
        <mesh
          onClick={(ev) => {
            ev.stopPropagation();
            onSelect({
              id: 'mech_block',
              name: 'Mechanical & CAD/CAM Workshop Block',
              type: 'Workshop & Labs',
              details: 'ME-104, Thermodynamics Lab, and CNC Prototyping Bay.',
              status: resourceStatusMap.mech_block || 'Operational',
            });
          }}
        >
          <boxGeometry args={[4.8, 1.7, 3.2]} />
          <meshStandardMaterial
            color={
              selectedId === 'mech_block' ? '#38bdf8' : getColor('mech_block', '#4f46e5')
            }
            roughness={0.5}
          />
        </mesh>
        <Html position={[0, 1.3, 0]} center distanceFactor={16}>
          <div className="px-2 py-0.5 rounded bg-slate-900/90 text-indigo-300 text-[10px] font-semibold border border-indigo-700/50 whitespace-nowrap">
            Mech & Workshop
          </div>
        </Html>
      </AnimatedPart>

      {/* SUBSTATION & 250kVA GENERATOR / UPS BANK */}
      <AnimatedPart targetPos={[-6.8 - e * 1.2, 0.65, -4.2 - e * 1.0]}>
        <mesh
          onClick={(ev) => {
            ev.stopPropagation();
            onSelect({
              id: 'substation',
              name: '11kV Substation & 250kVA Generator/UPS Bank',
              type: 'Power Infrastructure',
              details: 'Primary BESCOM feeder & automatic N+1 diesel/UPS backup.',
              status: resourceStatusMap.substation || 'Operational',
            });
          }}
        >
          <boxGeometry args={[3.4, 1.3, 2.6]} />
          <meshStandardMaterial
            color={
              selectedId === 'substation' ? '#38bdf8' : getColor('substation', '#10b981')
            }
            roughness={0.4}
          />
        </mesh>
        <Html position={[0, 1.1, 0]} center distanceFactor={16}>
          <div className="px-2 py-0.5 rounded bg-slate-900/90 text-emerald-300 text-[10px] font-semibold border border-emerald-700/50 whitespace-nowrap">
            Substation & UPS
          </div>
        </Html>
      </AnimatedPart>
    </group>
  );
}

export default function DigitalTwin3D() {
  const { auditoriumCapacity, setAuditoriumCapacity, simulationState } = useApp();
  const [exploded, setExploded] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState({
    id: 'cs_block',
    name: '1st Floor — CS & IS Wing (LH-201, LH-302, AI Lab)',
    type: 'Department Floor',
    details: 'Click any building, floor, roof, foundation, or substation in the 3D scene to inspect.',
    status: 'Operational',
  });

  // Aggregate worst status per buildingId from live cascading simulation
  const resourceStatusMap = useMemo(() => {
    const priority = { Offline: 4, Degraded: 3, 'Backup Power': 2, Operational: 1 };
    const map = {};
    for (const r of simulationState.resources) {
      const cur = map[r.buildingId];
      if (!cur || priority[r.simStatus] > priority[cur]) {
        map[r.buildingId] = r.simStatus;
      }
    }
    return map;
  }, [simulationState.resources]);

  return (
    <div className="space-y-5">
      {/* Mandatory Placeholder Transparency Banner */}
      <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
          <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200">
            <strong>Conceptual Architectural Placeholder Model:</strong> This interactive 3D
            campus twin represents UBDTCE Davangere blocks conceptually until official CAD/BIM
            architectural blueprints are provided.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setExploded(false)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              !exploded
                ? 'bg-brand-600 text-white shadow'
                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
            }`}
          >
            <Minimize2 className="h-3.5 w-3.5" /> Assemble
          </button>
          <button
            onClick={() => setExploded(true)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              exploded
                ? 'bg-brand-600 text-white shadow'
                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
            }`}
          >
            <Maximize2 className="h-3.5 w-3.5" /> Explode Floors
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* 3D Viewport */}
        <div className="lg:col-span-8 glass-card rounded-2xl overflow-hidden relative h-[480px] sm:h-[560px] bg-slate-950">
          <Canvas camera={{ position: [13, 9, 14], fov: 45 }}>
            <color attach="background" args={['#020617']} />
            <ambientLight intensity={0.65} />
            <directionalLight position={[12, 18, 10]} intensity={1.2} />
            <pointLight position={[-10, 8, -8]} intensity={0.5} color="#38bdf8" />

            <CampusModel
              exploded={exploded}
              selectedId={selectedBuilding?.id}
              onSelect={setSelectedBuilding}
              auditoriumCapacity={auditoriumCapacity}
              resourceStatusMap={resourceStatusMap}
            />

            <OrbitControls enableDamping dampingFactor={0.07} maxPolarAngle={Math.PI / 2.05} />
          </Canvas>

          {/* Viewport Legend */}
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="px-3 py-1.5 rounded-xl bg-slate-900/85 backdrop-blur border border-slate-800 text-[11px] text-slate-300">
              Drag to 360° orbit • Scroll to zoom • Click any floor or building
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/85 backdrop-blur border border-slate-800 text-[11px] text-slate-300">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Operational
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> UPS
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Offline
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls & Inspector */}
        <div className="lg:col-span-4 space-y-5">
          {/* Auditorium Seating Configurator */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm flex items-center gap-2">
                <Users className="h-4 w-4 text-amber-500" /> Auditorium Seating Capacity
              </h3>
              <span className="font-mono font-bold text-sm text-amber-500">
                {auditoriumCapacity} Seats
              </span>
            </div>
            <input
              type="range"
              min={200}
              max={1200}
              step={50}
              value={auditoriumCapacity}
              onChange={(e) => setAuditoriumCapacity(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>200 (Seminar)</span>
              <span>650 (Standard)</span>
              <span>1200 (Convocation)</span>
            </div>
          </div>

          {/* Selected Building / Floor Inspector */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-brand-500 text-xs font-mono uppercase">
              <Building2 className="h-4 w-4" /> Building / Floor Inspector
            </div>
            <h4 className="font-display font-bold text-base">{selectedBuilding.name}</h4>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-xs font-semibold">
                {selectedBuilding.type}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  selectedBuilding.status === 'Operational'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : selectedBuilding.status === 'Backup Power'
                    ? 'bg-amber-500/15 text-amber-500'
                    : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                {selectedBuilding.status}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedBuilding.details}
            </p>
          </div>

          {/* Exploded Architecture Layers Summary */}
          <div className="glass-card rounded-2xl p-5 space-y-2.5">
            <h4 className="font-display font-bold text-sm flex items-center gap-2">
              <Layers className="h-4 w-4 text-brand-500" /> Structural Layers
            </h4>
            <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
              <li className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-brand-500" /> Roof & 40kWp Solar Array
              </li>
              <li className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-brand-500" /> 2nd Floor: ECE & EEE Wing
              </li>
              <li className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-brand-500" /> 1st Floor: CSE & ISE Wing
              </li>
              <li className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-brand-500" /> Ground Floor: Admin & Exam Cell
              </li>
              <li className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-brand-500" /> Foundation & Utility Ducts
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
