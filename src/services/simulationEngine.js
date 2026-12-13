const AI_API_URL = import.meta.env.VITE_AI_API_URL || '/api';

/**
 * Evaluates cascading infrastructure & academic impact across campus resources.
 * Scenarios supported:
 *  - power_failure: BESCOM 11kV Grid Substation fails
 *  - ups_failure: 250kVA Diesel Gen & UPS Bank fails
 *  - classroom_disruption: LH-201 / LH-302 disrupted
 *  - lab_disruption: CS Microprocessor & AI Lab or ME-104 disrupted
 *  - faculty_unavailability: Mass faculty absence / strike
 */
export function runCascadingSimulation({
  campusResources,
  timetables,
  faultedIds = [],
  upsActive = true,
  facultyUnavailableCount = 0,
}) {
  const faultSet = new Set(faultedIds);
  const gridDown = faultSet.has('res_grid');
  const upsDown = faultSet.has('res_ups') || !upsActive;

  const evaluated = campusResources.map((res) => {
    // Direct fault
    if (faultSet.has(res.id)) {
      return {
        ...res,
        simStatus: 'Offline',
        impactReason: 'Direct fault / disruption triggered',
      };
    }

    // Check dependencies
    const deps = res.dependsOn || [];
    const dependsOnGrid = deps.includes('res_grid');
    const dependsOnUps = deps.includes('res_ups');
    const dependsOnServer = deps.includes('res_server');

    // If server is down (either direct or no power/ups)
    const serverNoPower = gridDown && upsDown;
    const serverDown = faultSet.has('res_server') || serverNoPower;

    if (dependsOnGrid && gridDown) {
      if (dependsOnUps && !upsDown) {
        if (dependsOnServer && serverDown) {
          return {
            ...res,
            simStatus: 'Degraded',
            impactReason: 'Running on UPS backup, but Data Center/Network offline',
          };
        }
        return {
          ...res,
          simStatus: 'Backup Power',
          impactReason: 'Grid offline — sustained by 250kVA Generator & UPS Bank',
        };
      }
      return {
        ...res,
        simStatus: 'Offline',
        impactReason: 'Grid power lost and no UPS/Generator backup path',
      };
    }

    if (dependsOnServer && serverDown) {
      return {
        ...res,
        simStatus: 'Degraded',
        impactReason: 'Campus Data Center & Wi-Fi Core offline',
      };
    }

    return {
      ...res,
      simStatus: 'Operational',
      impactReason: 'Normal operation',
    };
  });

  const offlineCount = evaluated.filter((r) => r.simStatus === 'Offline').length;
  const degradedCount = evaluated.filter((r) => r.simStatus === 'Degraded').length;
  const backupCount = evaluated.filter((r) => r.simStatus === 'Backup Power').length;

  const impactedRoomIds = new Set(
    evaluated.filter((r) => r.simStatus === 'Offline' || r.simStatus === 'Degraded').map((r) => r.id)
  );

  const affectedClasses = timetables.filter((t) => impactedRoomIds.has(t.roomId));

  // Build recovery recommendations
  const recommendations = [];
  if (gridDown && upsDown) {
    recommendations.push({
      priority: 'P1',
      action: 'Engage manual Diesel Generator bypass & restore 250kVA UPS Bank immediately',
      target: 'Main Substation & UPS Bank',
      estimatedRecoveryMins: 8,
    });
  } else if (gridDown && !upsDown) {
    recommendations.push({
      priority: 'P1',
      action: 'Monitor UPS fuel reserves (est. 4.5 hrs runtime) and shed non-essential Auditorium HVAC load',
      target: '250kVA Diesel Gen & UPS Bank',
      estimatedRecoveryMins: 15,
    });
  }

  if (faultSet.has('room_lab_cs1') || faultSet.has('room_me104')) {
    recommendations.push({
      priority: 'P2',
      action: 'Relocate scheduled lab batches to Central Digital Library workstations or reschedule via AI Engine',
      target: 'Academic Labs',
      estimatedRecoveryMins: 20,
    });
  }

  if (faultSet.has('room_lh201') || faultSet.has('room_lh302')) {
    recommendations.push({
      priority: 'P2',
      action: 'Shift impacted lecture sections to UBDT Central Auditorium (configurable partition) or free rooms',
      target: 'Lecture Halls',
      estimatedRecoveryMins: 12,
    });
  }

  if (facultyUnavailableCount > 0) {
    recommendations.push({
      priority: 'P2',
      action: `Trigger AI Timetable Rescheduler for ${facultyUnavailableCount} unavailable faculty member(s) using cross-department substitutes`,
      target: 'Faculty & Timetables',
      estimatedRecoveryMins: 10,
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      priority: 'P3',
      action: 'All campus systems nominal. Maintain N+1 UPS readiness and periodic substation telemetry checks.',
      target: 'All Campus Blocks',
      estimatedRecoveryMins: 0,
    });
  }

  const totalCapacity = evaluated.reduce((acc, r) => acc + (r.type === 'classroom' || r.type === 'lab' || r.type === 'auditorium' ? r.capacity : 0), 0);
  const lostCapacity = evaluated
    .filter((r) => r.simStatus === 'Offline')
    .reduce((acc, r) => acc + (r.type === 'classroom' || r.type === 'lab' || r.type === 'auditorium' ? r.capacity : 0), 0);

  return {
    resources: evaluated,
    summary: {
      totalResources: evaluated.length,
      operational: evaluated.length - offlineCount - degradedCount - backupCount,
      backupPower: backupCount,
      degraded: degradedCount,
      offline: offlineCount,
      affectedClassesCount: affectedClasses.length + facultyUnavailableCount * 2,
      capacityLossPct: totalCapacity ? Math.round((lostCapacity / totalCapacity) * 100) : 0,
    },
    affectedClasses,
    recommendations,
  };
}

export async function fetchAiRecoveryPlan(activeFaults, impactedResources) {
  try {
    const resp = await fetch(`${AI_API_URL}/ai/recovery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeFaults, impactedResources }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.source === 'gemini-api' && Array.isArray(data.recommendations)) {
        return { source: 'gemini-api', recommendations: data.recommendations };
      }
    }
  } catch {
    // Fallback handled by caller
  }
  return null;
}
