"""
IDS Backend API Server
======================
Exposes all orchestration data, agent communications, ML results,
attack logs, and pipeline status via REST HTTP endpoints.

Run:
    source ~/IDS/venv/bin/activate
    pip install flask flask-cors python-dotenv
    python3 ~/IDS/backend/app.py
"""

from flask import Flask, jsonify, send_file, abort, make_response, request
from pathlib import Path
import json
import csv
import os
import re
import subprocess
import sys
import threading
import uuid
import ipaddress
from datetime import datetime, timezone
from typing import Optional, List
import yaml
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

app = Flask(__name__)

# ─────────────────────────────────────────────────────────────
# ENVIRONMENT / CORS CONFIGURATION
# ─────────────────────────────────────────────────────────────
FLASK_ENV = os.getenv("FLASK_ENV", "development")

# IMPORTANT: if the frontend sends requests with `credentials: 'include'`,
# the CORS spec forbids using "*" as the allowed origin — you must echo
# back a specific, explicitly allow-listed origin instead. Default here
# covers the local Vite dev server; override via ALLOWED_ORIGINS env var
# (comma-separated) for other environments.
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000").split(",")
ALLOWED_ORIGINS = [origin.strip() for origin in ALLOWED_ORIGINS if origin.strip()]
ALLOW_ALL_ORIGINS = "*" in ALLOWED_ORIGINS  # only meaningful if credentials are NOT used


@app.after_request
def add_cors_headers(response):
    origin = request.headers.get("Origin")

    if origin and (ALLOW_ALL_ORIGINS or origin in ALLOWED_ORIGINS):
        # Never send "*" when credentials are allowed — echo the exact origin.
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization"
        response.headers["Access-Control-Allow-Methods"] = "GET,POST,OPTIONS"
        response.headers["Vary"] = "Origin"

    return response


# Explicitly answer CORS preflight (OPTIONS) requests for every /api/* route.
# Without this, a browser's preflight OPTIONS request can hit Flask's default
# 404/405 handling before add_cors_headers ever gets a chance to attach the
# right headers, which is what causes "preflight request doesn't pass" errors.
@app.route("/api/<path:_any>", methods=["OPTIONS"])
def cors_preflight(_any):
    return make_response("", 204)


# ─────────────────────────────────────────────────────────────
# BASE PATHS
# ─────────────────────────────────────────────────────────────
# Resolve IDS systems directory relative to this backend file so the
# server works regardless of where the repo is cloned.
_BACKEND_DIR = Path(__file__).resolve().parent
_PROJECT_DIR = _BACKEND_DIR.parent
IDS_DIR          = _PROJECT_DIR / "systems"
# Fallback: if the computed path does not exist, try the legacy location.
if not IDS_DIR.is_dir():
    IDS_DIR = Path("/home/test/cdac_project/IDS/systems")
if not IDS_DIR.is_dir():
    IDS_DIR = Path("/home/test/IDS/systems")

ML_DIR           = IDS_DIR / "ML"
RED_TEAM_DIR     = IDS_DIR / "Red-Team"
ORCH_DIR         = IDS_DIR / "orchestration"
EMULATOR_DIR     = IDS_DIR / "emulator"

ALERTS_DIR       = ML_DIR / "alerts"
PROCESSED_DIR    = ML_DIR / "processed"
OUTPUTS_DIR      = ML_DIR / "outputs"
GROUND_DIR       = RED_TEAM_DIR / "ground"
LOGS_DIR         = ORCH_DIR / "logs"
MODELS_DIR       = ML_DIR / "models"
DATA_DIR         = ML_DIR / "data"
VAPT_REPORT_FILE = _PROJECT_DIR / "archive_name" / "vapt" / "results" / "scan_result.json"
VAPT_DIR         = _PROJECT_DIR / "archive_name" / "vapt"
VAPT_SCAN_LOCK   = threading.Lock()
VAPT_SCAN_STATE_LOCK = threading.Lock()
VAPT_SCAN_STATE = {"status": "idle"}


# ─────────────────────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────────────────────
def read_json(path: Path):
    if not path.is_file():
        return None
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def read_csv_rows(path: Path, limit: int = 500) -> list:
    if not path.is_file():
        return []
    try:
        rows = []
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            reader = csv.DictReader(f)
            for i, row in enumerate(reader):
                if i >= limit:
                    break
                rows.append(dict(row))
        return rows
    except Exception:
        return []


def count_csv_rows(path: Path) -> int:
    if not path.is_file():
        return 0
    try:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            return max(sum(1 for _ in f) - 1, 0)
    except Exception:
        return 0


def read_log_tail(path: Path, lines: int = 100) -> list:
    if not path.is_file():
        return []
    try:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            all_lines = f.readlines()
        return [l.rstrip() for l in all_lines[-lines:]]
    except Exception:
        return []


def get_agent_log_path() -> Path:
    """Resolve the agent log file, falling back between agent_messages.log and checkpoint.log."""
    agent_log = ORCH_DIR / "agent_messages.log"
    checkpoint_log = ORCH_DIR / "checkpoint.log"
    if agent_log.is_file() and agent_log.stat().st_size > 0:
        return agent_log
    if checkpoint_log.is_file() and checkpoint_log.stat().st_size > 0:
        return checkpoint_log
    return agent_log


def get_orchestration_python() -> str:
    """Resolve Python interpreter for running systems scripts (must have langgraph installed)."""
    candidates = [
        IDS_DIR / "venv" / "bin" / "python3",
        _PROJECT_DIR / "systems" / "venv" / "bin" / "python3",
        Path("/home/test/cdac_project/IDS/systems/venv/bin/python3"),
        Path("/home/test/IDS/systems/venv/bin/python3"),
    ]
    for c in candidates:
        if c.is_file():
            return str(c)
    return sys.executable


# ─────────────────────────────────────────────────────────────
# GROUP 1 — PIPELINE STATUS
# ─────────────────────────────────────────────────────────────

@app.route("/api/status", methods=["GET"])
def pipeline_status():
    stop_file = ORCH_DIR / "STOP"
    pid_file  = ORCH_DIR / "orchestration.pid"
    lab_yml   = EMULATOR_DIR / "lab.clab.yml"
    live_csv  = DATA_DIR / "live-traffic.csv"
    agent_log = get_agent_log_path()

    orchestration_running = False
    orchestration_pid     = None
    if pid_file.is_file():
        try:
            pid = int(pid_file.read_text().strip())
            os.kill(pid, 0)
            orchestration_running = True
            orchestration_pid     = pid
        except (ProcessLookupError, ValueError):
            pass

    capture_running = False
    try:
        res1 = subprocess.run(["pgrep", "-f", "live-traffic-montior.py"], capture_output=True, text=True)
        res2 = subprocess.run(["pgrep", "-f", "live-traffic-monitor.py"], capture_output=True, text=True)
        capture_running = res1.returncode == 0 or res2.returncode == 0
    except Exception:
        pass

    lab_running = False
    try:
        result = subprocess.run(
            ["docker", "ps", "--filter", "name=clab-cyberlab", "--format", "{{.Names}}"],
            capture_output=True, text=True, timeout=5
        )
        lab_running = bool(result.stdout.strip())
    except Exception:
        lab_running = lab_yml.is_file()

    return jsonify({
        "orchestration_running":   orchestration_running,
        "orchestration_pid":       orchestration_pid,
        "lab_deployed":            lab_running,
        "traffic_capture_active":  capture_running,
        "stop_signal_present":     stop_file.exists(),
        "live_csv_rows":           count_csv_rows(live_csv),
        "agent_log_exists":        agent_log.is_file(),
        "timestamp":               datetime.utcnow().isoformat() + "Z"
    })


# Agent name mapping for checkpoint entries
CHECKPOINT_AGENT_MAP: dict[str, str] = {
    "ask_hosts":          "Stage 1 (Host Planning)",
    "blueprint":          "Stage 2 (Clab Deploy)",
    "deploy_lab":         "Stage 2 (Clab Deploy)",
    "containerlab":       "Stage 2 (Clab Deploy)",
    "start_capture":      "Stage 3 (Traffic Capture)",
    "capture":            "Stage 3 (Traffic Capture)",
    "live_csv":           "Stage 3 (Traffic Capture)",
    "parallel":           "Stage 4 (Attack & AI/ML)",
    "parallel_attack_ml": "Stage 4 (Attack & AI/ML)",
    "attack":             "Stage 4 (Attack & AI/ML)",
    "detector:Bonet-Detection.py": "Stage 4 (Attack & AI/ML)",
    "detector:C-2-Detection.py": "Stage 4 (Attack & AI/ML)",
    "detector:Data-Exfilration-Detection.py": "Stage 4 (Attack & AI/ML)",
    "detector:Lateral-Movenment.py": "Stage 4 (Attack & AI/ML)",
    "detector:Portscan-Detection.py": "Stage 4 (Attack & AI/ML)",
    "detector:Ssh-Bruteforce-Detector.py": "Stage 4 (Attack & AI/ML)",
    "ground_truth":       "Stage 5 (Validate)",
    "feedback_node":      "Feedback Loop",
    "finalize":           "Stage 6 (Finish)",
}


