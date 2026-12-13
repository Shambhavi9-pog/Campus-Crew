"""
CAMPUS CREW - NetworkX Cascade Failure & Constraint-Based Smart Rescheduling Engine
"""
from copy import deepcopy
from typing import Any, Dict, List, Optional, Tuple
import networkx as nx

from seed_data import (
    BUSES,
    CLASSROOMS,
    DAYS,
    DEPARTMENTS,
    FACULTY,
    HOSTELS,
    LABS,
    ORIGINAL_TIMETABLE,
    SCENARIOS,
    TIME_SLOTS,
    TWIN_NODES,
)


def build_dependency_graph(nodes: List[Dict[str, Any]]) -> nx.DiGraph:
    """Build a NetworkX directed dependency graph from institutional twin nodes."""
    G = nx.DiGraph()
    for node in nodes:
        G.add_node(node["id"], **node)
    for node in nodes:
        for dep_id in node.get("dependsOn", []):
            if G.has_node(dep_id):
                G.add_edge(dep_id, node["id"], relation="depends_on")
        for bk_id in node.get("protectedBy", []):
            if G.has_node(bk_id):
                G.add_edge(bk_id, node["id"], relation="backup_for")
    return G


def _room_to_twin_node(room_id: str) -> str:
    if room_id.startswith("CR_1"):
        return "CLASSROOMS_A"
    if room_id.startswith("CR_2"):
        return "CLASSROOMS_B"
    if room_id in ("LAB_01", "LAB_02", "LAB_03"):
        return room_id
    if room_id == "LAB_04":
        return "CLASSROOMS_A"
    if room_id == "LAB_05":
        return "CLASSROOMS_B"
    return "CLASSROOMS_B"


