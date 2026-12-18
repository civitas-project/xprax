"""MCP stdio: legacy tools keep their contract, project scope stays enforced."""

from __future__ import annotations

import io as stdio
import json

from xprax.mcp import Server, serve

FAILING = '<p style="color:#777777;background:#ffffff">Delete account</p>'


def session(root, requests):
    source = stdio.StringIO("\n".join(json.dumps(item) for item in requests) + "\n")
    sink = stdio.StringIO()
    serve(Server(str(root)), source, lambda line: sink.write(line + "\n"))
    return [json.loads(line) for line in sink.getvalue().splitlines() if line]


def test_handshake_and_tool_inventory(make_project):
    root = make_project({"index.html": FAILING})
    replies = session(
        root,
        [
            {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}},
            {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
            {"jsonrpc": "2.0", "id": 3, "method": "ping", "params": {}},
        ],
    )
    assert replies[0]["result"]["protocolVersion"] == "2025-06-18"
    names = [tool["name"] for tool in replies[1]["result"]["tools"]]
    for legacy in (
        "dialog_context",
        "contrast",
        "text_contrast_v1",
        "alpha_contrast",
        "gradient_contrast",
        "identity_palette",
        "propose_tokens",
        "confirmation_context",
    ):
        assert legacy in names
    assert replies[2]["result"] == {}


def test_project_check_is_scoped_and_cannot_write(make_project):
    root = make_project({"index.html": FAILING})
    replies = session(
        root,
        [
            {
                "jsonrpc": "2.0",
                "id": 1,
                "method": "tools/call",
                "params": {"name": "project_check", "arguments": {}},
            },
            {
                "jsonrpc": "2.0",
                "id": 2,
                "method": "tools/call",
                "params": {"name": "project_check", "arguments": {"path": "../"}},
            },
            {
                "jsonrpc": "2.0",
                "id": 3,
                "method": "tools/call",
                "params": {"name": "write", "arguments": {}},
            },
            {
                "jsonrpc": "2.0",
                "id": 4,
                "method": "tools/call",
                "params": {"name": "project_check", "arguments": {"path": 1}},
            },
        ],
    )
    checked = json.loads(replies[0]["result"]["content"][0]["text"])
    assert checked["exit"] == 1
    assert replies[1]["error"]["code"] == -32602
    assert replies[2]["error"]["code"] == -32602
    assert replies[3]["error"]["code"] == -32602


def test_legacy_contrast_tools(tmp_path):
    replies = session(
        tmp_path,
        [
            {
                "jsonrpc": "2.0",
                "id": 1,
                "method": "tools/call",
                "params": {
                    "name": "contrast",
                    "arguments": {"text": "#777777", "surface": "#ffffff"},
                },
            },
            {
                "jsonrpc": "2.0",
                "id": 2,
                "method": "tools/call",
                "params": {
                    "name": "text_contrast_v1",
                    "arguments": {"text": "#777777", "surface": "#ffffff"},
                },
            },
            {
                "jsonrpc": "2.0",
                "id": 3,
                "method": "tools/call",
                "params": {
                    "name": "contrast",
                    "arguments": {"text": "red", "surface": "#ffffff"},
                },
            },
            {
                "jsonrpc": "2.0",
                "id": 4,
                "method": "tools/call",
                "params": {
                    "name": "alpha_contrast",
                    "arguments": {"text": "#77777780", "surface": "#ffffff"},
                },
            },
            {
                "jsonrpc": "2.0",
                "id": 5,
                "method": "tools/call",
                "params": {
                    "name": "identity_palette",
                    "arguments": {"color": "#777777", "palette": ["#767676"]},
                },
            },
            {
                "jsonrpc": "2.0",
                "id": 6,
                "method": "tools/call",
                "params": {
                    "name": "gradient_contrast",
                    "arguments": {"text": "#777777", "stops": ["#ffffff", "#ffffff"]},
                },
            },
        ],
    )
    plain = json.loads(replies[0]["result"]["content"][0]["text"])
    assert plain["ratio"] < 4.5 and plain["minimum"] == 4.5
    identity = json.loads(replies[1]["result"]["content"][0]["text"])
    assert identity["verdict"] == "fail" and identity["diagnostic"] == "below-threshold"
    assert replies[2]["error"]["code"] == -32602
    assert json.loads(replies[3]["result"]["content"][0]["text"])["ratio"] < 4.5
    assert json.loads(replies[4]["result"]["content"][0]["text"])["pass"] is False
    assert json.loads(replies[5]["result"]["content"][0]["text"])["verdict"] == "fail"


def test_protocol_errors_and_notifications(tmp_path):
    source = stdio.StringIO(
        "{not json\n"
        + json.dumps({"jsonrpc": "2.0", "id": None, "method": 1})
        + "\n"
        + json.dumps({"jsonrpc": "2.0", "method": "ping"})
        + "\n"
        + json.dumps({"jsonrpc": "2.0", "id": 9, "method": "missing"})
        + "\n"
    )
    sink = stdio.StringIO()
    serve(Server(str(tmp_path)), source, lambda line: sink.write(line + "\n"))
    replies = [json.loads(line) for line in sink.getvalue().splitlines()]
    assert replies[0]["error"]["code"] == -32700
    assert replies[1]["error"]["code"] == -32600
    assert replies[2]["error"]["code"] == -32601
    assert len(replies) == 3


def test_evidence_and_changed_only_review_tools(make_project):
    import io as stdio

    from xprax.check import check_project
    from xprax.compare import snapshot
    from xprax.evidence import save

    root = make_project(
        {"index.html": '<p style="color:#777777;background:#fff">a</p>'}
    )
    saved = save(check_project(str(root)), str(root))
    baseline = root / "baseline.json"
    baseline.write_text(json.dumps(snapshot(check_project(str(root)))))
    requests = [
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {
                "name": "evidence_lookup",
                "arguments": {"reference": saved["references"][0]},
            },
        },
        {
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/call",
            "params": {
                "name": "changed_only_review",
                "arguments": {"baseline": "baseline.json"},
            },
        },
    ]
    sink = stdio.StringIO()
    serve(
        Server(str(root)),
        stdio.StringIO("\n".join(json.dumps(item) for item in requests) + "\n"),
        lambda line: sink.write(line + "\n"),
    )
    replies = [json.loads(line) for line in sink.getvalue().splitlines()]
    evidence = json.loads(replies[0]["result"]["content"][0]["text"])
    assert evidence["status"] == "current"
    review = json.loads(replies[1]["result"]["content"][0]["text"])
    assert review["introduced"] == []
    assert len(review["persistent"]) == 1
    (root / "index.html").write_text('<p style="color:#777777;background:#000">a</p>')
    replies = session(
        root,
        [
            {
                "jsonrpc": "2.0",
                "id": 3,
                "method": "tools/call",
                "params": {
                    "name": "evidence_lookup",
                    "arguments": {"reference": saved["references"][0]},
                },
            }
        ],
    )
    stale = json.loads(replies[0]["result"]["content"][0]["text"])
    assert stale["status"] == "stale"
    assert replies[0]["result"]["isError"] is True