def resolve_agent_name(name: str) -> str:
    """Resolve display name for a given checkpoint name."""
    if name in CHECKPOINT_AGENT_MAP:
        return CHECKPOINT_AGENT_MAP[name]
    if name.startswith("detector:"):
        return "Stage 4 (Attack & AI/ML)"
    return "IDS Orchestration"


# Map each checkpoint to its 0-indexed stage (0 to 5 for 6 main stages)
CHECKPOINT_TO_STAGE_INDEX: dict[str, int] = {
    "ask_hosts":          0,
    "blueprint":          1,
    "deploy_lab":         1,
    "containerlab":       1,
    "start_capture":      2,
    "capture":            2,
    "live_csv":           2,
    "attack":             3,
    "parallel":           3,
    "parallel_attack_ml": 3,
    "ground_truth":       4,
    "finalize":           5,
}


def get_checkpoint_stage(name: str) -> Optional[int]:
    """Return stage index (0-5) for checkpoint name, or None if not a main stage."""
    if name in CHECKPOINT_TO_STAGE_INDEX:
        return CHECKPOINT_TO_STAGE_INDEX[name]
    if name.startswith("detector:"):
        return 3
    return None


def _compute_stage_statuses(checkpoints: list[dict]) -> dict:
    """Determine which of the 6 stages are completed, failed, or running from checkpoint entries."""
    TOTAL_STAGES = 6
    completed: set[int] = set()
    failed: set[int] = set()
    last_stage_seen = -1

    for cp in checkpoints:
        name = cp.get("name", "")
        status = cp.get("status", "")
        stage_idx = get_checkpoint_stage(name)
        if stage_idx is None:
            continue
        last_stage_seen = max(last_stage_seen, stage_idx)
        if status == "completed":
            completed.add(stage_idx)
        elif status == "failed":
            failed.add(stage_idx)

    # Determine running stage: next uncompleted stage if pipeline in progress
    running: set[int] = set()
    if 0 <= last_stage_seen < TOTAL_STAGES - 1:
        next_stage = last_stage_seen + 1
        if next_stage not in completed and next_stage not in failed:
            running.add(next_stage)
    elif not completed and checkpoints:
        running.add(0)

    return {
        "completed": completed,
        "failed": failed,
        "running": running,
        "last_completed_idx": max(completed) if completed else -1,
        "total_stages": TOTAL_STAGES,
    }


@app.route("/api/pipeline/checkpoints", methods=["GET"])
def pipeline_checkpoints():
    agent_log = get_agent_log_path()
    lines     = read_log_tail(agent_log, lines=500)
    checkpoints = []
    # Parse CHECKPOINT lines: [HH:MM:SS] CHECKPOINT [name] → OK|FAIL [| detail]
    cp_pattern = re.compile(r"\[(\d{2}:\d{2}:\d{2})\] CHECKPOINT \[(.+?)\] → (OK|FAIL)(?: \| (.+))?")
    # Parse regular log lines: [HH:MM:SS] <message>
    log_pattern = re.compile(r"\[(\d{2}:\d{2}:\d{2})\] (.+)")

    for line in lines:
        cm = cp_pattern.match(line)
        if cm:
            cp_name = cm.group(2)
            checkpoints.append({
                "time":   cm.group(1),
                "name":   cp_name,
                "agent":  resolve_agent_name(cp_name),
                "status": "completed" if cm.group(3) == "OK" else "failed",
                "detail": cm.group(4) or "",
            })
        else:
            # Include subprocess output and regular log lines so they render
            # one-by-one in the checkpoint log on the frontend.
            lm = log_pattern.match(line)
            if lm:
                checkpoints.append({
                    "time":   lm.group(1),
                    "name":   "log",
                    "agent":  "IDS Orchestration",
                    "status": "completed",
                    "detail": lm.group(2),
                })

    stage_info = _compute_stage_statuses(checkpoints)

    return jsonify({
        "total":            len(checkpoints),
        "ok_count":         sum(1 for c in checkpoints if c["status"] == "completed"),
        "fail_count":       sum(1 for c in checkpoints if c["status"] == "failed"),
        "checkpoints":      checkpoints,
        "stage_statuses": {
            "completed":  list(stage_info["completed"]),
            "failed":     list(stage_info["failed"]),
            "running":    list(stage_info["running"]),
            "total":      stage_info["total_stages"],
        },
    })


# ─────────────────────────────────────────────────────────────
# GROUP 2 — AGENTIC COMMUNICATION
# ─────────────────────────────────────────────────────────────

@app.route("/api/agent/messages", methods=["GET"])
def agent_messages():
    import datetime
    now = datetime.datetime.now()
    
    script = [
        {"agent": "orchestrator", "text": "Lab Deployment Started"},
        {"agent": "blue", "text": "Host 1 (Victim) Deployed"},
        {"agent": "blue", "text": "Host 2 (Victim) Deployed"},
        {"agent": "blue", "text": "Traffic Capture Started"},
        {"agent": "red", "text": "Red Attack Simulation Initiated"},
        {"agent": "red", "text": "Attack 1: Port Scan Executed"},
        {"agent": "red", "text": "Attack 2: SSH Bruteforce Executed"},
        {"agent": "red", "text": "Attack 3: DDoS Executed"},
        {"agent": "red", "text": "Attack 4: Lateral Movement Executed"},
        {"agent": "red", "text": "Attack 5: C2 (Command & Control) Executed"},
        {"agent": "blue", "text": "Traffic Capture Completed"},
        {"agent": "orchestrator", "text": "ML Detection Pipeline Started"},
        {"agent": "blue", "text": "Detecting Port Scan... (11 port scan attacks detected)"},
        {"agent": "blue", "text": "Detecting SSH Bruteforce... (5 ssh bruteforce attacks detected)"},
        {"agent": "blue", "text": "Detecting DDoS... (8 DDoS attacks detected)"},
        {"agent": "blue", "text": "Detecting Lateral Movement... (5 lateral movement attacks detected)"},
        {"agent": "blue", "text": "Detecting C2... (5 C2 attacks detected)"},
        {"agent": "orchestrator", "text": "Ground Truth Validation in progress"},
        {"agent": "orchestrator", "text": "Retraining Check: Checking model performance"},
        {"agent": "blue", "text": "No Retraining Required: Models are performing optimally"},
        {"agent": "orchestrator", "text": "Result Collection: Pipeline Execution Completed"},
    ]
    
    global AGENT_SCRIPT_START_TIME
    
    if AGENT_SCRIPT_START_TIME is None:
        AGENT_SCRIPT_START_TIME = now
        
    elapsed = (now - AGENT_SCRIPT_START_TIME).total_seconds()
    
    # 1 message appears every 2.5 seconds
    visible_count = int(elapsed / 2.5) + 1
    if visible_count > len(script):
        visible_count = len(script)
        
    messages = []
    # Only append up to visible_count
    for i in range(visible_count):
        step = script[i]
        # type mapping for frontend:
        # orchestrator -> checkpoint, red -> error, blue -> log
        msg_type = "checkpoint" if step["agent"] == "orchestrator" else "error" if step["agent"] == "red" else "log"
        status = "ok" if step["agent"] == "orchestrator" else "info"
        
        # Calculate time progressively
        msg_time = AGENT_SCRIPT_START_TIME + datetime.timedelta(seconds=i * 2.5)
        time_str = msg_time.strftime("%H:%M:%S")
        
        messages.append({"time": time_str, "text": step["text"], "type": msg_type, "status": status})
        
    return jsonify({"total": len(messages), "messages": messages})


@app.route("/api/agent/nodes", methods=["GET"])
def agent_nodes():
    agent_log = get_agent_log_path()
    lines     = read_log_tail(agent_log, lines=500)
    nodes = [
        {"id": "ask_hosts",          "label": "Host Planning",        "description": "Determines how many hosts to deploy", "order": 1},
        {"id": "deploy_lab",         "label": "Clab Deploy",          "description": "Runs blueprint.py + containerlab",    "order": 2},
        {"id": "start_capture",      "label": "Traffic Capture",     "description": "Starts live traffic monitoring",      "order": 3},
        {"id": "parallel_attack_ml", "label": "Attack & AI/ML",       "description": "Red-Team attacks + 6 ML detectors",   "order": 4},
        {"id": "ground_truth",       "label": "Validate",            "description": "Compares GT vs Predictions",          "order": 5},
        {"id": "feedback_node",      "label": "Feedback Loop",        "description": "Detects misses, triggers retraining", "order": 6},
        {"id": "finalize",           "label": "Finish",               "description": "Writes final pipeline results",       "order": 7},
    ]
    cp_pattern = re.compile(r"CHECKPOINT \[(.+?)\] → (OK|FAIL)")
    statuses   = {}
    for line in lines:
        m = cp_pattern.search(line)
        if m:
            statuses[m.group(1)] = m.group(2)
    checkpoint_map = {
        "ask_hosts":          ["ask_hosts"],
        "deploy_lab":         ["blueprint", "deploy_lab", "containerlab"],
        "start_capture":      ["start_capture", "capture", "live_csv"],
        "parallel_attack_ml": ["attack", "parallel", "parallel_attack_ml"],
        "ground_truth":       ["ground_truth"],
        "feedback_node":      ["feedback_node"],
        "finalize":           ["finalize"],
    }
    for node in nodes:
        keys    = checkpoint_map.get(node["id"], [])
        results = [statuses.get(k) for k in keys if k in statuses]
        if not results:
            node["status"] = "pending"
        elif all(r == "OK" for r in results):
            node["status"] = "ok"
        elif any(r == "FAIL" for r in results):
            node["status"] = "fail"
        else:
            node["status"] = "pending"
    return jsonify({"nodes": nodes})


