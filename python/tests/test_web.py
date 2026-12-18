"""Web adapter and the M92 external-project gate."""

from __future__ import annotations

from pathlib import Path

import pytest

from xprax.check import check_project
from xprax.discover import UsageError

EXAMPLE = """<!doctype html>
<html lang="en"><body>
  <p style="font:400 16px sans-serif;color:#777777;background-color:#FFFFFF">Delete account</p>
</body></html>"""


def test_first_web_check_fails_then_passes(make_project):
    failing = make_project({"index.html": EXAMPLE})
    result = check_project(str(failing))
    assert result.exit == 1
    assert len(result.findings) == 1
    finding = result.findings[0]
    assert finding.rule_id == "web.text-contrast"
    assert finding.observed["text"] == "#777777"
    assert finding.observed["surface"] == "#ffffff"
    assert finding.source.file == "index.html"
    assert finding.source.line == 3
    assert "p[1]" in (finding.source.element or "")
    assert finding.id == (
        f"web.text-contrast:index.html:{finding.source.line}:{finding.source.column}"
    )
    passing = make_project({"index.html": EXAMPLE.replace("#777777", "#767676")})
    result = check_project(str(passing))
    assert result.exit == 0
    assert result.findings == []
    assert result.summary["checked"] == 1


def test_m92_gate_fail_pass_runtime(make_project):
    failing = make_project(
        {
            "index.html": '<p style="font-size:16px;color:#777777;background:#ffffff">x</p>'
        }
    )
    assert check_project(str(failing)).exit == 1
    passing = make_project(
        {
            "index.html": '<p style="font-size:16px;color:#767676;background:#ffffff">x</p>'
        }
    )
    assert check_project(str(passing)).exit == 0
    runtime = make_project(
        {
            "index.html": '<p style="font-size:16px;color:#777777;background:var(--theme)">x</p>'
        }
    )
    result = check_project(str(runtime))
    assert result.exit == 2
    assert result.findings == []
    assert result.gaps


def test_shared_css_and_mixed_outcomes(make_project):
    root = make_project(
        {
            "site/index.html": '<link rel="stylesheet" href="shared.css"><p class="muted">a</p>',
            "site/shared.css": ".muted{color:#777777;background:#ffffff}",
            "other/index.html": '<p style="color:#000000;background:#ffffff">b</p>',
        }
    )
    result = check_project(str(root))
    assert result.exit == 1
    assert len(result.findings) == 1
    assert result.findings[0].source.file == "index.html"
    assert len(result.projects) == 2
    assert {project.exit for project in result.projects} == {0, 1}


def test_absent_target_is_explicit(make_project):
    root = make_project({"index.html": EXAMPLE})
    with pytest.raises(UsageError, match="No project matches"):
        check_project(str(root), target="web:absent")


def test_read_only_and_project_scripts_never_run(make_project, snapshot_tree):
    root = make_project(
        {
            "site/index.html": EXAMPLE,
            "site/package.json": '{"scripts":{"postinstall":"touch sentinel"}}',
        }
    )
    before = snapshot_tree(root)
    check_project(str(root))
    assert not (root / "site" / "sentinel").exists()
    assert snapshot_tree(root) == before


def test_boundary_custom_property_and_hidden(make_project):
    boundary = make_project(
        {
            "index.html": '<p style="color:#777777;background:#fff">a</p>'
            '<p style="color:#767676;background:#fff">b</p>'
        }
    )
    result = check_project(str(boundary))
    assert len(result.findings) == 1
    ratio = result.findings[0].observed["ratio"]
    assert f"{ratio:.1f}" == "4.5"
    assert ratio < 4.5
    shared = make_project(
        {
            "index.html": "<style>:root{--ink:#777777} p{color:var(--ink);"
            "background-color:#ffffff}</style><p>shared</p>"
        }
    )
    result = check_project(str(shared))
    assert result.exit == 1
    assert result.findings[0].observed["text"] == "#777777"
    hidden = make_project(
        {"index.html": '<p hidden style="color:#777777;background:#fff">hidden</p>'}
    )
    result = check_project(str(hidden))
    assert result.findings == []
    assert result.summary["checked"] == 0
    assert result.exit == 2


def test_gradient_and_alpha_are_gaps_never_guesses(make_project):
    root = make_project(
        {
            "index.html": '<div style="background:linear-gradient(#fff,#000)">'
            '<p style="color:#777777">x</p></div>'
            '<p style="color:#77777780;background:#fff">alpha</p>'
        }
    )
    result = check_project(str(root))
    assert result.exit == 2
    assert result.findings == []
    assert len(result.gaps) >= 2


def test_unicode_prefix_and_crlf_preserve_coordinates(make_project):
    prefix = "<p>Ünïcode ✓</p>\n"
    root = make_project({"index.html": prefix + EXAMPLE.split("\n", 2)[2]})
    result = check_project(str(root))
    assert result.exit == 1
    assert result.findings[0].source.line == 2
    crlf = make_project(
        {"index.html": ("<p>ok</p>\r\n" + EXAMPLE.split("\n", 2)[2]).encode()}
    )
    result = check_project(str(crlf))
    assert result.exit == 1


def test_linked_stylesheet_outside_root_is_a_gap(make_project, tmp_path: Path):
    outside = tmp_path / "outside.css"
    outside.write_text("p{color:#777777;background:#fff}")
    root = make_project(
        {"index.html": '<link rel="stylesheet" href="../outside.css"><p>x</p>'}
    )
    result = check_project(str(root))
    assert result.exit == 2
    assert any("outside the project or missing" in gap.summary for gap in result.gaps)
