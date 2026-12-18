"""Retained evidence: exact references, content digests and bounded storage."""

from __future__ import annotations

from xprax.check import check_project
from xprax.evidence import DIRECTORY, lookup, save


def test_current_stale_and_missing(make_project):
    root = make_project(
        {"index.html": '<p style="color:#777777;background:#fff">a</p>'}
    )
    assert lookup(str(root), "web.text-contrast")["status"] == "missing"
    result = check_project(str(root))
    saved = save(result, str(root))
    assert saved["references"]
    reference = saved["references"][0]
    found = lookup(str(root), reference)
    assert found["status"] == "current"
    assert found["excerpt"].startswith("<p")
    assert found["finding"]["id"] == reference
    (root / "index.html").write_text(
        '<p style="color:#777777;background:#000000">a</p>'
    )
    stale = lookup(str(root), reference)
    assert stale["status"] == "stale"
    assert stale["message"].endswith("rescan required.")
    assert "finding" not in stale


def test_snapshots_are_bounded_and_idempotent(make_project):
    root = make_project(
        {"index.html": '<p style="color:#777777;background:#fff">a</p>'}
    )
    first = save(check_project(str(root)), str(root))
    second = save(check_project(str(root)), str(root))
    assert first["saved"] == second["saved"]
    for index in range(8):
        (root / "index.html").write_text(
            f'<p style="color:#777777;background:#ffffff">a{index}</p>'
        )
        save(check_project(str(root)), str(root))
    files = list((root / DIRECTORY).glob("snapshot-*.json"))
    assert len(files) <= 5


def test_ambiguous_prefix_is_reported(make_project):
    root = make_project(
        {
            "index.html": '<p style="color:#777777;background:#fff">a</p>'
            '<p style="color:#777777;background:#fff">b</p>'
        }
    )
    saved = save(check_project(str(root)), str(root))
    assert len(saved["references"]) == 2
    prefix = "web.text-contrast:index.html"
    assert all(item.startswith(prefix) for item in saved["references"])
    found = lookup(str(root), prefix)
    assert found["status"] == "ambiguous"