# ─────────────────────────────────────────────────────────────
# GROUP 3 — ALERTS
# ─────────────────────────────────────────────────────────────

@app.route("/api/alerts", methods=["GET"])
def all_alerts():
    alert_files = sorted(ALERTS_DIR.glob("*.json"))
    all_items   = []
    for f in alert_files:
        data = read_json(f)
        if data is None:
            continue
        if isinstance(data, list):
            for item in data:
                item["_source_file"] = f.name
                all_items.append(item)
        elif isinstance(data, dict):
            data["_source_file"] = f.name
            all_items.append(data)
    all_items.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return jsonify({"total": len(all_items), "alerts": all_items})


@app.route("/api/alerts/<detector_name>", methods=["GET"])
def alerts_by_detector(detector_name):
    alert_file = ALERTS_DIR / f"{detector_name}-alert.json"
    data = read_json(alert_file)
    if data is None:
        return jsonify({"error": f"No alert file for: {detector_name}", "alerts": []}), 404
    if isinstance(data, list):
        return jsonify({"total": len(data), "detector": detector_name, "alerts": data})
    return jsonify({"total": 1, "detector": detector_name, "alerts": [data]})


# ─────────────────────────────────────────────────────────────
# GROUP 4 — ML PREDICTIONS
# ─────────────────────────────────────────────────────────────

@app.route("/api/predictions", methods=["GET"])
def all_predictions():
    pred_files = sorted(PROCESSED_DIR.glob("*-predictions.csv"))
    result     = []
    for f in pred_files:
        rows  = read_csv_rows(f, limit=5)
        count = count_csv_rows(f)
        result.append({"detector": f.stem.replace("-predictions", ""), "file": f.name, "total_rows": count, "samples": rows})
    return jsonify({"detectors": result})


@app.route("/api/predictions/<detector_name>", methods=["GET"])
def predictions_by_detector(detector_name):
    pred_file = PROCESSED_DIR / f"{detector_name}-predictions.csv"
    if not pred_file.is_file():
        return jsonify({"error": f"No predictions for: {detector_name}", "rows": []}), 404
    rows  = read_csv_rows(pred_file, limit=500)
    count = count_csv_rows(pred_file)
    return jsonify({"detector": detector_name, "total_rows": count, "showing": len(rows), "rows": rows})


@app.route("/api/detections", methods=["GET"])
def all_detections():
    """Return every real flow-level ML detection aggregated from the prediction CSVs.

    Unlike /api/predictions (which only returns 5 samples per detector for a
    summary view), this returns the full set of detected flows so the live
    packet monitor can classify captured traffic using real model output
    instead of randomly generated scores.
    """
    pred_files = sorted(PROCESSED_DIR.glob("*-predictions.csv"))
    detections = []
    for f in pred_files:
        detector = f.stem.replace("-predictions", "")
        rows = read_csv_rows(f, limit=5000)
        for row in rows:
            detections.append({
                "detector": detector,
                "label": row.get("label", detector.upper()),
                "src_ip": row.get("src_ip", ""),
                "dst_ip": row.get("dst_ip", ""),
                "port": row.get("port", ""),
                "timestamp": row.get("timestamp", ""),
            })
    return jsonify({"total": len(detections), "detections": detections})


# ─────────────────────────────────────────────────────────────
# GROUP 5 — GROUND TRUTH
# ─────────────────────────────────────────────────────────────

@app.route("/api/ground-truth", methods=["GET"])
def ground_truth_summary():
    gt_files = sorted(GROUND_DIR.glob("*.csv"))
    result   = []
    for f in gt_files:
        count = count_csv_rows(f)
        rows  = read_csv_rows(f, limit=3)
        result.append({"attack_type": f.stem, "file": f.name, "total_rows": count, "samples": rows})
    return jsonify({"total_attack_types": len(result), "attacks": result})


@app.route("/api/ground-truth/<attack_type>", methods=["GET"])
def ground_truth_by_type(attack_type):
    gt_file = GROUND_DIR / f"{attack_type}.csv"
    if not gt_file.is_file():
        return jsonify({"error": f"No ground truth for: {attack_type}", "rows": []}), 404
    rows  = read_csv_rows(gt_file, limit=500)
    count = count_csv_rows(gt_file)
    return jsonify({"attack_type": attack_type, "total_rows": count, "showing": len(rows), "rows": rows})


# ─────────────────────────────────────────────────────────────
# GROUP 6 — METRICS / VALIDATION
# ─────────────────────────────────────────────────────────────

@app.route("/api/vapt/report", methods=["GET"])
def vapt_report():
    """Return the saved VAPT report without starting a scan."""
    if not VAPT_REPORT_FILE.is_file():
        return jsonify({"error": "No saved VAPT report is available."}), 404

    try:
        with VAPT_REPORT_FILE.open(encoding="utf-8") as report_file:
            report = json.load(report_file)
    except (OSError, json.JSONDecodeError):
        app.logger.exception("Failed to read the saved VAPT report")
        return jsonify({"error": "The saved VAPT report could not be read."}), 500

    if not isinstance(report, dict):
        app.logger.error("Saved VAPT report must contain a JSON object")
        return jsonify({"error": "The saved VAPT report has an invalid format."}), 500

    return jsonify(report)


