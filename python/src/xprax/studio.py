"""Local Studio host: prebuilt Solid assets plus the scoped read-only API.

The Python host mirrors the Bun host: loopback only, exact asset whitelist,
no-store JSON, SSE updates, single-flight rescans and a session cache of static
extraction. The CLI evaluation is the authority; the UI never decides pass.
"""

from __future__ import annotations

import json
import os
import threading
import time
import webbrowser
from dataclasses import dataclass, field
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse

from . import __version__
from .check import check_project
from .domain import EvaluationResult
from .session import Session

ASSETS = ("index.html", "app.js", "app.css")
CAPABILITIES = {"schemaVersion": "1", "api": "studio", "version": __version__}


@dataclass
class StudioState:
    result: EvaluationResult
    generation: int = 0
    scanning: bool = False
    error: str | None = None

    def payload(self) -> dict[str, Any]:
        return {
            "generation": self.generation,
            "scanning": self.scanning,
            "error": self.error,
            "root": self.result.root,
            "scope": self.result.target,
            "projects": [
                {
                    "id": project.id,
                    "kind": project.kind,
                    "exit": project.exit,
                    "summary": {
                        "checked": project.checked,
                        "findings": len(project.findings),
                        "gaps": len(project.gaps),
                    },
                }
                for project in self.result.projects
            ],
            "exit": self.result.exit,
            "summary": self.result.summary,
            "findings": [finding.to_dict() for finding in self.result.findings],
            "gaps": [gap.to_dict() for gap in self.result.gaps],
            "limitations": self.result.limitations,
        }


class StudioApi:
    def __init__(self, root: str) -> None:
        self.root = os.path.abspath(root)
        self.session = Session()
        self.lock = threading.Lock()
        self.state = StudioState(result=check_project(self.root, session=self.session))
        self.listeners: set[Any] = set()
        self.watched: dict[str, float | None] = {}
        self.closed = False
        self._pending = False
        self._running: threading.Thread | None = None
        self._watch_files()
        self._watcher = threading.Thread(target=self._watch, daemon=True)
        self._watcher.start()

    # -- events ------------------------------------------------------------
    def _broadcast(self, event: dict[str, Any]) -> None:
        with self.lock:
            listeners = list(self.listeners)
        for listener in listeners:
            try:
                listener(event)
            except Exception:
                with self.lock:
                    self.listeners.discard(listener)

    def subscribe(self, listener):
        with self.lock:
            self.listeners.add(listener)
        return lambda: self.listeners.discard(listener)

    # -- scanning ----------------------------------------------------------
    def _scan(self) -> None:
        with self.lock:
            self.state.generation += 1
            generation = self.state.generation
            self.state.scanning = True
        self._broadcast({"type": "rescan", "generation": generation, "scanning": True})
        try:
            result = check_project(self.root, session=self.session)
            with self.lock:
                if self.closed:
                    return
                self.state.result = result
                self.state.scanning = False
                self.state.error = None
            self._watch_files()
        except Exception as error:
            with self.lock:
                if self.closed:
                    return
                self.state.scanning = False
                self.state.error = str(error)
        self._broadcast(
            {
                "type": "result",
                "generation": generation,
                "state": self.state.payload(),
            }
        )

    def rescan(self) -> None:
        with self.lock:
            if self.closed:
                return
            self._pending = True
            if self._running is not None:
                return
            thread = threading.Thread(target=self._drain, daemon=True)
            self._running = thread
            thread.start()

    def _drain(self) -> None:
        while True:
            with self.lock:
                if not self._pending or self.closed:
                    self._running = None
                    return
                self._pending = False
            self._scan()

    # -- watching ----------------------------------------------------------
    def _watch_files(self) -> None:
        result = self.state.result
        files = set(result.files)
        for project in result.projects:
            files.add(project.root)
            files.update(project.inputs)
        files.add(os.path.join(result.root, "xprax.json"))
        watched: dict[str, float | None] = {}
        for file in sorted(files):
            try:
                watched[file] = os.stat(file).st_mtime_ns
            except OSError:
                watched[file] = None
        with self.lock:
            self.watched = watched

    def _watch(self) -> None:
        while True:
            time.sleep(0.25)
            with self.lock:
                if self.closed:
                    return
                watched = dict(self.watched)
            changed = False
            for file, previous in watched.items():
                try:
                    current = os.stat(file).st_mtime_ns
                except OSError:
                    current = None
                if current != previous:
                    changed = True
                    break
            if changed:
                time.sleep(0.06)
                self.rescan()

    def stats(self) -> dict[str, int]:
        return {"watchers": len(self.watched), "generation": self.state.generation}

    def close(self) -> None:
        with self.lock:
            self.closed = True
            self.listeners.clear()


