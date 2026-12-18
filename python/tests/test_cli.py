"""CLI projection: commands, formats and exit codes."""

from __future__ import annotations

import json

from xprax.cli import Io, run

FAILING = '<p style="color:#777777;background:#ffffff">Delete account</p>'


def invoke(argv, cwd, tty=False):
    out: list[str] = []
    err: list[str] = []
    code = run(
        argv,
        Io(stdout=out.append, stderr=err.append, is_tty=tty, cwd=str(cwd)),
    )
    return code, "\n".join(out), "\n".join(err)


def test_help_version_and_capabilities(tmp_path):
    code, out, _ = invoke(["help"], tmp_path)
    assert code == 0 and "Usage: xprax" in out
    code, out, _ = invoke(["--version"], tmp_path)
    assert code == 0 and out.strip()
    code, out, _ = invoke(["capabilities"], tmp_path)
    assert code == 0
    capabilities = json.loads(out)
    assert [adapter["id"] for adapter in capabilities["adapters"]] == [
        "web",
        "flutter",
    ]
    assert capabilities["exits"]["2"].startswith("invalid invocation")


def test_init_writes_once(tmp_path):
    code, out, _ = invoke(["init", "--target", "web"], tmp_path)
    assert code == 0 and "wrote" in out
    code, out, _ = invoke(["init", "--target", "flutter"], tmp_path)
    assert code == 0 and "left unchanged" in out
    assert json.loads((tmp_path / "xprax.json").read_text())["targets"] == ["web"]
    code, _, err = invoke(["init", "--target", "nope"], tmp_path)
    assert code == 2 and "web or flutter" in err


def test_check_formats_and_exits(tmp_path):
    (tmp_path / "index.html").write_text(FAILING)
    code, out, err = invoke(["check", "."], tmp_path, tty=True)
    assert code == 1 and "FAIL web.text-contrast" in out and not err
    code, out, _ = invoke(["check", "."], tmp_path)
    assert code == 1
    document = json.loads(out)
    assert document["exit"] == 1
    assert document["findings"][0]["observed"]["ratio"] < 4.5
    code, out, _ = invoke(["check", ".", "--format", "ndjson"], tmp_path)
    assert code == 1
    lines = [json.loads(line) for line in out.splitlines() if line.strip()]
    assert [line["seq"] for line in lines] == list(range(len(lines)))
    assert lines[-1]["type"] == "finished"


def test_invalid_invocations_are_exit_two(tmp_path):
    for argv in (
        ["check", ".", "--format", "xml"],
        ["unknown"],
        ["check", "missing"],
        ["inspect"],
    ):
        code, _, err = invoke(argv, tmp_path)
        assert code == 2, argv
        assert json.loads(err.splitlines()[0])["exit"] == 2
    code, _, err = invoke(["studio", "--port", "70000"], tmp_path)
    assert code == 2
    assert "--port" in err


def test_inspect_and_fix_projections(tmp_path):
    (tmp_path / "index.html").write_text(FAILING)
    code, out, _ = invoke(["check", ".", "--format", "json"], tmp_path)
    reference = json.loads(out)["findings"][0]["id"]
    code, out, _ = invoke(["inspect", reference, ".", "--format", "json"], tmp_path)
    assert code == 0
    explanation = json.loads(out)
    assert explanation["rule"]["id"] == "web.text-contrast"
    assert explanation["location"]["file"] == "index.html"
    code, out, _ = invoke(["fix", ".", "--format", "json"], tmp_path)
    assert code == 0
    summary = json.loads(out)
    assert summary["mode"] == "preview"
    assert summary["plans"][0]["before"] == "#777777"
    assert summary["plans"][0]["after"] == "#767676"
    assert (tmp_path / "index.html").read_text() == FAILING


def test_inspect_resolves_the_selected_target(tmp_path):
    (tmp_path / "one").mkdir()
    (tmp_path / "two").mkdir()
    (tmp_path / "one" / "index.html").write_text(
        '<p style="color:#777777;background:#fff">one</p>'
    )
    (tmp_path / "two" / "index.html").write_text(
        '<p style="color:#999999;background:#fff">two</p>'
    )
    code, out, _ = invoke(
        ["check", ".", "--target", "web:two", "--format", "json"], tmp_path
    )
    reference = json.loads(out)["findings"][0]["id"]
    code, out, _ = invoke(
        ["inspect", reference, ".", "--target", "web:two", "--format", "json"],
        tmp_path,
    )
    assert code == 0
    explanation = json.loads(out)
    assert explanation["location"]["file"] == "index.html"
    assert explanation["observed"]["text"] == "#999999"


def test_broken_pipe_is_not_a_false_pass(tmp_path):
    (tmp_path / "index.html").write_text(FAILING)
    calls = {"count": 0}
    errors: list[str] = []

    def stdout(text: str) -> None:
        calls["count"] += 1
        if calls["count"] > 1:
            raise BrokenPipeError("consumer closed")

    code = run(
        ["check", ".", "--format", "ndjson"],
        Io(stdout=stdout, stderr=errors.append, is_tty=False, cwd=str(tmp_path)),
    )
    assert code == 2
    assert errors