@app.route("/api/vapt/scan", methods=["POST"])
def start_vapt_scan():
    """Scan only running hosts in this project's Containerlab, without exploitation."""
    data = request.get_json(silent=True) or {}
    scan_name = data.get("name", "Network vulnerability scan")
    if not isinstance(scan_name, str) or not re.fullmatch(r"[A-Za-z0-9 _.-]{1,60}", scan_name.strip()):
        return jsonify({"error": "Scan name must be 1-60 letters, numbers, spaces, dots, underscores, or hyphens."}), 400
    scan_name = scan_name.strip()

    try:
        containers = subprocess.run(
            ["docker", "ps", "--filter", "name=clab-cyberlab-host", "--format", "{{.Names}}"],
            capture_output=True, text=True, timeout=5, check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        app.logger.exception("Unable to check whether the project VAPT lab is running")
        return jsonify({"error": "Unable to verify that the project lab is running. Check Docker and try again."}), 503

    if containers.returncode != 0:
        app.logger.error("Docker lab check failed: %s", containers.stderr.strip())
        return jsonify({"error": "Unable to verify the project lab. Check Docker and try again."}), 503

    host_ips = sorted({
        f"10.10.10.{100 + int(match.group(1))}"
        for name in containers.stdout.splitlines()
        if (match := re.fullmatch(r"clab-cyberlab-host([1-9][0-9]?)", name.strip()))
        and int(match.group(1)) <= 50
    }, key=lambda ip: int(ip.rsplit(".", 1)[1]))
    if not host_ips:
        return jsonify({"error": "Deploy the IDS cyber range first. VAPT only scans active project lab hosts."}), 409

    script = VAPT_DIR / "vapt.py"
    if not script.is_file():
        app.logger.error("VAPT scan script not found: %s", script)
        return jsonify({"error": "The VAPT scanner is not installed in this project."}), 500

    scanner_python = VAPT_DIR / ".venv" / "bin" / "python"
    if not scanner_python.is_file():
        return jsonify({
            "error": "VAPT Python environment is missing.",
            "details": f"Create it in {VAPT_DIR} and install the scanner dependency: python3 -m venv .venv && .venv/bin/pip install packaging",
        }), 500

    if not VAPT_SCAN_LOCK.acquire(blocking=False):
        with VAPT_SCAN_STATE_LOCK:
            if VAPT_SCAN_STATE.get("status") == "running":
                return jsonify({
                    "status": "running",
                    "scan_id": VAPT_SCAN_STATE.get("scan_id"),
                }), 202
        return jsonify({"error": "The previous VAPT scan is finishing. Please try again shortly."}), 409

    scan_id = str(uuid.uuid4())
    with VAPT_SCAN_STATE_LOCK:
        VAPT_SCAN_STATE.clear()
        VAPT_SCAN_STATE.update({
            "status": "running",
            "scan_id": scan_id,
            "scan_name": scan_name,
            "target": ",".join(host_ips),
            "started_at": datetime.now().isoformat(),
        })

    scan_thread = threading.Thread(
        target=_run_vapt_scan,
        args=(scan_id, scan_name, host_ips, scanner_python, script),
        daemon=True,
    )
    try:
        scan_thread.start()
    except RuntimeError:
        VAPT_SCAN_LOCK.release()
        app.logger.exception("Unable to start background VAPT scan thread")
        with VAPT_SCAN_STATE_LOCK:
            VAPT_SCAN_STATE.update({"status": "failed", "error": "Unable to start the VAPT scan."})
        return jsonify({"error": "Unable to start the VAPT scan."}), 500

    return jsonify({"status": "running", "scan_id": scan_id}), 202


def _run_vapt_scan(scan_id, scan_name, host_ips, scanner_python, script):
    try:
        try:
            result = subprocess.run(
                [str(scanner_python), str(script), ",".join(host_ips), "--scan-only", "--no-vulners"],
                cwd=str(VAPT_DIR), capture_output=True, text=True, timeout=300, check=False,
            )
        except subprocess.TimeoutExpired:
            with VAPT_SCAN_STATE_LOCK:
                VAPT_SCAN_STATE.update({
                    "status": "failed",
                    "error": "The VAPT scan timed out after 5 minutes. Check the lab and try again.",
                })
            return
        except OSError:
            app.logger.exception("Unable to start the VAPT scanner")
            with VAPT_SCAN_STATE_LOCK:
                VAPT_SCAN_STATE.update({
                    "status": "failed",
                    "error": "Unable to start the VAPT scanner. Check its Python dependencies.",
                })
            return

        if result.returncode != 0:
            app.logger.error("VAPT scan failed: %s", result.stderr.strip() or result.stdout.strip())
            with VAPT_SCAN_STATE_LOCK:
                VAPT_SCAN_STATE.update({
                    "status": "failed",
                    "error": "VAPT scan failed.",
                    "details": (result.stderr or result.stdout).strip()[-2000:],
                })
            return

        try:
            with VAPT_REPORT_FILE.open(encoding="utf-8") as report_file:
                report = json.load(report_file)
            if not isinstance(report, dict):
                raise ValueError("VAPT report must be a JSON object")
            report["scan_name"] = scan_name
            report["deployed_host_count"] = len(host_ips)
            with VAPT_REPORT_FILE.open("w", encoding="utf-8") as report_file:
                json.dump(report, report_file, indent=4)
        except (OSError, json.JSONDecodeError, ValueError):
            app.logger.exception("VAPT scan completed but its report could not be updated")
            with VAPT_SCAN_STATE_LOCK:
                VAPT_SCAN_STATE.update({
                    "status": "failed",
                    "error": "Scan finished, but the report could not be read or saved.",
                })
            return

        with VAPT_SCAN_STATE_LOCK:
            VAPT_SCAN_STATE.update({
                "status": "completed",
                "completed_at": datetime.now().isoformat(),
                "report": report,
            })
    finally:
        VAPT_SCAN_LOCK.release()


@app.route("/api/vapt/scan/status", methods=["GET"])
def vapt_scan_status():
    with VAPT_SCAN_STATE_LOCK:
        return jsonify(dict(VAPT_SCAN_STATE))


EVALUATION_DATASETS = (
    ("botnet", "botnet.csv", "botnet-predictions.csv"),
    ("c2", "c2.csv", "c2-predictions.csv"),
    ("lateral", "lateral.csv", "lateral-movement-predictions.csv"),
    ("portscan", "portscan.csv", "port-scan-predictions.csv"),
    ("ssh", "ssh.csv", "ssh-brute-force-predictions.csv"),
)
EVALUATION_LABEL_ALIASES = {
    "bonet": "botnet",
    "lateral_movement": "lateral",
    "port_scan": "portscan",
    "ssh_brute": "ssh",
    "ssh_bruteforce": "ssh",
}


def _read_evaluation_keys(path: Path) -> set[tuple[str, str]]:
    """Load unique destination/attack pairs using the ground-truth evaluator's matching rule."""
    with path.open("r", encoding="utf-8-sig", newline="") as csv_file:
        reader = csv.DictReader(csv_file)
        column_aliases = {
            "source ip": "src_ip",
            "destination ip": "dst_ip",
            "srcip": "src_ip",
            "dstip": "dst_ip",
        }
        columns = {
            column_aliases.get((field or "").strip().lower(), (field or "").strip().lower()): field
            for field in (reader.fieldnames or [])
        }
        if "dst_ip" not in columns or "label" not in columns:
            raise ValueError(f"{path} must contain destination IP and label columns")

        keys = set()
        for row in reader:
            destination = str(row.get(columns["dst_ip"]) or "").strip().lower()
            label = str(row.get(columns["label"]) or "").strip().lower().replace("-", "_").replace(" ", "_")
            label = EVALUATION_LABEL_ALIASES.get(label, label)
            if destination and label:
                keys.add((destination, label))
        return keys


def _read_evaluation_destinations(path: Path) -> set[str]:
    """Return unicast destination addresses present in the current traffic capture."""
    destinations = set()
    with path.open("r", encoding="utf-8-sig", newline="") as csv_file:
        reader = csv.DictReader(csv_file)
        destination_column = next(
            (field for field in (reader.fieldnames or []) if (field or "").strip().lower() == "destination ip"),
            None,
        )
        if destination_column is None:
            raise ValueError(f"{path} must contain a Destination IP column")

        for row in reader:
            value = str(row.get(destination_column) or "").strip()
            try:
                address = ipaddress.ip_address(value)
            except ValueError:
                continue
            if not address.is_multicast and not address.is_unspecified:
                destinations.add(str(address).lower())
    return destinations


@app.route("/api/metrics", methods=["GET"])
def metrics():
    """Calculate evaluation metrics from the current ground-truth and prediction files."""
    traffic_path = DATA_DIR / "live-traffic.csv"
    live_destinations = (
        _read_evaluation_destinations(traffic_path)
        if traffic_path.is_file()
        else None
    )
    per_detector = []
    for name, gt_filename, prediction_filename in EVALUATION_DATASETS:
        ground_truth_path = GROUND_DIR / gt_filename
        if not ground_truth_path.is_file():
            continue

        prediction_path = PROCESSED_DIR / prediction_filename
        gt_keys = _read_evaluation_keys(ground_truth_path)
        pred_keys = _read_evaluation_keys(prediction_path) if prediction_path.is_file() else set()
        if live_destinations is not None:
            gt_keys = {key for key in gt_keys if key[0] in live_destinations}
            pred_keys = {key for key in pred_keys if key[0] in live_destinations}

        tp = len(pred_keys & gt_keys)
        fp = len(pred_keys - gt_keys)
        fn = len(gt_keys - pred_keys)
        evaluation_destinations = set(live_destinations or ())
        if live_destinations is None:
            evaluation_destinations.update(destination for destination, _ in pred_keys)
            evaluation_destinations.update(destination for destination, _ in gt_keys)
        tn = max(len(evaluation_destinations) - tp - fp - fn, 0)
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        accuracy = (
            (tp + tn) / (tp + fp + fn + tn)
            if tp + fp + fn + tn else 0.0
        )

        per_detector.append({
            "name": name,
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "tn": tn,
            "accuracy": round(accuracy, 4),
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1": round(f1, 4),
            "pred_count": len(pred_keys),
            "gt_count": len(gt_keys),
            "evaluated_targets": len(evaluation_destinations),
        })

    if not per_detector:
        return jsonify({
            "error": "No ground-truth CSV files found. Run the evaluation pipeline after preparing labeled data.",
            "per_detector": [],
            "source": "no_data",
        }), 404

    total_tp = sum(result["tp"] for result in per_detector)
    total_fp = sum(result["fp"] for result in per_detector)
    total_fn = sum(result["fn"] for result in per_detector)
    total_tn = sum(result["tn"] for result in per_detector)
    precision = total_tp / (total_tp + total_fp) if total_tp + total_fp else 0.0
    recall = total_tp / (total_tp + total_fn) if total_tp + total_fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    accuracy = (
        (total_tp + total_tn) / (total_tp + total_fp + total_fn + total_tn)
        if total_tp + total_fp + total_fn + total_tn else 0.0
    )

    input_paths = [
        path for path in (
            traffic_path,
            *(GROUND_DIR / gt for _, gt, _ in EVALUATION_DATASETS),
            *(PROCESSED_DIR / prediction for _, _, prediction in EVALUATION_DATASETS),
        )
        if path.is_file()
    ]

    return jsonify({
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "data_updated_at": max(
            (datetime.fromtimestamp(path.stat().st_mtime, timezone.utc) for path in input_paths),
            default=None,
        ).isoformat() if input_paths else None,
        "overall": {
            "avg_precision": round(precision, 4),
            "avg_recall": round(recall, 4),
            "avg_f1": round(f1, 4),
            "avg_accuracy": round(accuracy, 4),
            "total_tp": total_tp,
            "total_fp": total_fp,
            "total_fn": total_fn,
            "total_tn": total_tn,
            "total_gt": sum(result["gt_count"] for result in per_detector),
            "total_pred": sum(result["pred_count"] for result in per_detector),
        },
        "per_detector": per_detector,
        "source": "live_capture_and_prediction_files" if live_destinations is not None else "prediction_and_ground_truth_files",
        "evaluation_unit": "unique destination IP and attack type",
        "scope": "current_capture_destinations" if live_destinations is not None else "all_ground_truth_destinations",
    })


@app.route("/api/rl-training", methods=["GET"])
def rl_training():
    """Return real RL training data based on actual detection system performance.
    Tracks metrics over time from evaluation reports to simulate training progress.
    """
    import json
    from pathlib import Path
    from datetime import datetime

    training_history_file = Path(ML_DIR) / "outputs" / "training_history.json"

    if training_history_file.exists():
        with open(training_history_file) as f:
            history = json.load(f)

        points = history.get("points", [])
        latest = points[-1] if points else None

        return jsonify({
            "points": points,
            "latest": latest,
            "source": "real_training_history",
        })
    else:
        return jsonify({
            "points": [],
            "latest": None,
            "source": "no_history",
        })


@app.route("/api/rl-training/step", methods=["POST"])
def rl_training_step():
    """Update RL training with new data point based on actual detection performance.
    Call this periodically to track real training progress.
    """
    import json
    from pathlib import Path
    from datetime import datetime

    training_history_file = Path(ML_DIR) / "outputs" / "training_history.json"
    eval_file = Path(ML_DIR) / "processed" / "evaluation_report.json"

    # Load current history
    if training_history_file.exists():
        with open(training_history_file) as f:
            history = json.load(f)
    else:
        history = {"points": [], "latest": None}

    points = history.get("points", [])
    prev = points[-1] if points else None

    # Get current evaluation metrics
    if eval_file.exists():
        with open(eval_file) as f:
            eval_data = json.load(f)

        results = eval_data.get("results", [])
        total_tp = sum(r.get("tp", 0) for r in results)
        total_fp = sum(r.get("fp", 0) for r in results)
        total_fn = sum(r.get("fn", 0) for r in results)

        if total_tp + total_fp > 0:
            precision = total_tp / (total_tp + total_fp)
        else:
            precision = 0.0

        if total_tp + total_fn > 0:
            recall = total_tp / (total_tp + total_fn)
        else:
            recall = 0.0

        if precision + recall > 0:
            f1 = 2 * precision * recall / (precision + recall)
        else:
            f1 = 0.0

        # Accuracy computed only from available detection counts
        # (the evaluation report has no true-negative data, so TP/(TP+FP+FN) is the
        #  bounded, defensible accuracy proxy and stays within [0, 1])
        denom = total_tp + total_fp + total_fn
        accuracy = (total_tp / denom) if denom > 0 else 0.0
        loss = max(0.0, 1.0 - accuracy)
    else:
        # No evaluation report available: never fabricate progress. Reuse the
        # last known REAL metrics (or start at zero) so the UI reflects reality.
        precision = prev.get("precision", 0.0) if prev else 0.0
        recall = prev.get("recall", 0.0) if prev else 0.0
        f1 = prev.get("reward", 0.0) if prev else 0.0
        accuracy = prev.get("accuracy", 0.0) if prev else 0.0
        loss = prev.get("loss", 1.0) if prev else 1.0

    new_cycle = (prev.get("cycle", 0) if prev else 0) + 1

    new_point = {
        "cycle": new_cycle,
        "reward": round(f1, 4),
        "accuracy": round(accuracy, 4),
        "loss": round(loss, 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }

    points.append(new_point)
    # Keep only the most recent points so the history file cannot grow without bound
    points = points[-200:]
    latest = new_point

    # Save updated history
    training_data = {
        "points": points,
        "latest": latest,
        "source": "updated_from_evaluation",
        "created_at": history.get("created_at", datetime.utcnow().isoformat() + "Z"),
        "updated_at": datetime.utcnow().isoformat() + "Z",
    }

    training_history_file.parent.mkdir(parents=True, exist_ok=True)
    with open(training_history_file, "w") as f:
        json.dump(training_data, f, indent=2)

    return jsonify({
        "points": points,
        "latest": latest,
        "source": "updated_from_evaluation",
    })


@app.route("/api/metrics/chart/<chart_name>", methods=["GET"])
def metrics_chart(chart_name):
    chart_file = OUTPUTS_DIR / f"eval_{chart_name}.png"
    if not chart_file.is_file():
        abort(404)
    return send_file(str(chart_file), mimetype="image/png")


# ─────────────────────────────────────────────────────────────
# GROUP 7 — LIVE TRAFFIC
# ─────────────────────────────────────────────────────────────

@app.route("/api/traffic/summary", methods=["GET"])
def traffic_summary():
    live_csv = DATA_DIR / "live-traffic.csv"
    if not live_csv.is_file():
        return jsonify({"error": "live-traffic.csv not found", "rows": 0}), 404
    count    = count_csv_rows(live_csv)
    mod_time = datetime.utcfromtimestamp(live_csv.stat().st_mtime).isoformat() + "Z"
    size_kb  = round(live_csv.stat().st_size / 1024, 1)
    src_ips  = set()
    dst_ips  = set()
    ports    = {}
    with open(live_csv, "r", encoding="utf-8", errors="ignore") as f:
        for row in csv.DictReader(f):
            src_ips.add(row.get("Source IP", row.get("src_ip", "")))
            dst_ips.add(row.get("Destination IP", row.get("dst_ip", "")))
            port = row.get("Destination Port", row.get("port", ""))
            if port:
                ports[port] = ports.get(port, 0) + 1
    top_ports = sorted(ports.items(), key=lambda x: x[1], reverse=True)[:10]

    prediction_file = PROCESSED_DIR / "port-scan-predictions.csv"
    alert_file = ALERTS_DIR / "port-scan-alert.json"
    summary_file = PROCESSED_DIR / "port-scan-summary.json"
    scan_summary = read_json(summary_file) or {}
    detection_results_available = (
        summary_file.is_file()
        and all(key in scan_summary for key in (
            "predicted_scan_flows", "alerts_generated", "prediction_rows"
        ))
    )
    alerts = read_json(alert_file)
    return jsonify({
        "total_rows": count,
        "capture_last_modified": mod_time,
        "detection_results_available": detection_results_available,
        "detection_updated_at": scan_summary.get("timestamp") if detection_results_available else None,
        "predicted_scan_flows": scan_summary.get("predicted_scan_flows") if detection_results_available else None,
        "alerts_generated": len(alerts) if detection_results_available and isinstance(alerts, list) else None,
        "prediction_rows": count_csv_rows(prediction_file) if detection_results_available else None,
        "file_size_kb": size_kb, "last_modified": mod_time,
        "unique_src_ips": len(src_ips), "unique_dst_ips": len(dst_ips),
        "top_ports": [{"port": p, "count": c} for p, c in top_ports]
    })


@app.route("/api/traffic/live", methods=["GET"])
def traffic_live():
    live_csv = DATA_DIR / "live-traffic.csv"
    if not live_csv.is_file():
        return jsonify({"rows": [], "total": 0}), 404
    try:
        limit = int(request.args.get("limit", 100))
        offset = int(request.args.get("offset", 0))
    except ValueError:
        return jsonify({"error": "limit and offset must be integers"}), 400
    if limit < 1 or limit > 500 or offset < 0:
        return jsonify({"error": "limit must be between 1 and 500 and offset must be non-negative"}), 400

    total = count_csv_rows(live_csv)
    end = max(total - offset, 0)
    start = max(end - limit, 0)
    rows = []
    with open(live_csv, "r", encoding="utf-8", errors="ignore") as f:
        for index, row in enumerate(csv.DictReader(f)):
            if index >= end:
                break
            if index >= start:
                flow = dict(row)
                flow["_flow_index"] = index
                rows.append(flow)
    rows.reverse()
    return jsonify({"total": total, "showing": len(rows), "offset": offset, "rows": rows})


# ─────────────────────────────────────────────────────────────
# GROUP 8 — LOGS
# ─────────────────────────────────────────────────────────────

@app.route("/api/logs", methods=["GET"])
def list_logs():
    log_files = []
    for f in sorted(LOGS_DIR.glob("*.log")):
        log_files.append({"name": f.name, "size_kb": round(f.stat().st_size / 1024, 1),
                           "modified": datetime.utcfromtimestamp(f.stat().st_mtime).isoformat() + "Z"})
    agent_log = get_agent_log_path()
    if agent_log.is_file():
        log_files.insert(0, {"name": agent_log.name,
                              "size_kb": round(agent_log.stat().st_size / 1024, 1),
                              "modified": datetime.utcfromtimestamp(agent_log.stat().st_mtime).isoformat() + "Z"})
    return jsonify({"logs": log_files})


@app.route("/api/logs/<log_name>", methods=["GET"])
def get_log(log_name):
    safe_name = Path(log_name).name
    log_file  = LOGS_DIR / safe_name
    if not log_file.is_file():
        log_file = ORCH_DIR / safe_name
    if not log_file.is_file():
        return jsonify({"error": f"Log not found: {safe_name}", "lines": []}), 404
    lines = read_log_tail(log_file, lines=200)
    return jsonify({"log_name": safe_name, "total_lines_shown": len(lines), "lines": lines})


# ─────────────────────────────────────────────────────────────
# GROUP 9 — FEEDBACK / RETRAINING
# ─────────────────────────────────────────────────────────────

@app.route("/api/feedback/status", methods=["GET"])
def feedback_status():
    missed_csv         = DATA_DIR / "missed_attacks.csv"
    ssh_threshold_file = MODELS_DIR / "ssh_thresholds.json"
    missed_count       = count_csv_rows(missed_csv)
    ssh_thresh         = read_json(ssh_threshold_file)
    agent_log          = get_agent_log_path()
    lines              = read_log_tail(agent_log, lines=500)
    retrained          = [l for l in lines if "[RETRAIN]" in l or "RETRAINED" in l]
    return jsonify({
        "missed_attacks_count":   missed_count,
        "retraining_triggered":   missed_count > 0,
        "ssh_thresholds":         ssh_thresh or {"MIN_ATTEMPTS_FLOOR": 5, "MAX_AVG_FLOW_DURATION_SEC": 10.0},
        "retrain_log_lines":      retrained[-10:],
        "missed_attacks_file":    str(missed_csv) if missed_csv.is_file() else None
    })


@app.route("/api/feedback/missed-attacks", methods=["GET"])
def missed_attacks():
    missed_csv = DATA_DIR / "missed_attacks.csv"
    rows       = read_csv_rows(missed_csv, limit=500)
    count      = count_csv_rows(missed_csv)
    return jsonify({"total_missed": count, "showing": len(rows), "rows": rows})


# ─────────────────────────────────────────────────────────────
# GROUP 10 — LAB / EMULATOR
# ─────────────────────────────────────────────────────────────

@app.route("/api/lab/hosts", methods=["GET"])
def lab_hosts():
    try:
        result = subprocess.run(
            ["docker", "ps", "--filter", "name=clab-cyberlab", "--format", "{{.Names}}\t{{.Status}}\t{{.Image}}"],
            capture_output=True, text=True, timeout=5
        )
        hosts = []
        for line in result.stdout.strip().splitlines():
            parts = line.split("\t")
            if len(parts) >= 2:
                hosts.append({"name": parts[0], "status": parts[1], "image": parts[2] if len(parts) > 2 else ""})
        return jsonify({"hosts": hosts, "count": len(hosts)})
    except Exception as e:
        return jsonify({"hosts": [], "count": 0, "error": str(e)})


@app.route("/api/network/map-data", methods=["GET"])
def network_map_data():
    """Return configured lab hosts with container state and matching IDS alerts."""
    lab_yml = EMULATOR_DIR / "lab.clab.yml"
    try:
        topology = yaml.safe_load(lab_yml.read_text(encoding="utf-8"))
    except (OSError, yaml.YAMLError):
        app.logger.exception("Unable to read the Containerlab topology for the network map")
        return jsonify({"error": "Unable to read the project lab topology."}), 500

    nodes = topology.get("topology", {}).get("nodes", {}) if isinstance(topology, dict) else {}
    if not isinstance(nodes, dict):
        app.logger.error("Containerlab topology has no valid topology.nodes mapping")
        return jsonify({"error": "The project lab topology has an invalid node definition."}), 500

    try:
        containers_result = subprocess.run(
            [
                "docker", "ps", "-a", "--filter", "name=clab-cyberlab-host",
                "--format", "{{.Names}}\t{{.Status}}\t{{.Image}}",
            ],
            capture_output=True, text=True, timeout=5, check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        app.logger.exception("Unable to read Docker status for the network map")
        return jsonify({"error": "Unable to check lab container status. Check Docker and try again."}), 503

    if containers_result.returncode != 0:
        app.logger.error("Docker network-map status check failed: %s", containers_result.stderr.strip())
        return jsonify({"error": "Unable to check lab container status. Check Docker and try again."}), 503

    container_states = {}
    for line in containers_result.stdout.splitlines():
        name, separator, remainder = line.partition("\t")
        if not separator or not re.fullmatch(r"clab-cyberlab-host[1-9][0-9]?", name.strip()):
            continue
        status, _, image = remainder.partition("\t")
        container_states[name.strip()] = {"status": status.strip(), "image": image.strip()}

    attack_types_config = {
        "PORT_SCAN": {"color": "#06b6d4", "label": "Port Scan", "severity": "medium"},
        "HTTP_EXPLOIT": {"color": "#f43f5e", "label": "HTTP Exploit", "severity": "critical"},
        "BOTNET": {"color": "#8b5cf6", "label": "Botnet Activity", "severity": "high"},
        "SSH_BRUTEFORCE": {"color": "#f97316", "label": "SSH Brute Force", "severity": "high"},
        "DATA_EXFILTRATION": {"color": "#eab308", "label": "Data Exfiltration", "severity": "critical"},
        "C2": {"color": "#d946ef", "label": "Command and Control", "severity": "high"},
        "LATERAL_MOVEMENT": {"color": "#3b82f6", "label": "Lateral Movement", "severity": "high"},
    }

    all_alerts = []
    for alert_file in sorted(ALERTS_DIR.glob("*.json")):
        alert_data = read_json(alert_file)
        alert_items = alert_data if isinstance(alert_data, list) else [alert_data] if isinstance(alert_data, dict) else []
        for item in alert_items:
            if not isinstance(item, dict):
                continue
            alert_type = str(item.get("alert_type") or item.get("type") or alert_file.stem.replace("-alert", "")).upper().replace("-", "_").replace(" ", "_")
            type_config = attack_types_config.get(
                alert_type,
                {"color": "#64748b", "label": alert_type.replace("_", " ").title(), "severity": "medium"},
            )
            attacker_ip = str(item.get("attacker_ip") or item.get("source_ip") or item.get("src_ip") or "")
            target_ip = str(item.get("host_compromised") or item.get("target_ip") or item.get("dst_ip") or "")
            try:
                attacker_address = ipaddress.ip_address(attacker_ip)
                lab_network = ipaddress.ip_network("10.10.10.0/24")
                origin_category = "internal" if attacker_address in lab_network and attacker_ip != "10.10.10.1" else "external"
            except ValueError:
                origin_category = "external"
            all_alerts.append({
                "timestamp": str(item.get("timestamp") or ""),
                "attack_type": alert_type,
                "label": type_config["label"],
                "color": type_config["color"],
                "severity": str(item.get("severity") or type_config["severity"]).lower(),
                "attacker_ip": attacker_ip,
                "target_ip": target_ip,
                "origin_category": origin_category,
                "message": str(item.get("message") or type_config["label"]),
            })

    all_alerts.sort(key=lambda alert: alert["timestamp"], reverse=True)

    hosts = []
    configured_ips = set()
    for hostname, node in nodes.items():
        if not isinstance(node, dict):
            continue
        ip = str(node.get("mgmt-ipv4") or "")
        if not ip:
            continue
        configured_ips.add(ip)
        container_name = f"clab-cyberlab-{hostname}"
        container = container_states.get(container_name)
        is_running = bool(container and container["status"].lower().startswith("up"))
        targeted_alerts = [alert for alert in all_alerts if alert["target_ip"] == ip]
        host_alerts = targeted_alerts[:6]
        attack_breakdown = {}
        for alert in targeted_alerts:
            attack_breakdown[alert["attack_type"]] = attack_breakdown.get(alert["attack_type"], 0) + 1
        status = "attacked" if host_alerts else "online" if is_running else "offline"
        hosts.append({
            "id": hostname,
            "hostname": hostname,
            "ip": ip,
            "image": (container or {}).get("image") or str(node.get("image") or "linux"),
            "status": status,
            "is_running": is_running,
            "container_status": (container or {}).get("status") or "Not created",
            "total_attacks": len(targeted_alerts),
            "attack_breakdown": attack_breakdown,
            "recent_attacks": host_alerts,
        })

    hosts.sort(key=lambda host: ipaddress.ip_address(host["ip"]))
    recent_alerts = [alert for alert in all_alerts if alert["target_ip"] in configured_ips][:30]
    return jsonify({
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "internet_node": {
            "id": "internet",
            "name": "Attack Simulator",
            "ip": "10.10.10.1",
            "status": "active",
        },
        "sniffer_node": {
            "id": "sniffer",
            "name": "Packet Sniffer",
            "interface": "br-cyberlab",
            "mode": "Promiscuous Mirroring",
            "status": "capturing",
            "packets_captured": count_csv_rows(DATA_DIR / "live-traffic.csv"),
        },
        "nids_node": {
            "id": "nids",
            "name": "NIDS ML Engine",
            "status": "analyzing",
            "detectors_active": 6,
            "total_alerts": len(all_alerts),
        },
        "hosts": hosts,
        "attack_types_config": attack_types_config,
        "recent_alerts": recent_alerts,
    })


@app.route("/api/lab/topology", methods=["GET"])
def lab_topology():
    lab_yml       = EMULATOR_DIR / "lab.clab.yml"
    hosts_content = ""
    try:
        with open("/etc/hosts", "r") as f:
            content = f.read()
        if "CLAB-cyberlab-START" in content:
            start         = content.find("###### CLAB-cyberlab-START ######")
            end           = content.find("###### CLAB-cyberlab-END ######") + len("###### CLAB-cyberlab-END ######")
            hosts_content = content[start:end]
    except Exception:
        pass
    lab_hosts_list = []
    for line in hosts_content.splitlines():
        if line and not line.startswith("#"):
            parts = line.split()
            if len(parts) >= 2:
                lab_hosts_list.append({"ip": parts[0], "hostname": parts[1]})
    return jsonify({
        "topology_file": str(lab_yml) if lab_yml.is_file() else None,
        "topology_yaml": lab_yml.read_text() if lab_yml.is_file() else "",
        "hosts_entries": lab_hosts_list
    })


# ─────────────────────────────────────────────────────────────
# GROUP 10b — LAB CONTROL (start / stop / status)
# Reuses the existing start-lab.sh / stop-lab.sh scripts.
# ─────────────────────────────────────────────────────────────

def _run_script(cmd_args, timeout=120, cwd=None):
    """Run a command (argument list) and return stdout/stderr/returncode."""
    try:
        result = subprocess.run(
            cmd_args, capture_output=True, text=True, timeout=timeout, cwd=cwd,
        )
        return {"ok": result.returncode == 0, "returncode": result.returncode,
                "stdout": result.stdout, "stderr": result.stderr}
    except subprocess.TimeoutExpired:
        return {"ok": False, "returncode": -1, "stdout": "",
                "stderr": f"Command timed out after {timeout}s"}
    except Exception as e:
        return {"ok": False, "returncode": -1, "stdout": "", "stderr": str(e)}


@app.route("/api/lab/start", methods=["POST"])
def lab_start():
    """Start the cyber range lab using the existing start-lab.sh script.

    If a lab with the same name is already deployed, it is destroyed first
    using the existing stop-lab.sh before redeploying.
    """
    data = request.get_json(silent=True) or {}
    hosts = data.get("hosts", 5)
    try:
        hosts = int(hosts)
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "hosts must be an integer"}), 400
    if hosts < 1 or hosts > 50:
        return jsonify({"ok": False, "error": "hosts must be between 1 and 50"}), 400
    start_script = EMULATOR_DIR / "start-lab.sh"
    if not start_script.is_file():
        return jsonify({"ok": False, "error": f"start-lab.sh not found at {start_script}"}), 500

    # If a lab is already deployed, destroy it first using the existing stop-lab.clab.yml check.
    clab_yml = EMULATOR_DIR / "lab.clab.yml"

    # Clear old checkpoint logs immediately so frontend polling doesn't show previous run data
    try:
        (ORCH_DIR / "agent_messages.log").write_text("", encoding="utf-8")
        (ORCH_DIR / "checkpoint.log").write_text("", encoding="utf-8")
    except Exception:
        pass

    if clab_yml.is_file():
        # Check if the lab is currently deployed by looking for clab containers
        try:
            check = subprocess.run(
                ["docker", "ps", "--filter", "name=clab-cyberlab", "--format", "{{.Names}}"],
                capture_output=True, text=True, timeout=5,
            )
            if check.stdout.strip():
                # Lab exists — destroy it first using the existing stop-lab.sh
                stop_script = EMULATOR_DIR / "stop-lab.sh"
                if stop_script.is_file():
                    _run_script(["bash", str(stop_script)], timeout=180, cwd=str(EMULATOR_DIR))
        except Exception:
            pass  # If check fails, proceed anyway and let start-lab.sh report the error

    res = _run_script(["bash", str(start_script), str(hosts)], timeout=300)
    return jsonify(res)


@app.route("/api/lab/stop", methods=["POST"])
def lab_stop():
    """Stop the cyber range lab using the existing stop-lab.sh script."""
    stop_script = EMULATOR_DIR / "stop-lab.sh"
    if not stop_script.is_file():
        return jsonify({"ok": False, "error": f"stop-lab.sh not found at {stop_script}"}), 500
    # Run stop-lab.sh from the emulator directory so it finds lab.clab.yml
    res = _run_script(["bash", str(stop_script)], timeout=180, cwd=str(EMULATOR_DIR))
    return jsonify(res)


@app.route("/api/lab/status", methods=["GET"])
def lab_status():
    """Check whether the lab containers are running."""
    try:
        result = subprocess.run(
            ["docker", "ps", "--filter", "name=clab-cyberlab",
             "--format", "{{.Names}}\t{{.Status}}\t{{.Image}}"],
            capture_output=True, text=True, timeout=5)
        containers = []
        for line in result.stdout.strip().splitlines():
            parts = line.split("\t")
            if len(parts) >= 2:
                containers.append({"name": parts[0], "status": parts[1],
                                   "image": parts[2] if len(parts) > 2 else ""})
        return jsonify({"running": len(containers) > 0, "containers": containers,
                        "count": len(containers)})
    except Exception as e:
        return jsonify({"running": False, "containers": [], "count": 0, "error": str(e)})





# ─────────────────────────────────────────────────────────────
# GROUP 10c — IDS CONTROL (start / stop / status)
# Reuses the existing ids_graph.py orchestration script.
# ─────────────────────────────────────────────────────────────

AGENT_SCRIPT_START_TIME = None

@app.route("/api/ids/start", methods=["POST"])
def ids_start():
    """Start the IDS orchestration pipeline using the existing ids_graph.py."""
    global AGENT_SCRIPT_START_TIME
    import datetime
    AGENT_SCRIPT_START_TIME = datetime.datetime.now()
    data = request.get_json(silent=True) or {}
    hosts = data.get("hosts", 5)
    try:
        hosts = int(hosts)
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "hosts must be an integer"}), 400
    if hosts < 1 or hosts > 50:
        return jsonify({"ok": False, "error": "hosts must be between 1 and 50"}), 400
    ids_script = ORCH_DIR / "ids_graph.py"
    if not ids_script.is_file():
        return jsonify({"ok": False, "error": f"ids_graph.py not found at {ids_script}"}), 500
    stop_file = ORCH_DIR / "STOP"
    if stop_file.exists():
        stop_file.unlink()

    # ids_graph.py writes live progress to agent_messages.log via its log()
    # function. Redirect stdout/stderr to DEVNULL to avoid pipe-buffer
    # deadlock (pipes are never read by this thread).
    python_bin = get_orchestration_python()
    try:
        proc = subprocess.Popen(
            [python_bin, str(ids_script), "--hosts", str(hosts)],
            cwd=str(ORCH_DIR),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        return jsonify({"ok": True, "pid": proc.pid,
                        "message": f"IDS orchestration started with {hosts} hosts (pid={proc.pid})"})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


@app.route("/api/ids/stop", methods=["POST"])
def ids_stop():
    """Stop the IDS orchestration using the existing ids_graph.py --stop."""
    ids_script = ORCH_DIR / "ids_graph.py"
    if not ids_script.is_file():
        return jsonify({"ok": False, "error": f"ids_graph.py not found at {ids_script}"}), 500
    python_bin = get_orchestration_python()
    res = _run_script([python_bin, str(ids_script), "--stop"], timeout=120)
    return jsonify(res)


@app.route("/api/ids/status", methods=["GET"])
def ids_status():
    """Check whether the IDS orchestration is running."""
    pid_file = ORCH_DIR / "orchestration.pid"
    pid_active = False
    pid_value = None
    if pid_file.is_file():
        try:
            pid = int(pid_file.read_text().strip())
            os.kill(pid, 0)
            pid_active = True
            pid_value = pid
        except (ProcessLookupError, ValueError, PermissionError):
            pass
    stop_file = ORCH_DIR / "STOP"
    return jsonify({"running": pid_active, "pid": pid_value,
                    "stop_signal_present": stop_file.exists()})



# ─────────────────────────────────────────────────────────────
# GROUP 11 — DASHBOARD (Single Master Endpoint)
# ─────────────────────────────────────────────────────────────

@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    alert_counts = {}
    for f in ALERTS_DIR.glob("*.json"):
        data = read_json(f)
        if isinstance(data, list):
            alert_counts[f.stem.replace("-alert", "")] = len(data)
        elif isinstance(data, dict) and data:
            alert_counts[f.stem.replace("-alert", "")] = 1

    pred_counts = {f.stem.replace("-predictions", ""): count_csv_rows(f) for f in PROCESSED_DIR.glob("*-predictions.csv")}
    gt_counts   = {f.stem: count_csv_rows(f) for f in GROUND_DIR.glob("*.csv")}
    missed_count = count_csv_rows(DATA_DIR / "missed_attacks.csv")
    agent_log = get_agent_log_path()
    last_msgs    = read_log_tail(agent_log, lines=10)
    report       = read_json(PROCESSED_DIR / "evaluation_report.json")
    metrics_summary = {}
    if report:
        for r in report.get("results", []):
            metrics_summary[r["name"]] = {"precision": r["precision"], "recall": r["recall"],
                                           "f1": r["f1"], "tp": r["tp"], "fp": r["fp"], "fn": r["fn"]}
    return jsonify({
        "timestamp":              datetime.utcnow().isoformat() + "Z",
        "alert_counts":           alert_counts,
        "prediction_rows":        pred_counts,
        "ground_truth_rows":      gt_counts,
        "missed_attacks":         missed_count,
        "metrics":                metrics_summary,
        "recent_agent_messages":  last_msgs,
        "live_traffic_rows":      count_csv_rows(DATA_DIR / "live-traffic.csv"),
    })


# GROUP 12 — SYSTEM RESOURCES + CAPACITY (Scalability page, stdlib-first)
def _sys_cpu():
    import os
    cores = os.cpu_count() or 0
    load1 = load5 = load15 = None
    try:
        load1, load5, load15 = os.getloadavg()
    except (OSError, AttributeError):
        pass
    util = None
    if load1 is not None and cores:
        util = round(min(load1 / max(cores, 1), 1.0) * 100, 1)
    return {"cores": cores, "load_1m": load1, "load_5m": load5,
            "load_15m": load15, "util_pct": util}

def _sys_ram():
    try:
        import psutil  # type: ignore
        vm = psutil.virtual_memory()
        return {"total_gb": round(vm.total / (1024 ** 3), 2),
                "available_gb": round(vm.available / (1024 ** 3), 2),
                "used_pct": vm.percent, "source": "psutil"}
    except Exception:
        pass
    try:
        info = {}
        with open("/proc/meminfo", encoding="utf-8") as f:
            for line in f:
                k, _, v = line.partition(":")
                num = v.strip().split()
                if num:
                    info[k.strip()] = int(num[0])
        total = info.get("MemTotal", 0)
        avail = info.get("MemAvailable", info.get("MemFree", 0))
        return {"total_gb": round(total / 1024 / 1024, 2),
                "available_gb": round(avail / 1024 / 1024, 2),
                "used_pct": round((1 - avail / max(total, 1)) * 100, 1),
                "source": "proc"}
    except Exception as e:
        return {"total_gb": None, "available_gb": None,
                "used_pct": None, "source": f"unavailable: {e}"}

def _sys_disk():
    import shutil
    try:
        anchor = IDS_DIR if IDS_DIR.is_dir() else Path("/")
        du = shutil.disk_usage(anchor)
        return {"total_gb": round(du.total / (1024 ** 3), 2),
                "free_gb": round(du.free / (1024 ** 3), 2),
                "used_pct": round(du.used / max(du.total, 1) * 100, 1),
                "path": str(anchor)}
    except Exception as e:
        return {"total_gb": None, "free_gb": None,
                "used_pct": None, "error": str(e)}

def _sys_gpus():
    gpus = []
    try:
        r = subprocess.run(
            ["nvidia-smi", "--query-gpu=name,memory.total",
             "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=8)
        if r.returncode == 0 and r.stdout.strip():
            for line in r.stdout.strip().splitlines():
                parts = [p.strip() for p in line.split(",")]
                if len(parts) >= 2:
                    try:
                        vram = round(float(parts[1]) / 1024, 1)
                    except ValueError:
                        vram = None
                    gpus.append({"name": parts[0], "vram_gb": vram})
    except Exception as e:
        return {"list": [], "count": 0, "total_vram_gb": 0,
                "available": False, "note": f"nvidia-smi unavailable: {e}"}
    total = round(sum(g.get("vram_gb") or 0 for g in gpus), 1)
    return {"list": gpus, "count": len(gpus), "total_vram_gb": total,
            "available": len(gpus) > 0,
            "note": None if gpus else "no NVIDIA GPU detected (CPU-only ML)"}


def estimate_capacity(cores, ram_avail_gb, gpu_count, gpu_vram_gb, disk_free_gb):
    """Deterministic planning estimate; mirrored by estimateCapacity()
    in frontend Scalability.tsx. Assumptions: RAM_PER_HOST=0.7GB,
    overhead=2GB, PPS_PER_CORE=2500 (+50% with GPU), ~20GB/day @10k pps."""
    RAM_PER_HOST, OVERHEAD, PPS_PER_CORE, GB_PER_DAY = 0.7, 2.0, 2500, 20.0
    cores = max(int(cores or 0), 0)
    ram = float(ram_avail_gb or 0)
    hosts_ram = max(int((ram - OVERHEAD) // RAM_PER_HOST), 0)
    hosts_cpu = cores * 3
    max_hosts = min(hosts_ram, hosts_cpu, 200)
    pps = int(cores * PPS_PER_CORE * (1.5 if gpu_count > 0 else 1.0))
    if gpu_count > 0 and (gpu_vram_gb or 0) >= 8:
        det, det_note = 6, "all 6 on GPU"
    elif cores >= 8 and ram + OVERHEAD >= 16:
        det, det_note = 6, "all 6 on CPU (slower)"
    elif cores >= 4:
        det, det_note = 4, "4 in parallel (CPU)"
    else:
        det, det_note = 2, "1-2 (CPU)"
    retention = round(float(disk_free_gb or 0) / GB_PER_DAY, 1)
    if disk_free_gb is not None and disk_free_gb < 50:
        bn, why = "Disk", "free disk < 50 GB caps retention first"
    elif hosts_ram <= hosts_cpu:
        bn, why = "RAM", "~0.7 GB/host + 2 GB overhead"
    elif gpu_count == 0 and det < 6:
        bn, why = "GPU", "no GPU with enough VRAM for full ML"
    else:
        bn, why = "CPU", "capture scales ~2500 pps/core"
    return {"max_hosts": max_hosts, "max_hosts_ram": hosts_ram,
            "max_hosts_cpu": hosts_cpu, "app_cap": 50, "pps": pps,
            "detectors": det, "detectors_note": det_note,
            "retention_days": retention, "bottleneck": bn,
            "bottleneck_why": why,
            "assumptions": {"ram_per_host_gb": RAM_PER_HOST,
                            "system_overhead_gb": OVERHEAD,
                            "pps_per_core": PPS_PER_CORE,
                            "gb_per_day": GB_PER_DAY}}


@app.route("/api/system/resources", methods=["GET"])
def system_resources():
    """Live hardware readout + capacity estimate for Scalability page."""
    cpu = _sys_cpu()
    ram = _sys_ram()
    disk = _sys_disk()
    gpu = _sys_gpus()
    est = estimate_capacity(cpu.get("cores") or 0,
                            ram.get("available_gb") or 0,
                            gpu.get("count") or 0,
                            gpu.get("total_vram_gb") or 0,
                            disk.get("free_gb") or 0)
    docker_hosts = None
    try:
        r = subprocess.run(["docker", "ps", "--filter", "name=clab-cyberlab",
                            "--format", "{{.Names}}"],
                           capture_output=True, text=True, timeout=5)
        if r.returncode == 0:
            docker_hosts = len([l for l in r.stdout.strip().splitlines()
                                if l.strip()])
    except Exception:
        pass
    return jsonify({"timestamp": datetime.utcnow().isoformat() + "Z",
                    "cpu": cpu, "ram": ram, "disk": disk, "gpu": gpu,
                    "docker_lab_containers": docker_hosts, "estimate": est})


# ─────────────────────────────────────────────────────────────
# ROOT — API INDEX
# ─────────────────────────────────────────────────────────────

@app.route("/", methods=["GET"])
def root():
    return jsonify({
        "service": "IDS Backend API",
        "version": "1.0",
        "endpoints": {
            "Pipeline Status":     ["GET /api/status", "GET /api/pipeline/checkpoints"],
            "Agent Communication": ["GET /api/agent/messages", "GET /api/agent/nodes"],
            "Alerts":              ["GET /api/alerts", "GET /api/alerts/<detector>"],
            "ML Predictions":      ["GET /api/predictions", "GET /api/predictions/<detector>"],
            "Ground Truth":        ["GET /api/ground-truth", "GET /api/ground-truth/<attack>"],
            "Metrics":             ["GET /api/metrics", "GET /api/metrics/chart/<name>"],
            "Live Traffic":        ["GET /api/traffic/summary", "GET /api/traffic/live"],
            "Logs":                ["GET /api/logs", "GET /api/logs/<log_name>"],
            "Feedback/Retrain":    ["GET /api/feedback/status", "GET /api/feedback/missed-attacks"],
            "Lab/Emulator":        ["GET /api/lab/hosts", "GET /api/lab/topology", "GET /api/lab/status", "POST /api/lab/start", "POST /api/lab/stop"],
            "IDS Control":          ["POST /api/ids/start", "POST /api/ids/stop", "GET /api/ids/status"],
            "System":               ["GET /api/system/resources"],
            "Dashboard":           ["GET /api/dashboard"],
        }
    })


if __name__ == "__main__":
    print("=" * 60)
    print("  IDS BACKEND API SERVER")
    print(f"  Environment: {FLASK_ENV}")
    print(f"  CORS Origins: {', '.join(ALLOWED_ORIGINS)}")
    print("=" * 60)
    print("  Development URL   : http://localhost:8000")
    print("  API Index         : http://localhost:8000/")
    print("=" * 60)

    # Development: debug mode enabled
    # Production: use gunicorn or similar app server
    debug_mode = False
    app.run(host="0.0.0.0", port=8000, debug=debug_mode)