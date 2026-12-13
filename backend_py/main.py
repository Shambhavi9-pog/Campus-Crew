"""
CAMPUS CREW - FastAPI Backend Server
Provides REST APIs for the Institutional Digital Twin, NetworkX Cascade Simulation,
Smart Rescheduling, Recovery Planning, and Persistent Incident History.
"""
from datetime import datetime
import json
import os
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from engine import evaluate_cascade, generate_recovery_plans, run_smart_rescheduling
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
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STORE_PATH = os.path.join(BASE_DIR, "store.json")

app = FastAPI(title="CAMPUS CREW API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SimulateRequest(BaseModel):
    scenarioId: str = "power_failure"
    failedOrigins: List[str] = ["MAIN_POWER"]
    day: str = "Monday"
    slot: str = "10:00 - 11:00"
    affectedDept: str = "CSE"
    unavailableFacultyIds: List[str] = []
    unavailableRoomIds: List[str] = []
    busFailures: int = 0


class SettingsRequest(BaseModel):
    generatorEnabled: bool = True
    generatorCapacityKva: int = 250
    autoTriggerRescheduling: bool = True


def _build_initial_store() -> Dict[str, Any]:
    settings = {
        "generatorEnabled": True,
        "generatorCapacityKva": 250,
        "autoTriggerRescheduling": True,
    }
    eval_res = evaluate_cascade(
        failed_origins=["MAIN_POWER"],
        scenario_id="power_failure",
        day="Monday",
        slot="10:00 - 11:00",
        generator_enabled=settings["generatorEnabled"],
        generator_capacity_kva=settings["generatorCapacityKva"],
    )
    resched = run_smart_rescheduling(eval_res, ORIGINAL_TIMETABLE)
    plans = generate_recovery_plans(eval_res, resched, "power_failure", ["MAIN_POWER"])

    return {
        "settings": settings,
        "activeScenario": {
            "scenarioId": "power_failure",
            "failedOrigins": ["MAIN_POWER"],
            "day": "Monday",
            "slot": "10:00 - 11:00",
            "affectedDept": "CSE",
            "unavailableFacultyIds": [],
            "unavailableRoomIds": [],
            "busFailures": 0,
        },
        "evaluation": eval_res,
        "revisedTimetable": resched["revisedTimetable"],
        "proposals": resched["proposals"],
        "recoveryPlans": plans,
        "selectedPlanId": plans[0]["id"] if plans else None,
        "incidentHistory": [
            {
                "id": "INC-2026-001",
                "timestamp": datetime.now().isoformat(timespec="seconds"),
                "disruptionType": "Power Supply Failure",
                "failureOrigin": "Main Electricity Supply",
                "affectedSystems": [x["name"] for x in eval_res["directlyAffected"] + eval_res["indirectlyAffected"]],
                "severity": eval_res["summary"]["severity"],
                "affectedClasses": eval_res["summary"]["affectedClassesCount"],
                "affectedStudents": eval_res["summary"]["affectedStudentsCount"],
                "recoveryPlan": plans[0]["title"] if plans else "Pending",
                "approvalStatus": "Pending Review",
                "resolutionStatus": "Active Disruption",
                "timeline": [
                    f"Detected Main Electricity Supply failure at Monday 10:00 - 11:00",
                    "250 kVA Backup Generator activated for Block B & critical systems",
                    f"Smart Rescheduling generated {resched['resolvedCount']} feasible alternative(s)",
                ],
            }
        ],
    }


def load_store() -> Dict[str, Any]:
    if not os.path.exists(STORE_PATH):
        store = _build_initial_store()
        save_store(store)
        return store
    try:
        with open(STORE_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        store = _build_initial_store()
        save_store(store)
        return store


def save_store(store: Dict[str, Any]) -> None:
    with open(STORE_PATH, "w", encoding="utf-8") as f:
        json.dump(store, f, indent=2)


def _format_response(store: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "institution": {
            "name": "CAMPUS CREW Engineering Institute",
            "totalStudents": 500,
            "totalFaculty": 30,
            "departmentsCount": 6,
            "classroomsCount": 12,
            "labsCount": 5,
            "busesCount": 3,
            "hostelsCount": 2,
        },
        "departments": DEPARTMENTS,
        "faculty": FACULTY,
        "classrooms": CLASSROOMS,
        "labs": LABS,
        "buses": BUSES,
        "hostels": HOSTELS,
        "days": DAYS,
        "timeSlots": TIME_SLOTS,
        "scenarios": SCENARIOS,
        "originalTimetable": ORIGINAL_TIMETABLE,
        **store,
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok", "engine": "FastAPI + NetworkX"}


@app.get("/api/state")
def get_state():
    store = load_store()
    return _format_response(store)


@app.post("/api/simulate")
def simulate_disruption(req: SimulateRequest):
    store = load_store()
    settings = store["settings"]

    eval_res = evaluate_cascade(
        failed_origins=req.failedOrigins,
        scenario_id=req.scenarioId,
        day=req.day,
        slot=req.slot,
        unavailable_faculty_ids=req.unavailableFacultyIds,
        unavailable_room_ids=req.unavailableRoomIds,
        affected_dept=req.affectedDept,
        generator_enabled=settings["generatorEnabled"],
        generator_capacity_kva=settings["generatorCapacityKva"],
        bus_failures=req.busFailures,
    )

    resched = run_smart_rescheduling(
        eval_res,
        ORIGINAL_TIMETABLE,
        unavailable_faculty_ids=req.unavailableFacultyIds,
    )
    plans = generate_recovery_plans(eval_res, resched, req.scenarioId, req.failedOrigins)

    scenario_meta = next((s for s in SCENARIOS if s["id"] == req.scenarioId), None)
    disruption_title = scenario_meta["title"] if scenario_meta else req.scenarioId

    inc_id = f"INC-2026-{len(store['incidentHistory']) + 1:03d}"
    store["activeScenario"] = req.model_dump()
    store["evaluation"] = eval_res
    store["revisedTimetable"] = resched["revisedTimetable"]
    store["proposals"] = resched["proposals"]
    store["recoveryPlans"] = plans
    store["selectedPlanId"] = plans[0]["id"] if plans else None

    store["incidentHistory"].insert(0, {
        "id": inc_id,
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "disruptionType": disruption_title,
        "failureOrigin": ", ".join(req.failedOrigins),
        "affectedSystems": [x["name"] for x in eval_res["directlyAffected"] + eval_res["indirectlyAffected"]],
        "severity": eval_res["summary"]["severity"],
        "affectedClasses": eval_res["summary"]["affectedClassesCount"],
        "affectedStudents": eval_res["summary"]["affectedStudentsCount"],
        "recoveryPlan": plans[0]["title"] if plans else "None",
        "approvalStatus": "Pending Review",
        "resolutionStatus": "Active Disruption" if req.failedOrigins else "Nominal",
        "timeline": [
            f"Simulated {disruption_title} at {req.day} {req.slot}",
            f"NetworkX cascade identified {len(eval_res['directlyAffected'])} direct & {len(eval_res['indirectlyAffected'])} indirect impacts",
            f"Smart Rescheduling resolved {resched['resolvedCount']}/{len(resched['proposals'])} interrupted class(es)",
        ],
    })

    save_store(store)
    return _format_response(store)


@app.post("/api/recovery/{plan_id}/select")
def select_recovery_plan(plan_id: str):
    store = load_store()
    plan = next((p for p in store["recoveryPlans"] if p["id"] == plan_id), None)
    if not plan:
        raise HTTPException(status_code=404, detail="Recovery plan not found")
    store["selectedPlanId"] = plan_id
    for p in store["recoveryPlans"]:
        if p["status"] == "selected":
            p["status"] = "pending"
    if plan["status"] == "pending":
        plan["status"] = "selected"
    save_store(store)
    return _format_response(store)


@app.post("/api/recovery/{plan_id}/approve")
def approve_recovery_plan(plan_id: str):
    store = load_store()
    plan = next((p for p in store["recoveryPlans"] if p["id"] == plan_id), None)
    if not plan:
        raise HTTPException(status_code=404, detail="Recovery plan not found")
    plan["status"] = "approved"
    store["selectedPlanId"] = plan_id
    if store["incidentHistory"]:
        store["incidentHistory"][0]["recoveryPlan"] = plan["title"]
        store["incidentHistory"][0]["approvalStatus"] = "Approved"
    save_store(store)
    return _format_response(store)


@app.post("/api/recovery/{plan_id}/apply")
def apply_recovery_plan(plan_id: str):
    store = load_store()
    plan = next((p for p in store["recoveryPlans"] if p["id"] == plan_id), None)
    if not plan:
        raise HTTPException(status_code=404, detail="Recovery plan not found")
    if plan["status"] != "approved":
        raise HTTPException(status_code=400, detail="Plan must be approved before applying recovery")

    plan["status"] = "applied"
    restores = set(plan.get("restoresOrigins", []))
    active = store["activeScenario"]

    # Update failed origins if this plan restores infrastructure
    if restores:
        remaining_origins = [o for o in active["failedOrigins"] if o not in restores]
        active["failedOrigins"] = remaining_origins
        if "TRANSPORT" in restores:
            active["busFailures"] = 0

        settings = store["settings"]
        eval_res = evaluate_cascade(
            failed_origins=remaining_origins,
            scenario_id=active["scenarioId"],
            day=active["day"],
            slot=active["slot"],
            unavailable_faculty_ids=active["unavailableFacultyIds"],
            unavailable_room_ids=active["unavailableRoomIds"],
            affected_dept=active["affectedDept"],
            generator_enabled=settings["generatorEnabled"],
            generator_capacity_kva=settings["generatorCapacityKva"],
            bus_failures=active["busFailures"],
            timetable=store["revisedTimetable"],
        )
        store["evaluation"] = eval_res
    else:
        # Academic rescheduling plan applied: re-evaluate against revisedTimetable
        settings = store["settings"]
        eval_res = evaluate_cascade(
            failed_origins=active["failedOrigins"],
            scenario_id=active["scenarioId"],
            day=active["day"],
            slot=active["slot"],
            unavailable_faculty_ids=active["unavailableFacultyIds"],
            unavailable_room_ids=active["unavailableRoomIds"],
            affected_dept=active["affectedDept"],
            generator_enabled=settings["generatorEnabled"],
            generator_capacity_kva=settings["generatorCapacityKva"],
            bus_failures=active["busFailures"],
            timetable=store["revisedTimetable"],
        )
        store["evaluation"] = eval_res

    if store["incidentHistory"]:
        inc = store["incidentHistory"][0]
        inc["approvalStatus"] = "Approved"
        inc["resolutionStatus"] = "Resolved" if not active["failedOrigins"] or store["evaluation"]["summary"]["affectedClassesCount"] == 0 else "Partially Mitigated"
        inc["timeline"].append(f"Applied recovery plan: {plan['title']} at {datetime.now().strftime('%H:%M:%S')}")

    save_store(store)
    return _format_response(store)


@app.post("/api/reset")
def reset_system(mode: str = "nominal"):
    store = load_store()
    if mode == "demo":
        store = _build_initial_store()
    else:
        settings = store["settings"]
        eval_res = evaluate_cascade(
            failed_origins=[],
            scenario_id="nominal",
            day="Monday",
            slot="10:00 - 11:00",
            generator_enabled=settings["generatorEnabled"],
            generator_capacity_kva=settings["generatorCapacityKva"],
        )
        store["activeScenario"] = {
            "scenarioId": "nominal",
            "failedOrigins": [],
            "day": "Monday",
            "slot": "10:00 - 11:00",
            "affectedDept": "CSE",
            "unavailableFacultyIds": [],
            "unavailableRoomIds": [],
            "busFailures": 0,
        }
        store["evaluation"] = eval_res
        store["revisedTimetable"] = ORIGINAL_TIMETABLE
        store["proposals"] = []
        store["recoveryPlans"] = []
        store["selectedPlanId"] = None
    save_store(store)
    return _format_response(store)


@app.put("/api/settings")
def update_settings(req: SettingsRequest):
    store = load_store()
    store["settings"] = req.model_dump()
    active = store["activeScenario"]
    eval_res = evaluate_cascade(
        failed_origins=active["failedOrigins"],
        scenario_id=active["scenarioId"],
        day=active["day"],
        slot=active["slot"],
        unavailable_faculty_ids=active["unavailableFacultyIds"],
        unavailable_room_ids=active["unavailableRoomIds"],
        affected_dept=active["affectedDept"],
        generator_enabled=req.generatorEnabled,
        generator_capacity_kva=req.generatorCapacityKva,
        bus_failures=active["busFailures"],
    )
    resched = run_smart_rescheduling(eval_res, ORIGINAL_TIMETABLE, active["unavailableFacultyIds"])
    plans = generate_recovery_plans(eval_res, resched, active["scenarioId"], active["failedOrigins"])
    store["evaluation"] = eval_res
    store["revisedTimetable"] = resched["revisedTimetable"]
    store["proposals"] = resched["proposals"]
    store["recoveryPlans"] = plans
    save_store(store)
    return _format_response(store)