def _assets_directory(option: str | None = None) -> Path:
    if option:
        return Path(option)
    return Path(__file__).resolve().parent / "assets"


@dataclass
class Studio:
    url: str
    port: int
    server: ThreadingHTTPServer
    api: StudioApi = field(repr=False)
    _thread: threading.Thread = field(repr=False)

    def stop(self) -> None:
        self.api.close()
        self.server.shutdown()
        self.server.server_close()
        self._thread.join(timeout=5)

    def stats(self) -> dict[str, int]:
        return self.api.stats()


def _handler(api: StudioApi, assets: Path):
    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, *args: Any) -> None:  # silence stderr spam
            return

        def _send(
            self,
            status: int,
            body: bytes = b"",
            content_type: str | None = None,
            headers: dict[str, str] | None = None,
        ) -> None:
            self.send_response(status)
            if content_type:
                self.send_header("Content-Type", content_type)
            for key, value in (headers or {}).items():
                self.send_header(key, value)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if body:
                self.wfile.write(body)

        def _json(self, value: Any, status: int = 200) -> None:
            self._send(
                status,
                json.dumps(value, separators=(",", ":")).encode(),
                "application/json",
                {"Cache-Control": "no-store"},
            )

        def _not_found(self) -> None:
            self._send(HTTPStatus.NOT_FOUND, b"Not found", "text/plain")

        def _path(self) -> str | None:
            raw = urlparse(self.path).path
            try:
                path = unquote(raw)
            except ValueError:
                return None
            if (
                ".." in path
                or "\\" in path
                or "\0" in path
                or any(part in raw.lower() for part in ("%2e", "%2f", "%5c"))
            ):
                return None
            return path

        def do_GET(self) -> None:
            path = self._path()
            if path is None:
                return self._not_found()
            if path == "/api/result":
                return self._json(api.state.payload())
            if path == "/api/capabilities":
                return self._json(CAPABILITIES)
            if path == "/api/events":
                return self._events()
            name = "index.html" if path == "/" else path[1:]
            if name not in ASSETS:
                return self._not_found()
            file = assets / name
            if not file.is_file():
                return self._not_found()
            types = {
                ".html": "text/html; charset=utf-8",
                ".js": "text/javascript; charset=utf-8",
                ".css": "text/css; charset=utf-8",
            }
            return self._send(
                HTTPStatus.OK, file.read_bytes(), types.get(file.suffix, "text/plain")
            )

        def do_POST(self) -> None:
            path = self._path()
            if path != "/api/rescan":
                return (
                    self._send(HTTPStatus.METHOD_NOT_ALLOWED, b"Method not allowed")
                    if path in {"/api/result", "/api/capabilities", "/api/events"}
                    else self._not_found()
                )
            length = int(self.headers.get("Content-Length") or 0)
            if length:
                self.rfile.read(length)
            api.rescan()
            return self._json({"accepted": True}, HTTPStatus.ACCEPTED)

        def _events(self) -> None:
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            queue: list[dict[str, Any]] = []
            ready = threading.Condition()

            def listener(event: dict[str, Any]) -> None:
                with ready:
                    queue.append(event)
                    ready.notify()

            unsubscribe = api.subscribe(listener)
            try:
                initial = {
                    "type": "result",
                    "generation": api.state.generation,
                    "state": api.state.payload(),
                }
                self.wfile.write(
                    f"data: {json.dumps(initial, separators=(',', ':'))}\n\n".encode()
                )
                self.wfile.flush()
                while not api.closed:
                    with ready:
                        if not queue:
                            ready.wait(1.0)
                        pending = list(queue)
                        queue.clear()
                    for event in pending:
                        self.wfile.write(
                            f"data: {json.dumps(event, separators=(',', ':'))}\n\n".encode()
                        )
                        self.wfile.flush()
                    if not pending:
                        time.sleep(0.05)
            except (BrokenPipeError, ConnectionResetError):
                return
            finally:
                unsubscribe()

    return Handler


def start_studio(
    root: str,
    port: int = 0,
    open_browser: bool = False,
    assets: str | None = None,
    opener=None,
) -> Studio:
    api = StudioApi(root)
    directory = _assets_directory(assets)
    handler = _handler(api, directory)
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    except OSError:
        if port == 0:
            api.close()
            raise
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    server.daemon_threads = True
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_address[1]}/"
    if open_browser:
        opened = True
        try:
            opened = opener(url) if opener is not None else webbrowser.open(url)
        except Exception:
            opened = False
        if opened is False:
            import sys

            print(
                f"xprax studio: could not open a browser; visit {url}", file=sys.stderr
            )
    return Studio(
        url=url, port=server.server_address[1], server=server, api=api, _thread=thread
    )