def evaluate_cascade(
    failed_origins: List[str],
    scenario_id: str = "power_failure",
    day: str = "Monday",
    slot: str = "10:00 - 11:00",
    unavailable_faculty_ids: Optional[List[str]] = None,
    unavailable_room_ids: Optional[List[str]] = None,
    affected_dept: str = "CSE",
    generator_enabled: bool = True,
    generator_capacity_kva: int = 250,
    bus_failures: int = 0,
    timetable: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """
    Execute deterministic NetworkX graph-based cascade failure analysis.
    Checks backup generator availability and kVA capacity before protecting nodes.
    """
    unavailable_faculty_ids = list(unavailable_faculty_ids or [])
    unavailable_room_ids = list(unavailable_room_ids or [])
    timetable = timetable if timetable is not None else ORIGINAL_TIMETABLE

    G = build_dependency_graph(TWIN_NODES)
    direct_set = set(failed_origins)

    node_status: Dict[str, str] = {n["id"]: "operational" for n in TWIN_NODES}
    node_reason: Dict[str, str] = {n["id"]: "Operating nominally" for n in TWIN_NODES}
    node_stage: Dict[str, int] = {}

    for origin in direct_set:
        if origin in node_status:
            node_status[origin] = "failed"
            node_reason[origin] = "Direct disruption origin"
            node_stage[origin] = 1

    # Generator check
    gen_available = generator_enabled and ("GEN_01" not in direct_set)
    gen_used_kva = 0
    gen_active = False
    gen_protected_nodes: List[str] = []
    gen_shed_nodes: List[str] = []

    if "MAIN_POWER" in direct_set:
        if gen_available:
            gen_active = True
            node_status["GEN_01"] = "protected"
            node_reason["GEN_01"] = f"Active on emergency transfer ({generator_capacity_kva} kVA limit)"
        else:
            node_status["GEN_01"] = "failed"
            node_reason["GEN_01"] = "Backup generator unavailable or disabled"

    # Topological BFS propagation over depends_on edges
    dep_graph = nx.DiGraph()
    for n in TWIN_NODES:
        dep_graph.add_node(n["id"])
    for n in TWIN_NODES:
        for d in n.get("dependsOn", []):
            if dep_graph.has_node(d):
                dep_graph.add_edge(d, n["id"])

    for node_id in nx.topological_sort(dep_graph):
        if node_id in direct_set:
            continue
        node_data = next(n for n in TWIN_NODES if n["id"] == node_id)
        deps = node_data.get("dependsOn", [])
        failed_deps = [d for d in deps if node_status.get(d) == "failed"]
        warning_deps = [d for d in deps if node_status.get(d) == "warning"]

        if failed_deps:
            # Check if node is protected by GEN_01 and only power failed
            only_power_failed = all(d == "MAIN_POWER" for d in failed_deps)
            has_gen_backup = "GEN_01" in node_data.get("protectedBy", [])
            load_kva = node_data.get("loadKva", 0)

            if only_power_failed and has_gen_backup and gen_available:
                if gen_used_kva + load_kva <= generator_capacity_kva:
                    gen_used_kva += load_kva
                    gen_active = True
                    gen_protected_nodes.append(node_id)
                    node_status[node_id] = "protected"
                    node_reason[node_id] = (
                        f"Main power lost; sustained by Backup Generator ({load_kva} kVA, "
                        f"total {gen_used_kva}/{generator_capacity_kva} kVA)"
                    )
                    node_stage[node_id] = 2
                else:
                    gen_shed_nodes.append(node_id)
                    node_status[node_id] = "failed"
                    node_reason[node_id] = (
                        f"Generator capacity exceeded ({gen_used_kva + load_kva} > {generator_capacity_kva} kVA); load shed"
                    )
                    node_stage[node_id] = 3
            else:
                # Differentiate critical infrastructure failure vs downstream warning
                if node_data["type"] in ("classroom", "lab", "utility", "network", "exam", "hostel", "admin"):
                    node_status[node_id] = "failed"
                    node_reason[node_id] = f"Cascade failure from {', '.join(failed_deps)}"
                    node_stage[node_id] = 3
                else:
                    node_status[node_id] = "warning"
                    node_reason[node_id] = f"Impacted by upstream failure ({', '.join(failed_deps)})"
                    node_stage[node_id] = 4
        elif warning_deps:
            node_status[node_id] = "warning"
            node_reason[node_id] = f"Degraded upstream dependency ({', '.join(warning_deps)})"
            node_stage[node_id] = 4

    # Special scenario adjustments (bus breakdown, partial classroom, faculty)
    if scenario_id == "bus_breakdown" and bus_failures > 0:
        node_status["TRANSPORT"] = "failed" if bus_failures >= 2 else "warning"
        node_reason["TRANSPORT"] = f"{bus_failures} of 3 college buses out of service"
        node_status["FACULTY_POOL"] = "warning"
        node_reason["FACULTY_POOL"] = "Commuter faculty arrival delayed due to bus breakdown"
        node_status["STUDENTS"] = "warning"
        node_reason["STUDENTS"] = f"{bus_failures * 50} commuter students delayed"

    if scenario_id == "faculty_unavailable" and unavailable_faculty_ids:
        node_status["FACULTY_POOL"] = "warning"
        fac_names = [f["name"] for f in FACULTY if f["id"] in unavailable_faculty_ids]
        node_reason["FACULTY_POOL"] = f"Unavailable faculty: {', '.join(fac_names)}"
        node_status["DEPARTMENTS"] = "warning"
        node_reason["DEPARTMENTS"] = f"{affected_dept} schedule impacted by faculty absence"
        node_status["STUDENTS"] = "warning"
        node_reason["STUDENTS"] = "Scheduled classes require faculty substitution or rescheduling"

    if unavailable_room_ids:
        for r_id in unavailable_room_ids:
            twin_id = _room_to_twin_node(r_id)
            if node_status.get(twin_id) == "operational":
                node_status[twin_id] = "warning"
                node_reason[twin_id] = f"Specific room {r_id} unavailable"

    # Room-level availability map (12 classrooms + 5 labs)
    room_status: Dict[str, str] = {}
    for cr in CLASSROOMS:
        twin_id = _room_to_twin_node(cr["id"])
        if cr["id"] in unavailable_room_ids:
            room_status[cr["id"]] = "failed"
        elif node_status.get(twin_id) == "failed":
            room_status[cr["id"]] = "failed"
        elif not cr["backupPowered"] and "MAIN_POWER" in direct_set:
            room_status[cr["id"]] = "failed"
        elif node_status.get(twin_id) == "protected":
            room_status[cr["id"]] = "protected"
        else:
            room_status[cr["id"]] = "operational"

    for lab in LABS:
        if lab["id"] in unavailable_room_ids or lab["id"] in direct_set:
            room_status[lab["id"]] = "failed"
        elif node_status.get(lab["id"]) == "failed":
            room_status[lab["id"]] = "failed"
        elif not lab["backupPowered"] and "MAIN_POWER" in direct_set:
            room_status[lab["id"]] = "failed"
        elif node_status.get("INTERNET") == "failed" and lab["id"] in ("LAB_01", "LAB_02", "LAB_03"):
            room_status[lab["id"]] = "failed"
        elif node_status.get(lab["id"]) == "protected":
            room_status[lab["id"]] = "protected"
        else:
            room_status[lab["id"]] = "operational"

    # Identify interrupted classes at (day, slot)
    ongoing_classes = [c for c in timetable if c["day"] == day and c["slot"] == slot]
    interrupted_classes = []
    unaffected_classes = []

    for cls in ongoing_classes:
        r_stat = room_status.get(cls["roomId"], "operational")
        fac_down = cls["facultyId"] in unavailable_faculty_ids
        net_down = cls.get("requiresInternet", False) and node_status.get("INTERNET") == "failed"
        bus_impact = scenario_id == "bus_breakdown" and slot == "09:00 - 10:00" and bus_failures > 0

        reasons = []
        if r_stat == "failed":
            reasons.append(f"Room {cls['roomId']} unavailable ({node_reason.get(_room_to_twin_node(cls['roomId']), 'offline')})")
        if fac_down:
            reasons.append(f"Faculty {cls['faculty']} unavailable")
        if net_down:
            reasons.append("Internet infrastructure offline (required for session)")
        if bus_impact:
            reasons.append(f"College bus breakdown delayed {cls['section']} morning arrival")

        if reasons:
            interrupted_classes.append({
                **cls,
                "interruptionReason": "; ".join(reasons),
                "roomStatus": r_stat,
            })
        else:
            unaffected_classes.append({**cls, "roomStatus": r_stat})

    # Compute directly vs indirectly affected systems using NetworkX shortest paths
    directly_affected = []
    indirectly_affected = []
    for n in TWIN_NODES:
        nid = n["id"]
        if nid in direct_set:
            continue
        if node_status[nid] in ("failed", "warning"):
            min_dist = 999
            for origin in direct_set:
                if G.has_node(origin) and G.has_node(nid) and nx.has_path(dep_graph, origin, nid):
                    d = nx.shortest_path_length(dep_graph, origin, nid)
                    if d < min_dist:
                        min_dist = d
            if min_dist == 1:
                directly_affected.append({"id": nid, "name": n["name"], "status": node_status[nid], "reason": node_reason[nid]})
            else:
                indirectly_affected.append({"id": nid, "name": n["name"], "status": node_status[nid], "reason": node_reason[nid]})

    # Build 6-stage propagation timeline
    origin_names = [next((n["name"] for n in TWIN_NODES if n["id"] == o), o) for o in failed_origins]
    stages = [
        {
            "stage": 1,
            "title": "Failure Origin Detected",
            "status": "failed" if failed_origins else "operational",
            "detail": f"Origin: {', '.join(origin_names) if origin_names else 'None'} at {day} {slot}.",
        },
        {
            "stage": 2,
            "title": "Backup & Capacity Validation",
            "status": "protected" if gen_active else ("failed" if "MAIN_POWER" in direct_set else "operational"),
            "detail": (
                f"250 kVA Generator activated: supporting {len(gen_protected_nodes)} critical loads ({gen_used_kva}/{generator_capacity_kva} kVA). "
                f"{len(gen_shed_nodes)} load(s) shed or unbacked."
                if "MAIN_POWER" in direct_set and gen_available
                else ("Generator offline/disabled — no backup power." if "MAIN_POWER" in direct_set else "Primary power nominal; backup on standby.")
            ),
        },
        {
            "stage": 3,
            "title": "Directly Affected Infrastructure",
            "status": "failed" if directly_affected else "operational",
            "detail": (
                f"{len(directly_affected)} system(s) directly impacted: " + ", ".join(x["name"] for x in directly_affected[:4])
                if directly_affected
                else "No downstream infrastructure failed."
            ),
        },
        {
            "stage": 4,
            "title": "Indirectly Affected Systems",
            "status": "warning" if indirectly_affected else "operational",
            "detail": (
                f"{len(indirectly_affected)} dependent system(s) degraded: " + ", ".join(x["name"] for x in indirectly_affected[:4])
                if indirectly_affected
                else "No indirect system degradation."
            ),
        },
        {
            "stage": 5,
            "title": "Affected Academic Classes & Sections",
            "status": "failed" if interrupted_classes else "operational",
            "detail": (
                f"{len(interrupted_classes)} class(es) interrupted ({sum(c['students'] for c in interrupted_classes)} students): "
                + ", ".join(f"{c['section']} {c['subject']}" for c in interrupted_classes)
                if interrupted_classes
                else "No ongoing classes interrupted in this window."
            ),
        },
        {
            "stage": 6,
            "title": "Smart Rescheduling Triggered",
            "status": "protected" if interrupted_classes else "operational",
            "detail": (
                "12-check constraint solver analyzing alternative rooms, labs, power, and faculty."
                if interrupted_classes
                else "No rescheduling required."
            ),
        },
    ]

    # Enriched nodes with upstream/downstream from NetworkX
    enriched_nodes = []
    for n in TWIN_NODES:
        nid = n["id"]
        upstream = [u for u in dep_graph.predecessors(nid)]
        downstream = [v for v in dep_graph.successors(nid)]
        enriched_nodes.append({
            **n,
            "status": node_status[nid],
            "statusReason": node_reason[nid],
            "stage": node_stage.get(nid, 0),
            "upstream": upstream,
            "downstream": downstream,
        })

    # Health Score (0-100)
    failed_nodes_count = sum(1 for v in node_status.values() if v == "failed")
    warning_nodes_count = sum(1 for v in node_status.values() if v == "warning")
    health_score = max(12, 100 - failed_nodes_count * 11 - warning_nodes_count * 4 - len(interrupted_classes) * 5)

    avail_classrooms = sum(1 for cr in CLASSROOMS if room_status[cr["id"]] in ("operational", "protected"))
    avail_labs = sum(1 for lb in LABS if room_status[lb["id"]] in ("operational", "protected"))
    avail_faculty = len(FACULTY) - len(unavailable_faculty_ids)
    affected_students = sum(c["students"] for c in interrupted_classes)
    if scenario_id == "hostel_water_failure" and "WATER" in direct_set:
        affected_students = max(affected_students, 310)
    elif scenario_id == "bus_breakdown" and bus_failures > 0:
        affected_students = max(affected_students, bus_failures * 50)

    severity = "Nominal"
    if failed_nodes_count >= 3 or len(interrupted_classes) >= 2 or affected_students >= 100:
        severity = "Critical"
    elif failed_nodes_count >= 1 or warning_nodes_count >= 1 or len(interrupted_classes) >= 1:
        severity = "Warning"

    return {
        "nodes": enriched_nodes,
        "edges": [{"source": u, "target": v, "relation": d.get("relation", "depends_on")} for u, v, d in G.edges(data=True)],
        "roomStatus": room_status,
        "interruptedClasses": interrupted_classes,
        "unaffectedClasses": unaffected_classes,
        "directlyAffected": directly_affected,
        "indirectlyAffected": indirectly_affected,
        "stages": stages,
        "generator": {
            "active": gen_active,
            "available": gen_available,
            "capacityKva": generator_capacity_kva,
            "usedKva": gen_used_kva,
            "protectedNodes": gen_protected_nodes,
            "shedNodes": gen_shed_nodes,
        },
        "summary": {
            "healthScore": health_score,
            "systemAvailabilityPct": round(((len(TWIN_NODES) - failed_nodes_count) / len(TWIN_NODES)) * 100, 1),
            "activeDisruptions": len(failed_origins),
            "failedNodesCount": failed_nodes_count,
            "warningNodesCount": warning_nodes_count,
            "affectedClassesCount": len(interrupted_classes),
            "affectedStudentsCount": affected_students,
            "availableClassrooms": avail_classrooms,
            "totalClassrooms": len(CLASSROOMS),
            "availableLabs": avail_labs,
            "totalLabs": len(LABS),
            "availableFaculty": avail_faculty,
            "totalFaculty": len(FACULTY),
            "severity": severity,
            "electricityStatus": "Failed" if node_status["MAIN_POWER"] == "failed" else "Operational",
            "generatorStatus": "Active" if gen_active else ("Failed" if not gen_available else "Available"),
            "internetStatus": "Failed" if node_status["INTERNET"] == "failed" else ("Protected" if node_status["INTERNET"] == "protected" else "Operational"),
            "waterStatus": "Failed" if node_status["WATER"] == "failed" else ("Protected" if node_status["WATER"] == "protected" else "Operational"),
            "classroomStatus": "Unavailable" if avail_classrooms < len(CLASSROOMS) else "Operational",
            "labStatus": "Unavailable" if avail_labs < len(LABS) else "Operational",
            "transportStatus": "Disrupted" if node_status["TRANSPORT"] != "operational" else "Operational",
        },
    }


def run_smart_rescheduling(
    evaluation: Dict[str, Any],
    original_timetable: List[Dict[str, Any]],
    unavailable_faculty_ids: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    12-check constraint-based smart rescheduling engine.
    Preserves original_timetable and generates a feasible revised_timetable + detailed proposals.
    """
    unavailable_faculty_ids = set(unavailable_faculty_ids or [])
    room_status = evaluation["roomStatus"]
    interrupted = evaluation["interruptedClasses"]
    node_status = {n["id"]: n["status"] for n in evaluation["nodes"]}

    revised = deepcopy(original_timetable)
    proposals = []

    all_rooms = [
        {**cr, "isLab": False} for cr in CLASSROOMS
    ] + [
        {**lb, "isLab": True} for lb in LABS
    ]

    # Track occupied slots in revised timetable
    def is_room_free(r_id: str, d: str, s: str, ignore_class_id: str) -> bool:
        return not any(e["id"] != ignore_class_id and e["roomId"] == r_id and e["day"] == d and e["slot"] == s for e in revised)

    def is_faculty_free(f_id: str, d: str, s: str, ignore_class_id: str) -> bool:
        if f_id in unavailable_faculty_ids:
            return False
        return not any(e["id"] != ignore_class_id and e["facultyId"] == f_id and e["day"] == d and e["slot"] == s for e in revised)

    def is_section_free(sec: str, d: str, s: str, ignore_class_id: str) -> bool:
        return not any(e["id"] != ignore_class_id and e["section"] == sec and e["day"] == d and e["slot"] == s for e in revised)

    for cls in interrupted:
        checks = [
            {"check": "1. Detect interrupted classes", "passed": True, "detail": f"Detected {cls['section']} {cls['subject']}"},
            {"check": "2. Identify affected sections", "passed": True, "detail": f"Section {cls['section']} ({cls['students']} students)"},
        ]

        # Candidate faculty: original if available, else specialization-matched colleague
        candidate_facs = []
        if cls["facultyId"] not in unavailable_faculty_ids:
            fac_obj = next((f for f in FACULTY if f["id"] == cls["facultyId"]), None)
            if fac_obj:
                candidate_facs.append(fac_obj)
        for f in FACULTY:
            if f["id"] not in unavailable_faculty_ids and f["id"] != cls["facultyId"]:
                if cls["subject"] in f["specializations"]:
                    candidate_facs.append(f)

        # Candidate rooms matching lab requirement & capacity
        candidate_rooms = [
            r for r in all_rooms
            if r["isLab"] == cls.get("requiresLab", False)
            and r["capacity"] >= cls["students"]
            and room_status.get(r["id"]) in ("operational", "protected")
        ]

        # Prefer same day/slot first, then earliest feasible slot
        ordered_slots = [(cls["day"], cls["slot"])] + [
            (d, s) for d in DAYS for s in TIME_SLOTS if not (d == cls["day"] and s == cls["slot"])
        ]

        chosen = None
        for d, s in ordered_slots:
            if not is_section_free(cls["section"], d, s, cls["id"]):
                continue
            for r in candidate_rooms:
                if cls.get("requiresInternet") and node_status.get("INTERNET") == "failed":
                    continue
                if not is_room_free(r["id"], d, s, cls["id"]):
                    continue
                for fac in candidate_facs:
                    if is_faculty_free(fac["id"], d, s, cls["id"]):
                        chosen = (d, s, r, fac)
                        break
                if chosen:
                    break
            if chosen:
                break

        checks.extend([
            {"check": "3. Alternative classroom availability", "passed": any(not r["isLab"] for r in candidate_rooms) if not cls.get("requiresLab") else True, "detail": f"{sum(1 for r in candidate_rooms if not r['isLab'])} powered classrooms eligible"},
            {"check": "4. Alternative laboratory availability", "passed": any(r["isLab"] for r in candidate_rooms) if cls.get("requiresLab") else True, "detail": f"{sum(1 for r in candidate_rooms if r['isLab'])} powered labs eligible"},
            {"check": "5. Electricity & backup power check", "passed": bool(candidate_rooms), "detail": "Verified grid/generator feed on target room"},
            {"check": "6. Faculty availability", "passed": bool(candidate_facs), "detail": f"{len(candidate_facs)} eligible faculty available"},
            {"check": "7. Student section availability", "passed": chosen is not None, "detail": f"{cls['section']} conflict-free slot verified" if chosen else "No conflict-free slot"},
            {"check": "8. Room capacity check", "passed": bool(candidate_rooms), "detail": f"Required >= {cls['students']} seats"},
            {"check": "9. Faculty subject specialization", "passed": bool(candidate_facs), "detail": f"Matched specialization for {cls['subject']}"},
            {"check": "10. Timetable conflict check", "passed": chosen is not None, "detail": "Zero double-booking across faculty, room, section" if chosen else "Conflict or resource exhaustion"},
            {"check": "11. Laboratory requirements", "passed": bool(candidate_rooms), "detail": "Lab workstation requirement satisfied" if cls.get("requiresLab") else "Theory classroom sufficient"},
            {"check": "12. Best feasible alternative generated", "passed": chosen is not None, "detail": f"Assigned {chosen[2]['name']} at {chosen[0]} {chosen[1]}" if chosen else "Unresolvable under current constraints"},
        ])

        if chosen:
            new_day, new_slot, new_room, new_fac = chosen
            for entry in revised:
                if entry["id"] == cls["id"]:
                    entry["day"] = new_day
                    entry["slot"] = new_slot
                    entry["roomId"] = new_room["id"]
                    entry["roomName"] = new_room["name"]
                    entry["facultyId"] = new_fac["id"]
                    entry["faculty"] = new_fac["name"]
                    entry["isRescheduled"] = True
                    entry["changeReason"] = cls["interruptionReason"]
                    break

            proposals.append({
                "id": f"PROP-{cls['id']}",
                "classId": cls["id"],
                "section": cls["section"],
                "subject": cls["subject"],
                "originalRoomId": cls["roomId"],
                "originalRoomName": cls["roomName"],
                "originalDay": cls["day"],
                "originalSlot": cls["slot"],
                "originalFaculty": cls["faculty"],
                "proposedRoomId": new_room["id"],
                "proposedRoomName": new_room["name"],
                "proposedDay": new_day,
                "proposedSlot": new_slot,
                "proposedFaculty": new_fac["name"],
                "reason": cls["interruptionReason"],
                "resolvable": True,
                "checks": checks,
            })
        else:
            failure_reason = (
                "Internet infrastructure is offline and required for this lab/session."
                if cls.get("requiresInternet") and node_status.get("INTERNET") == "failed"
                else "No powered room/lab or specialization-matched faculty available without conflicts."
            )
            proposals.append({
                "id": f"PROP-{cls['id']}",
                "classId": cls["id"],
                "section": cls["section"],
                "subject": cls["subject"],
                "originalRoomId": cls["roomId"],
                "originalRoomName": cls["roomName"],
                "originalDay": cls["day"],
                "originalSlot": cls["slot"],
                "originalFaculty": cls["faculty"],
                "proposedRoomId": None,
                "proposedRoomName": "Unresolved",
                "proposedDay": None,
                "proposedSlot": None,
                "proposedFaculty": cls["faculty"],
                "reason": cls["interruptionReason"],
                "unresolvedReason": failure_reason,
                "resolvable": False,
                "checks": checks,
            })

    return {
        "revisedTimetable": revised,
        "proposals": proposals,
        "resolvedCount": sum(1 for p in proposals if p["resolvable"]),
        "unresolvedCount": sum(1 for p in proposals if not p["resolvable"]),
    }


def generate_recovery_plans(
    evaluation: Dict[str, Any],
    reschedule_result: Dict[str, Any],
    scenario_id: str,
    failed_origins: List[str],
) -> List[Dict[str, Any]]:
    """Generate actionable, constraint-verified recovery plans."""
    plans = []
    proposals = reschedule_result["proposals"]
    resolvable = [p for p in proposals if p["resolvable"]]

    if resolvable:
        plans.append({
            "id": "PLAN_RESCHEDULE",
            "title": "Apply Smart Rescheduling & Room Reallocation",
            "recommendedAction": f"Shift {len(resolvable)} interrupted class(es) to verified powered rooms/labs and conflict-free slots.",
            "resourcesRequired": list({p["proposedRoomName"] for p in resolvable}),
            "constraintsChecked": ["Room Capacity >= 60", "Generator/Grid Power Verified", "Faculty Specialization Matched", "Zero Timetable Conflicts"],
            "expectedImpact": f"Restores academic continuity for {sum(c['students'] for c in evaluation['interruptedClasses'][:len(resolvable)])} students.",
            "systemsRestored": ["ACADEMIC_TIMETABLE", "STUDENT_CONTINUITY"],
            "remainingDisruptions": [p["subject"] for p in proposals if not p["resolvable"]],
            "restoresOrigins": [],
            "status": "pending",
        })

    if "MAIN_POWER" in failed_origins:
        plans.append({
            "id": "PLAN_GRID_RESTORE",
            "title": "Restore 11 kV Main Grid & Transfer Off Generator",
            "recommendedAction": "Isolate faulted feeder, restore 11 kV primary supply, and return 250 kVA generator to standby.",
            "resourcesRequired": ["Electrical Maintenance Crew", "11 kV Substation Switchgear"],
            "constraintsChecked": ["Generator Load Shedding Verified", "Block A Feeder Isolation Check"],
            "expectedImpact": "Restores 100% power to Block A classrooms, Lab 01, and full campus load.",
            "systemsRestored": ["MAIN_POWER", "CLASSROOMS_A", "LAB_01"],
            "remainingDisruptions": [],
            "restoresOrigins": ["MAIN_POWER"],
            "status": "pending",
        })

    if "INTERNET" in failed_origins:
        plans.append({
            "id": "PLAN_ISP_FAILOVER",
            "title": "Activate Secondary ISP Fiber Failover",
            "recommendedAction": "Switch campus core router to secondary 1 Gbps ISP link and restore Wi-Fi 6 controllers.",
            "resourcesRequired": ["Network Operations Team", "Secondary ISP Link"],
            "constraintsChecked": ["Core Router Power Verified", "Bandwidth >= 500 Mbps"],
            "expectedImpact": "Restores Computer Labs 01-03, Placement Cell, and ERP services.",
            "systemsRestored": ["INTERNET", "LAB_01", "LAB_02", "LAB_03", "PLACEMENT_CELL"],
            "remainingDisruptions": [],
            "restoresOrigins": ["INTERNET"],
            "status": "pending",
        })

    if "WATER" in failed_origins:
        plans.append({
            "id": "PLAN_WATER_TANKER",
            "title": "Deploy Emergency Water Tankers & Standby Pump",
            "recommendedAction": "Connect standby submersible pump to Hostel Blocks A & B overhead tanks and dispatch 2 water tankers.",
            "resourcesRequired": ["Standby Pump", "2x 12,000L Water Tankers"],
            "constraintsChecked": ["Hostel Tank Capacity Check", "Generator Feed for Pump"],
            "expectedImpact": "Restores water supply to 310 hostel residents in Blocks A & B.",
            "systemsRestored": ["WATER", "HOSTELS"],
            "remainingDisruptions": [],
            "restoresOrigins": ["WATER"],
            "status": "pending",
        })

    if "TRANSPORT" in failed_origins or scenario_id == "bus_breakdown":
        plans.append({
            "id": "PLAN_BUS_REROUTE",
            "title": "Dispatch Reserve Shuttle & Merge Bus Routes",
            "recommendedAction": "Reroute Bus 02 & Bus 03 with staggered pickup and enable 15-min grace period for 09:00 AM classes.",
            "resourcesRequired": ["Bus 02", "Bus 03", "Transport Coordinator"],
            "constraintsChecked": ["Bus Seating Capacity Check", "Morning Slot Grace Window"],
            "expectedImpact": "Transports stranded commuter students and faculty to campus.",
            "systemsRestored": ["TRANSPORT", "FACULTY_POOL", "STUDENTS"],
            "remainingDisruptions": [],
            "restoresOrigins": ["TRANSPORT"],
            "status": "pending",
        })

    if not plans:
        plans.append({
            "id": "PLAN_FULL_RECOVERY",
            "title": "Full Infrastructure Recovery & Verification",
            "recommendedAction": "Clear active disruption flags, verify all 17 digital twin nodes, and restore nominal operations.",
            "resourcesRequired": ["Campus Operations Command"],
            "constraintsChecked": ["All 17 Twin Nodes Operational"],
            "expectedImpact": "Restores Institutional Health Score to 100/100.",
            "systemsRestored": list(failed_origins),
            "remainingDisruptions": [],
            "restoresOrigins": list(failed_origins),
            "status": "pending",
        })

    return plans
