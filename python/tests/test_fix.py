"""Guarded repair: preview, apply, refusal and byte-exact preservation."""

from __future__ import annotations

import hashlib
import os

from xprax.check import check_project
from xprax.fix import apply_plan, fix_project, plan_diff, plan_fixes

FAILING = '<p style="color:#777777;background:#ffffff">Delete account</p>'


def test_preview_leaves_the_tree_identical(make_project):
    root = make_project({"index.html": FAILING})
    index = root / "index.html"
    before = index.read_bytes()
    outcome = fix_project(str(root), apply=False, run_id="fix")
    assert outcome.mode == "preview"
    assert len(outcome.plans) == 1
    assert outcome.plans[0].before == "#777777"
    assert outcome.plans[0].after == "#767676"
    assert '-<p style="color:#777777' in plan_diff(outcome.plans[0])
    assert index.read_bytes() == before


def test_apply_is_idempotent_and_preserves_mode(make_project):
    root = make_project({"index.html": FAILING})
    index = root / "index.html"
    index.chmod(0o640)
    mode = index.stat().st_mode
    outcome = fix_project(str(root), apply=True)
    assert outcome.applied[0]["applied"] is True
    assert "#767676" in index.read_text()
    assert index.stat().st_mode == mode
    assert outcome.result.exit == 0
    second = fix_project(str(root), apply=True)
    assert second.plans == []
    assert second.applied == []
    assert second.exit == 0


def test_stale_digest_and_moved_range_are_refused(make_project):
    root = make_project({"index.html": FAILING})
    index = root / "index.html"
    result = check_project(str(root))
    plans, _ = plan_fixes(result, str(root))
    index.write_text(FAILING.replace("Delete", "Remove"))
    stale = apply_plan(plans[0])
    assert stale["applied"] is False
    assert stale["reason"] == "source changed since the plan"
    current = index.read_bytes()
    digest = hashlib.sha256(current).hexdigest()
    moved = apply_plan(
        type(plans[0])(
            **{
                **plans[0].__dict__,
                "digest": digest,
                "start": plans[0].start + 1,
                "end": plans[0].end + 1,
            }
        )
    )
    assert moved["applied"] is False
    assert moved["reason"] == "range no longer holds the expected text"
    assert index.read_bytes() == current


def test_shared_literals_and_symlinks_are_refused(make_project, tmp_path):
    root = make_project(
        {
            "index.html": "<style>p{color:#777777}</style>"
            '<p style="color:#777777;background:#fff">a</p>'
            '<p style="color:#777777;background:#fff">b</p>'
        }
    )
    outside = tmp_path / "outside.html"
    outside.write_text(FAILING)
    os.symlink(outside, root / "linked.html")
    result = check_project(str(root))
    plans, refused = plan_fixes(result, str(root))
    assert plans == []
    assert (
        len([entry for entry in refused if "shared or ambiguous" in entry.reason]) == 2
    )
    assert any(entry.reason == "symlinked source" for entry in refused)


def test_css_only_color_is_not_repairable(make_project):
    root = make_project(
        {
            "index.html": "<style>p{color:#777777;background:#ffffff}</style><p>styled</p>"
        }
    )
    plans, refused = plan_fixes(check_project(str(root)), str(root))
    assert plans == []
    assert refused[0].reason == "not a directly authored foreground literal"


def test_unicode_prefix_repair_uses_byte_offsets(make_project):
    prefix = "<p>Ünïcode ✓</p>\n"
    root = make_project({"index.html": prefix + FAILING})
    index = root / "index.html"
    outcome = fix_project(str(root), apply=True)
    assert outcome.applied[0]["applied"] is True
    text = index.read_text()
    assert text.startswith(prefix)
    assert "#767676" in text
    assert "#777777" not in text


def test_crlf_bytes_are_preserved(make_project):
    root = make_project({"index.html": ("<p>ok</p>\r\n" + FAILING + "\r\n").encode()})
    index = root / "index.html"
    outcome = fix_project(str(root), apply=True)
    assert outcome.applied[0]["applied"] is True
    raw = index.read_bytes()
    assert raw.count(b"\r\n") == 2
    assert b"#767676" in raw


def test_two_plans_for_one_file_serialize_on_the_digest(make_project):
    root = make_project(
        {
            "index.html": '<p style="color:#777777;background:#fff">a</p>'
            '<p style="color:#999999;background:#fff">b</p>'
        }
    )
    outcome = fix_project(str(root), apply=False)
    assert len(outcome.plans) == 2
    first = apply_plan(outcome.plans[0])
    second = apply_plan(outcome.plans[1])
    assert first["applied"] is True
    # The second plan was made against the old bytes: concurrent edits are not
    # silently applied on top of a changed file.
    assert second["applied"] is False
    assert second["reason"] == "source changed since the plan"


def test_a_failed_atomic_write_leaves_the_original(make_project):
    root = make_project({"index.html": FAILING})
    index = root / "index.html"
    plans, _ = plan_fixes(check_project(str(root)), str(root))
    before = index.read_bytes()
    index.chmod(0o444)
    index.parent.chmod(0o555)
    try:
        applied = apply_plan(plans[0])
        assert applied["applied"] is False
    finally:
        index.parent.chmod(0o755)
        index.chmod(0o644)
    assert index.read_bytes() == before


def test_apply_reports_the_actual_remaining_result(make_project):
    root = make_project(
        {
            "index.html": '<p style="color:#777777;background:#fff">a</p>'
            '<p style="color:#999999;background:#fff">b</p>'
        }
    )
    outcome = fix_project(str(root), apply=True)
    assert any(entry["applied"] for entry in outcome.applied)
    # The second pair still fails after the re-evaluation: the exit is real.
    assert outcome.result.exit == 1
    assert len(outcome.result.findings) == 1
