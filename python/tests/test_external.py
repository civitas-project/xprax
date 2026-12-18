"""M97: one valid, one defective and one inconclusive input per capability."""

from __future__ import annotations

import json

from xprax.cli import Io, run
from xprax.external import (
    project_digest,
    run_a11y,
    run_design,
    run_interaction,
    run_visual,
)


def passing(root):
    return {"index.html": '<p style="color:#000;background:#fff">ok</p>'}


# --- design ---------------------------------------------------------------
def test_design_policy(make_project):
    root = make_project(
        {"index.html": '<p style="color:#767676;background:#ffffff">x</p>'}
    )
    policy = {"tokens": {"#767676": "color.muted"}, "allowed": ["color.muted"]}
    assert run_design(str(root), policy).exit == 0
    policy["allowed"] = ["color.other"]
    result = run_design(str(root), policy)
    assert result.exit == 1
    assert result.findings[0].rule_id == "design.token-policy"
    # A one-off color without a declared token is not a defect.
    one_off = {"tokens": {"#123456": "color.other"}, "allowed": []}
    assert run_design(str(root), one_off).exit == 0
    dynamic = make_project({"index.html": '<p style="color:var(--theme)">x</p>'})
    result = run_design(str(dynamic), policy)
    assert result.exit == 2
    assert any(gap.kind == "dynamic" for gap in result.gaps)


# --- accessibility --------------------------------------------------------
def test_accessible_names(make_project):
    valid = make_project(
        {
            "index.html": '<span id="label">Save changes</span><button aria-labelledby="label">x</button>'
        }
    )
    result = run_a11y(str(valid))
    assert not [f for f in result.findings if f.rule_id == "a11y.accessible-name"]
    defective = make_project({"index.html": "<button><svg></svg></button>"})
    result = run_a11y(str(defective))
    assert any(f.rule_id == "a11y.accessible-name" for f in result.findings)
    missing = make_project(
        {"index.html": '<button aria-labelledby="absent">x</button>'}
    )
    result = run_a11y(str(missing))
    assert result.exit == 2
    assert any("missing id" in gap.summary for gap in result.gaps)
    dynamic = make_project(
        {
            "index.html": '<span id="label">{{ name }}</span><button aria-labelledby="label">x</button>'
        }
    )
    result = run_a11y(str(dynamic))
    assert result.exit == 2
    assert any("dynamic" in gap.summary for gap in result.gaps)


# --- interaction ----------------------------------------------------------
def trace_for(root, **overrides):
    value = {
        "schemaVersion": 1,
        "host": "xprax-interaction/1",
        "complete": True,
        "sourceDigest": project_digest(str(root)),
        "actions": [
            {
                "action": "confirm",
                "effects": 1,
                "focusBefore": "#ok",
                "focusAfter": "#ok",
                "complete": True,
            }
        ],
    }
    value.update(overrides)
    return value


def test_interaction_trace(make_project):
    root = make_project(passing(None))
    valid = run_interaction(str(root), trace_for(root))
    assert not [f for f in valid.findings if f.rule_id == "interaction.effects"]
    defective = run_interaction(
        str(root),
        trace_for(
            root,
            actions=[
                {
                    "action": "confirm",
                    "effects": 2,
                    "focusBefore": "#ok",
                    "focusAfter": None,
                    "complete": True,
                }
            ],
        ),
    )
    assert any(f.rule_id == "interaction.effects" for f in defective.findings)
    wrong_host = run_interaction(str(root), trace_for(root, host="other/1"))
    assert wrong_host.exit == 2
    stale = run_interaction(str(root), trace_for(root, sourceDigest="0" * 64))
    assert stale.exit == 2
    assert any("stale" in gap.summary for gap in stale.gaps)
    incomplete = run_interaction(str(root), trace_for(root, complete=False))
    assert incomplete.exit == 2


# --- visual ---------------------------------------------------------------
def snapshot(
    *, visibility="measured", scrollable=False, required=True, content=(120, 80)
):
    return {
        "schemaVersion": 1,
        "viewport": [100, 100],
        "elements": [
            {
                "source": {"file": "index.html", "line": 1},
                "visibility": visibility,
                "scrollable": scrollable,
                "required": required,
                "bounds": {"width": content[0], "height": content[1]},
                "content": list(content),
            }
        ],
    }


def test_visual_bounds(make_project):
    root = make_project(passing(None))
    clean = run_visual(str(root), snapshot(content=(80, 80)))
    assert not [f for f in clean.findings if f.rule_id == "visual.clipping"]
    clipped = run_visual(str(root), snapshot())
    assert any(f.rule_id == "visual.clipping" for f in clipped.findings)
    scrolled = run_visual(str(root), snapshot(scrollable=True))
    assert not [f for f in scrolled.findings if f.rule_id == "visual.clipping"]
    absent = run_visual(str(root), snapshot(visibility="unknown"))
    assert absent.exit == 2
    assert any("measured" in gap.summary for gap in absent.gaps)


# --- CLI and MCP recheck --------------------------------------------------
def test_cli_recheck(tmp_path):
    (tmp_path / "index.html").write_text("<button>x</button>")
    out: list[str] = []
    code = run(
        ["a11y", ".", "--format", "json"],
        Io(stdout=out.append, stderr=out.append, is_tty=False, cwd=str(tmp_path)),
    )
    assert code == 1
    document = json.loads("\n".join(out))
    assert document["findings"][0]["ruleId"] == "a11y.accessible-name"


def test_mcp_recheck(make_project):
    import io as stdio

    from xprax.mcp import Server, serve

    root = make_project({"index.html": "<button>x</button>"})
    request = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": "a11y_check", "arguments": {}},
    }
    sink = stdio.StringIO()
    serve(
        Server(str(root)),
        stdio.StringIO(json.dumps(request) + "\n"),
        lambda line: sink.write(line + "\n"),
    )
    reply = json.loads(sink.getvalue())
    document = json.loads(reply["result"]["content"][0]["text"])
    assert document["findings"][0]["ruleId"] == "a11y.accessible-name"
