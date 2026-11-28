"""
Vafa AI Coding Engine — Persistent Localhost Microservice (127.0.0.1:8765).
Exposes JSON and SSE endpoints consumed exclusively by the Express server (`server.ts`).
Handles neural training, multi-agent code generation, SQLite persistence, sandbox execution,
security logs, and real ZIP / Android source bundle generation.
"""

import difflib
import hashlib
import json
import os
import secrets
import shutil
import subprocess
import tempfile
import time
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List
from urllib.parse import parse_qs, urlparse

from .agents import VafaOrchestrator, build_project_zip
from .db import get_conn, hash_password, init_db, log_security_event, verify_password
from .neural_lm import VafaMicroTransformer
from .provider_layer import check_provider_health, list_providers, set_default_provider, upsert_provider

BASE_DIR = Path(__file__).resolve().parent.parent
REGISTRY_PATH = Path(__file__).resolve().parent / "training" / "model_registry.json"
ARTIFACTS_DIR = BASE_DIR / "build_artifacts"

init_db()
ORCHESTRATOR = VafaOrchestrator()

# Ensure initial training run is recorded in model_runs
def _ensure_initial_model_run() -> None:
    conn = get_conn()
    cnt = conn.execute("SELECT COUNT(*) FROM model_runs").fetchone()[0]
    if cnt == 0:
        metrics = ORCHESTRATOR.model.train_corpus()
        conn.execute(
            """
            INSERT INTO model_runs (model_name, epochs, samples_count, final_loss, vocab_size, params_count, duration_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "Vafa-Micro Transformer v1",
                int(metrics["epochs"]),
                int(metrics["samples"]),
                float(metrics["final_loss"]),
                int(metrics["vocab_size"]),
                int(metrics["params_count"]),
                float(metrics["duration_ms"]),
                time.time(),
            ),
        )
        conn.commit()
    conn.close()


_ensure_initial_model_run()

SAFE_SANDBOX_COMMANDS = {"python3", "node", "ls", "pwd", "echo", "cat"}


class VafaWorkerHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        return

    def _read_json(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw) if raw else {}

    def _send_json(self, status: int, data: Any) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, path: Path, download_name: str, content_type: str = "application/zip") -> None:
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Disposition", f'attachment; filename="{download_name}"')
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/health":
            self._send_json(
                200,
                {
                    "status": "ok",
                    "engine": "Vafa AI Coding Engine",
                    "external_ai_dependency": False,
                    "vocab_size": ORCHESTRATOR.model.tokenizer.vocab_size,
                    "params_count": ORCHESTRATOR.model.param_count(),
                },
            )
            return

        if path == "/projects":
            conn = get_conn()
            rows = conn.execute(
                "SELECT * FROM projects ORDER BY updated_at DESC"
            ).fetchall()
            out = []
            for r in rows:
                d = dict(r)
                d["stack"] = json.loads(d.pop("stack_json", "[]"))
                d["test_report"] = json.loads(d.pop("last_test_report") or "{}")
                d["security_report"] = json.loads(d.pop("last_security_report") or "{}")
                file_count = conn.execute(
                    "SELECT COUNT(*) FROM project_files WHERE project_id = ?", (d["id"],)
                ).fetchone()[0]
                d["file_count"] = file_count
                out.append(d)
            conn.close()
            self._send_json(200, {"projects": out})
            return

        if path.startswith("/projects/"):
            parts = [p for p in path.split("/") if p]
            if len(parts) == 3 and parts[2] == "diff":
                pid = parts[1]
                qs = parse_qs(parsed.query)
                v1 = int(qs.get("v1", [0])[0])
                v2 = int(qs.get("v2", [0])[0])
                conn = get_conn()
                rows = conn.execute(
                    "SELECT id, version_tag, snapshot_json FROM project_versions WHERE project_id = ? ORDER BY id DESC",
                    (pid,),
                ).fetchall()
                conn.close()
                ver_map = {r["id"]: r for r in rows}
                if len(rows) < 2 and (not v1 or not v2):
                    self._send_json(200, {"diffs": [], "message": "Need at least 2 versions to compare"})
                    return
                if not v1 or not v2:
                    r_new, r_old = rows[0], rows[1]
                else:
                    r_new, r_old = ver_map.get(v2), ver_map.get(v1)
                if not r_new or not r_old:
                    self._send_json(404, {"error": "Version not found"})
                    return
                old_files = {f["path"]: f["content"] for f in json.loads(r_old["snapshot_json"])}
                new_files = {f["path"]: f["content"] for f in json.loads(r_new["snapshot_json"])}
                all_paths = sorted(set(old_files.keys()) | set(new_files.keys()))
                diffs = []
                for p_name in all_paths:
                    a = old_files.get(p_name, "").splitlines(keepends=True)
                    b = new_files.get(p_name, "").splitlines(keepends=True)
                    diff_text = "".join(
                        difflib.unified_diff(a, b, fromfile=f"{r_old['version_tag']}/{p_name}", tofile=f"{r_new['version_tag']}/{p_name}")
                    )
                    if diff_text:
                        diffs.append({"path": p_name, "diff": diff_text})
                self._send_json(200, {"from": r_old["version_tag"], "to": r_new["version_tag"], "diffs": diffs})
                return

            if len(parts) == 2:
                pid = parts[1]
                conn = get_conn()
                proj = conn.execute("SELECT * FROM projects WHERE id = ?", (pid,)).fetchone()
                if not proj:
                    conn.close()
                    self._send_json(404, {"error": "Project not found"})
                    return
                files = [
                    dict(r)
                    for r in conn.execute(
                        "SELECT path, language, content, sha256, updated_at FROM project_files WHERE project_id = ? ORDER BY path",
                        (pid,),
                    ).fetchall()
                ]
                versions = [
                    dict(r)
                    for r in conn.execute(
                        "SELECT id, version_tag, summary, created_at FROM project_versions WHERE project_id = ? ORDER BY id DESC",
                        (pid,),
                    ).fetchall()
                ]
                messages = [
                    dict(r)
                    for r in conn.execute(
                        "SELECT id, role, content, agent_trace_json, created_at FROM messages WHERE project_id = ? ORDER BY id ASC",
                        (pid,),
                    ).fetchall()
                ]
                conn.close()
                d = dict(proj)
                d["stack"] = json.loads(d.pop("stack_json", "[]"))
                d["test_report"] = json.loads(d.pop("last_test_report") or "{}")
                d["security_report"] = json.loads(d.pop("last_security_report") or "{}")
                self._send_json(200, {"project": d, "files": files, "versions": versions, "messages": messages})
                return

        if path == "/messages/search":
            qs = parse_qs(parsed.query)
            q = str(qs.get("q", [""])[0]).strip()
            conn = get_conn()
            if not q:
                rows = conn.execute(
                    "SELECT m.id, m.project_id, m.role, m.content, m.created_at, p.name as project_name FROM messages m LEFT JOIN projects p ON m.project_id = p.id ORDER BY m.id DESC LIMIT 30"
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT m.id, m.project_id, m.role, m.content, m.created_at, p.name as project_name FROM messages m LEFT JOIN projects p ON m.project_id = p.id WHERE m.content LIKE ? ORDER BY m.id DESC LIMIT 40",
                    (f"%{q}%",),
                ).fetchall()
            conn.close()
            self._send_json(200, {"results": [dict(r) for r in rows]})
            return

        if path == "/providers":
            self._send_json(200, {"providers": list_providers()})
            return

        if path == "/notifications":
            conn = get_conn()
            rows = conn.execute("SELECT * FROM notifications ORDER BY id DESC LIMIT 20").fetchall()
            conn.close()
            self._send_json(200, {"notifications": [dict(r) for r in rows]})
            return

        if path == "/models":
            registry = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
            conn = get_conn()
            runs = [
                dict(r)
                for r in conn.execute("SELECT * FROM model_runs ORDER BY id DESC LIMIT 12").fetchall()
            ]
            rag_docs = [
                dict(r)
                for r in conn.execute("SELECT id, title, domain, language, tags FROM rag_documents ORDER BY created_at DESC").fetchall()
            ]
            feedback_count = conn.execute("SELECT COUNT(*) FROM feedback_samples WHERE approved_for_training = 1").fetchone()[0]
            conn.close()
            self._send_json(
                200,
                {
                    "active_model": {
                        "name": "Vafa-Micro Transformer v1",
                        "vocab_size": ORCHESTRATOR.model.tokenizer.vocab_size,
                        "params_count": ORCHESTRATOR.model.param_count(),
                        "trained_epochs": ORCHESTRATOR.model.trained_epochs,
                        "last_loss": ORCHESTRATOR.model.last_loss,
                        "training_samples": ORCHESTRATOR.model.training_samples,
                        "approved_feedback_samples": feedback_count,
                    },
                    "registry": registry,
                    "runs": runs,
                    "rag_documents": rag_docs,
                },
            )
            return

        if path == "/security/logs":
            conn = get_conn()
            logs = [
                dict(r)
                for r in conn.execute("SELECT * FROM security_events ORDER BY id DESC LIMIT 50").fetchall()
            ]
            conn.close()
            self._send_json(200, {"events": logs})
            return

        if path == "/build/environment":
            tools = {
                "python3": shutil.which("python3") is not None,
                "node": shutil.which("node") is not None,
                "git": shutil.which("git") is not None,
                "java": shutil.which("java") is not None,
                "gradle": shutil.which("gradle") is not None,
                "android_sdk": shutil.which("sdkmanager") is not None,
                "flutter": shutil.which("flutter") is not None,
            }
            self._send_json(200, {"tools": tools, "cpu_cores": os.cpu_count() or 2})
            return

        if path.startswith("/build/zip/"):
            pid = path.split("/build/zip/", 1)[1].strip("/")
            out_zip = ARTIFACTS_DIR / f"{pid}.zip"
            build_project_zip(pid, out_zip)
            if not out_zip.exists():
                self._send_json(404, {"error": "Archive build failed"})
                return
            self._send_file(out_zip, f"{pid}.zip")
            return

        if path == "/build/android-source":
            android_dir = BASE_DIR / "android_app"
            out_zip = ARTIFACTS_DIR / "vafa_code_ai_android_source.zip"
            out_zip.parent.mkdir(parents=True, exist_ok=True)
            with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as zf:
                for file_path in android_dir.rglob("*"):
                    if file_path.is_file():
                        zf.write(file_path, arcname=f"android_app/{file_path.relative_to(android_dir)}")
            self._send_file(out_zip, "vafa_code_ai_android_source.zip")
            return

        if path == "/build/full-platform":
            out_zip = ARTIFACTS_DIR / "vafa_code_ai_complete_platform.zip"
            out_zip.parent.mkdir(parents=True, exist_ok=True)
            include_roots = ["vafa_engine", "android_app", "src", "server.ts", "package.json", "index.html", "tsconfig.json", "vite.config.ts", "README.md", ".github", "Dockerfile.android"]
            with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as zf:
                for item in include_roots:
                    p = BASE_DIR / item
                    if p.is_file():
                        zf.write(p, arcname=item)
                    elif p.is_dir():
                        for fp in p.rglob("*"):
                            if fp.is_file() and "__pycache__" not in str(fp) and "node_modules" not in str(fp):
                                zf.write(fp, arcname=str(fp.relative_to(BASE_DIR)))
            self._send_file(out_zip, "vafa_code_ai_complete_platform.zip")
            return

        self._send_json(404, {"error": "Unknown worker endpoint"})

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        body = self._read_json()

        if path == "/auth/login":
            email = str(body.get("email", "")).strip().lower()
            password = str(body.get("password", ""))
            conn = get_conn()
            user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
            if not user or not verify_password(password, user["password_hash"]):
                conn.close()
                log_security_event("auth_failed", "medium", email or "unknown", "Invalid login credentials")
                self._send_json(401, {"error": "Invalid email or password"})
                return
            token = secrets.token_urlsafe(32)
            now = time.time()
            conn.execute(
                "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
                (token, user["id"], now + 86400 * 7, now),
            )
            conn.commit()
            conn.close()
            self._send_json(
                200,
                {
                    "token": token,
                    "user": {
                        "id": user["id"],
                        "email": user["email"],
                        "name": user["name"],
                        "role": user["role"],
                        "preferred_lang": user["preferred_lang"],
                    },
                },
            )
            return

        if path == "/auth/register":
            email = str(body.get("email", "")).strip().lower()
            name = str(body.get("name", "")).strip() or "Developer"
            password = str(body.get("password", ""))
            if not email or len(password) < 6:
                self._send_json(400, {"error": "Valid email and password (min 6 chars) required"})
                return
            conn = get_conn()
            if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
                conn.close()
                self._send_json(409, {"error": "Email already registered"})
                return
            uid = f"user_{secrets.token_hex(6)}"
            now = time.time()
            conn.execute(
                "INSERT INTO users (id, email, name, role, password_hash, preferred_lang, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (uid, email, name, "developer", hash_password(password), "fa", now),
            )
            token = secrets.token_urlsafe(32)
            conn.execute(
                "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
                (token, uid, now + 86400 * 7, now),
            )
            conn.commit()
            conn.close()
            self._send_json(
                201,
                {
                    "token": token,
                    "user": {"id": uid, "email": email, "name": name, "role": "developer", "preferred_lang": "fa"},
                },
            )
            return

        if path == "/chat/stream":
            prompt = str(body.get("prompt", "")).strip()
            project_id = body.get("project_id")
            if not prompt:
                self._send_json(400, {"error": "Prompt is required"})
                return

            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()

            def emit_sse(ev: Dict[str, Any]) -> None:
                chunk = f"event: agent\ndata: {json.dumps(ev, ensure_ascii=False)}\n\n".encode("utf-8")
                self.wfile.write(chunk)
                self.wfile.flush()

            try:
                result = ORCHESTRATOR.run_pipeline(prompt=prompt, project_id=project_id, emit=emit_sse)
                done_chunk = f"event: complete\ndata: {json.dumps(result, ensure_ascii=False)}\n\n".encode("utf-8")
                self.wfile.write(done_chunk)
                self.wfile.flush()
            except Exception as exc:
                err_chunk = f"event: error\ndata: {json.dumps({'error': str(exc)})}\n\n".encode("utf-8")
                self.wfile.write(err_chunk)
                self.wfile.flush()
            return

        if path == "/projects/save-file":
            pid = str(body.get("project_id", ""))
            fpath = str(body.get("path", "")).lstrip("/")
            content = str(body.get("content", ""))
            language = str(body.get("language", "text"))
            if not pid or not fpath or ".." in fpath:
                self._send_json(400, {"error": "Invalid project_id or file path"})
                return
            conn = get_conn()
            sha = hashlib.sha256(content.encode("utf-8")).hexdigest()
            now = time.time()
            conn.execute(
                """
                INSERT INTO project_files (project_id, path, language, content, sha256, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(project_id, path) DO UPDATE SET content=excluded.content, sha256=excluded.sha256, updated_at=excluded.updated_at
                """,
                (pid, fpath, language, content, sha, now),
            )
            conn.execute("UPDATE projects SET updated_at = ? WHERE id = ?", (now, pid))
            conn.commit()
            conn.close()
            self._send_json(200, {"saved": True, "path": fpath, "sha256": sha})
            return

        if path == "/projects/delete-file":
            pid = str(body.get("project_id", ""))
            fpath = str(body.get("path", ""))
            conn = get_conn()
            conn.execute("DELETE FROM project_files WHERE project_id = ? AND path = ?", (pid, fpath))
            conn.commit()
            conn.close()
            self._send_json(200, {"deleted": True})
            return

        if path == "/projects/rollback":
            pid = str(body.get("project_id", ""))
            vid = int(body.get("version_id", 0))
            conn = get_conn()
            ver = conn.execute(
                "SELECT snapshot_json, version_tag FROM project_versions WHERE id = ? AND project_id = ?",
                (vid, pid),
            ).fetchone()
            if not ver:
                conn.close()
                self._send_json(404, {"error": "Version not found"})
                return
            files = json.loads(ver["snapshot_json"])
            now = time.time()
            conn.execute("DELETE FROM project_files WHERE project_id = ?", (pid,))
            for f in files:
                sha = hashlib.sha256(f["content"].encode("utf-8")).hexdigest()
                conn.execute(
                    "INSERT INTO project_files (project_id, path, language, content, sha256, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (pid, f["path"], f["language"], f["content"], sha, now),
                )
            conn.commit()
            conn.close()
            self._send_json(200, {"rolled_back_to": ver["version_tag"], "file_count": len(files)})
            return

        if path == "/sandbox/run":
            pid = str(body.get("project_id", ""))
            cmd_line = str(body.get("command", "")).strip()
            if not cmd_line:
                self._send_json(400, {"error": "Command is required"})
                return
            parts = cmd_line.split()
            exe = parts[0]
            if exe not in SAFE_SANDBOX_COMMANDS or any(ch in cmd_line for ch in (";", "&&", "|", "`", "$(")):
                log_security_event("sandbox_blocked", "high", pid or "terminal", f"Blocked unsafe command: {cmd_line}")
                self._send_json(
                    403,
                    {"error": f"Command '{exe}' is blocked by Vafa Sandbox Policy. Allowed: {', '.join(sorted(SAFE_SANDBOX_COMMANDS))}"},
                )
                return

            conn = get_conn()
            files = conn.execute(
                "SELECT path, content FROM project_files WHERE project_id = ?", (pid,)
            ).fetchall()
            conn.close()

            with tempfile.TemporaryDirectory(prefix="vafa_run_") as tmpdir:
                root = Path(tmpdir)
                for f in files:
                    target = root / f["path"]
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_text(f["content"], encoding="utf-8")
                try:
                    t0 = time.time()
                    proc = subprocess.run(
                        parts,
                        cwd=str(root),
                        capture_output=True,
                        text=True,
                        timeout=5,
                    )
                    dur = round((time.time() - t0) * 1000, 1)
                    self._send_json(
                        200,
                        {
                            "exit_code": proc.returncode,
                            "stdout": proc.stdout,
                            "stderr": proc.stderr,
                            "duration_ms": dur,
                        },
                    )
                except subprocess.TimeoutExpired:
                    self._send_json(408, {"error": "Execution timed out (5s limit)"})
            return

        if path == "/models/train":
            epochs = min(max(int(body.get("epochs", 40)), 5), 120)
            conn = get_conn()
            fb_rows = conn.execute(
                "SELECT prompt, domain FROM feedback_samples WHERE approved_for_training = 1"
            ).fetchall()
            extra = [(r["prompt"], r["domain"]) for r in fb_rows]
            metrics = ORCHESTRATOR.model.train_corpus(extra_samples=extra, epochs=epochs)
            conn.execute(
                """
                INSERT INTO model_runs (model_name, epochs, samples_count, final_loss, vocab_size, params_count, duration_ms, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "Vafa-Micro Transformer v1",
                    int(metrics["epochs"]),
                    int(metrics["samples"]),
                    float(metrics["final_loss"]),
                    int(metrics["vocab_size"]),
                    int(metrics["params_count"]),
                    float(metrics["duration_ms"]),
                    time.time(),
                ),
            )
            conn.commit()
            conn.close()
            self._send_json(200, {"trained": True, "metrics": metrics})
            return

        if path == "/feedback":
            prompt = str(body.get("prompt", "")).strip()
            domain = str(body.get("domain", "utility"))
            stack = str(body.get("stack", "html-js"))
            rating = int(body.get("rating", 5))
            note = str(body.get("correction_note", "")).strip()
            conn = get_conn()
            conn.execute(
                """
                INSERT INTO feedback_samples (prompt, domain, stack, rating, correction_note, approved_for_training, created_at)
                VALUES (?, ?, ?, ?, ?, 1, ?)
                """,
                (prompt, domain, stack, rating, note, time.time()),
            )
            conn.commit()
            conn.close()
            self._send_json(201, {"saved": True})
            return

        if path == "/projects/favorite":
            pid = str(body.get("project_id", ""))
            conn = get_conn()
            conn.execute("UPDATE projects SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END WHERE id = ?", (pid,))
            conn.commit()
            conn.close()
            self._send_json(200, {"updated": True})
            return

        if path == "/projects/archive":
            pid = str(body.get("project_id", ""))
            archived = 1 if body.get("archived", True) else 0
            conn = get_conn()
            conn.execute("UPDATE projects SET is_archived = ? WHERE id = ?", (archived, pid))
            conn.commit()
            conn.close()
            self._send_json(200, {"updated": True})
            return

        if path == "/projects/rename":
            pid = str(body.get("project_id", ""))
            new_name = str(body.get("name", "")).strip()
            if not pid or not new_name:
                self._send_json(400, {"error": "Project ID and name required"})
                return
            conn = get_conn()
            conn.execute("UPDATE projects SET name = ?, updated_at = ? WHERE id = ?", (new_name, time.time(), pid))
            conn.commit()
            conn.close()
            self._send_json(200, {"renamed": True})
            return

        if path == "/projects/delete":
            pid = str(body.get("project_id", ""))
            conn = get_conn()
            conn.execute("DELETE FROM projects WHERE id = ?", (pid,))
            conn.commit()
            conn.close()
            self._send_json(200, {"deleted": True})
            return

        if path == "/providers":
            res = upsert_provider(body)
            self._send_json(201, {"provider": res})
            return

        if path == "/providers/activate":
            pid = str(body.get("provider_id", ""))
            ok = set_default_provider(pid)
            self._send_json(200 if ok else 404, {"activated": ok})
            return

        if path == "/providers/test":
            pid = str(body.get("provider_id", ""))
            self._send_json(200, check_provider_health(pid))
            return

        if path == "/notifications/read":
            conn = get_conn()
            conn.execute("UPDATE notifications SET is_read = 1")
            conn.commit()
            conn.close()
            self._send_json(200, {"ok": True})
            return

        if path == "/analyze/code-review":
            pid = str(body.get("project_id", ""))
            conn = get_conn()
            rows = conn.execute(
                "SELECT path, language, content FROM project_files WHERE project_id = ?", (pid,)
            ).fetchall()
            conn.close()
            files_list = [dict(r) for r in rows]
            sec = ORCHESTRATOR.security_agent.scan(files_list)
            dbg = ORCHESTRATOR.debug_agent.verify_syntax(files_list)
            self._send_json(200, {"security": sec, "debug": dbg})
            return

        self._send_json(404, {"error": "Unknown endpoint"})


def run_worker(port: int = 8765) -> None:
    server = ThreadingHTTPServer(("127.0.0.1", port), VafaWorkerHandler)
    print(f"Vafa AI Coding Engine worker listening on 127.0.0.1:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    run_worker()
