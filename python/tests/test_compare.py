"""Comparison against an explicit baseline: line shifts, repairs and unknowns."""

from __future__ import annotations

from xprax.check import check_project
from xprax.compare import compare, snapshot


def baseline_of(root):
    return snapshot(check_project(str(root)))


def test_shared_color_two_findings_then_repair_one(make_project):
    root = make_project(
        {
            "site/index.html": '<link rel="stylesheet" href="shared.css"><p class="muted">a</p>',
            "site/about.html": '<link rel="stylesheet" href="shared.css"><p class="muted">b</p>',
            "site/shared.css": ".muted{color:#767676;background:#ffffff}",
        }
    )
    assert check_project(str(root)).exit == 0
    (root / "site/shared.css").write_text(".muted{color:#777777;background:#ffffff}")
    # The prior snapshot is the two affected findings, not the clean state.
    baseline = baseline_of(root)
    assert len(baseline["findings"]) == 2
    # An unrelated line insertion must not change identity.
    index = root / "site/index.html"
    index.write_text("\n\n" + index.read_text())
    shifted = compare(baseline, check_project(str(root)))
    assert shifted["introduced"] == []
    assert len(shifted["persistent"]) == 2
    assert shifted["exit"] == 0
    # Repair one file only.
    index.write_text(
        '<link rel="stylesheet" href="shared.css">'
        '<p class="muted" style="color:#767676">a</p>'
    )
    repaired = compare(baseline, check_project(str(root)))
    assert len(repaired["resolved"]) == 1
    assert len(repaired["persistent"]) == 1
    # A dynamic replacement for the other turns it into a gap, not a repair.
    about = root / "site/about.html"
    about.write_text(
        '<link rel="stylesheet" href="shared.css">'
        '<p class="muted" style="background:var(--missing)">b</p>'
    )
    dynamic = compare(baseline, check_project(str(root)))
    assert len(dynamic["resolved"]) == 1
    assert dynamic["persistent"] == []
    assert len(dynamic["unverified"]) == 1
    assert dynamic["exit"] == 2


def test_a_deleted_target_cannot_prove_a_repair(make_project):
    root = make_project(
        {"site/index.html": '<p style="color:#777777;background:#fff">a</p>'}
    )
    baseline = baseline_of(root)
    (root / "site/index.html").unlink()
    report = compare(baseline, check_project(str(root)))
    assert report["resolved"] == []
    assert len(report["unverified"]) == 1
    assert "no longer covered" in report["unverified"][0]["reason"]


def test_ambiguous_identity_is_unknown(make_project):
    root = make_project(
        {"index.html": '<p style="color:#777777;background:#fff">a</p>'}
    )
    baseline = baseline_of(root)
    baseline["findings"].append(dict(baseline["findings"][0]))
    report = compare(baseline, check_project(str(root)))
    assert report["resolved"] == []
    assert report["unverified"]


def test_incremental_session_matches_a_full_scan(make_project):
    from xprax.session import Session

    root = make_project(
        {"index.html": '<p style="color:#767676;background:#fff">a</p>'}
    )
    baseline = baseline_of(root)
    session = Session()
    assert check_project(str(root), session=session).exit == 0
    (root / "index.html").write_text('<p style="color:#777777;background:#fff">a</p>')
    incremental = check_project(str(root), session=session)
    assert session.stats()["hits"] + session.stats()["misses"] >= 1
    full = check_project(str(root))
    first = compare(baseline, incremental)
    second = compare(baseline, full)
    assert first["introduced"] == second["introduced"]
    assert first["exit"] == second["exit"]


def test_invalid_baseline_is_rejected(tmp_path):
    import json

    import pytest

    from xprax.compare import load_baseline

    path = tmp_path / "bad.json"
    path.write_text(json.dumps({"schemaVersion": 99}))
    with pytest.raises(ValueError):
        load_baseline(str(path))
