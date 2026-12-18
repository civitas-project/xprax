"""Studio host: assets, API, SSE, rescan generations and shutdown."""

from __future__ import annotations

import http.client
import json
import time
import urllib.error
import urllib.request

import pytest

from xprax.studio import start_studio

FAILING = '<p style="color:#777777;background:#ffffff">Delete account</p>'


@pytest.fixture
def studio(make_project):
    root = make_project({"index.html": FAILING})
    instance = start_studio(str(root), port=0, open_browser=False)
    yield instance
    instance.stop()


def get(studio, path):
    with urllib.request.urlopen(studio.url.rstrip("/") + path, timeout=5) as reply:
        return reply.status, reply.headers, reply.read()


def test_assets_and_api(studio):
    status, headers, body = get(studio, "/")
    assert status == 200 and b"<html" in body.lower()
    assert "text/html" in headers["Content-Type"]
    status, _, body = get(studio, "/app.js")
    assert status == 200 and b"xprax" in body.lower()
    status, headers, body = get(studio, "/api/result")
    state = json.loads(body)
    assert headers["Cache-Control"] == "no-store"
    assert state["exit"] == 1
    assert state["findings"][0]["ruleId"] == "web.text-contrast"
    _, _, body = get(studio, "/api/capabilities")
    assert json.loads(body)["api"] == "studio"


def test_only_the_asset_whitelist_is_served(studio, make_project):
    (make_project({"secret.txt": "private"}) / "secret.txt").exists()
    with pytest.raises(urllib.error.HTTPError) as missing:
        get(studio, "/secret.txt")
    assert missing.value.code == 404
    connection = http.client.HTTPConnection("127.0.0.1", studio.port, timeout=5)
    connection.request("GET", "/..%2f..%2fetc/passwd")
    assert connection.getresponse().status == 404
    connection.close()


def test_rescan_is_single_flight_with_one_pending_rerun(studio):
    before = studio.stats()["generation"]
    connection = http.client.HTTPConnection("127.0.0.1", studio.port, timeout=5)
    for _ in range(2):
        connection.request("POST", "/api/rescan")
        reply = connection.getresponse()
        assert reply.status == 202
        reply.read()
    connection.close()
    deadline = time.time() + 10
    while studio.api.state.scanning and time.time() < deadline:
        time.sleep(0.05)
    generation = studio.stats()["generation"]
    # Requests coalesce into at most one pending rerun; scans never overlap.
    assert before < generation <= before + 2
    assert studio.api.state.scanning is False


def test_sse_sends_the_current_state(studio):
    with urllib.request.urlopen(
        studio.url.rstrip("/") + "/api/events", timeout=5
    ) as reply:
        first = reply.readline().decode().rstrip("\n")
        assert reply.readline() in (b"\n", b"\r\n")
    assert first.startswith("data: ")
    event = json.loads(first[len("data: ") :])
    assert event["type"] == "result"
    assert event["state"]["exit"] == 1


def test_stop_closes_the_socket(studio):
    url = studio.url
    studio.stop()
    with pytest.raises(urllib.error.URLError):
        urllib.request.urlopen(url, timeout=2)
