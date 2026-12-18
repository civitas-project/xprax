"""Flutter static extraction: M90 sibling regression and M93 shared semantics."""

from __future__ import annotations

from xprax.check import check_project

APP = "name: app\n"


def dart(body: str) -> dict[str, str]:
    return {"app/pubspec.yaml": APP, "app/lib/main.dart": body}


def text(ink: str, extra: str = "") -> str:
    return f"Text('Hello', style: TextStyle(color: Color(0xFF{ink}){extra}));"


def test_m90_sibling_color_is_never_the_surface(make_project):
    root = make_project(
        dart(
            """Widget build(BuildContext context) => Scaffold(
  backgroundColor: Color(0xFF000000),
  body: Column(children: [
    ColoredBox(color: Color(0xFFFFFFFF), child: SizedBox()),
    Text('Hello', style: TextStyle(color: Color(0xFF777777))),
  ]),
);
"""
        )
    )
    result = check_project(str(root))
    for finding in result.findings:
        assert finding.observed["surface"] != "#ffffff"
    assert result.summary["checked"] + len(result.gaps) > 0


def test_without_a_provable_ancestor_the_result_is_a_gap(make_project):
    root = make_project(
        dart(f"""Widget build() => Column(children: [
  ColoredBox(color: Color(0xFFFFFFFF), child: SizedBox()),
  {text("777777")}
]);
""")
    )
    result = check_project(str(root))
    assert result.findings == []
    assert result.summary["checked"] == 0
    assert result.exit == 2
    assert result.gaps[0].summary == "No constant surface color"


def test_enclosing_surface_through_nesting(make_project):
    root = make_project(
        dart(f"""Widget build() => ColoredBox(
  color: Color(0xFFFFFFFF),
  child: Padding(
    padding: EdgeInsets.zero,
    child: {text("777777")}
  ),
);
""")
    )
    result = check_project(str(root))
    assert len(result.findings) == 1
    assert result.findings[0].observed == {
        "text": "#777777",
        "surface": "#ffffff",
        "ratio": result.findings[0].observed["ratio"],
    }


def test_adjacent_texts_keep_their_own_styles(make_project):
    root = make_project(
        dart(f"""Widget build() => Column(children: [
  {text("777777", ", backgroundColor: Color(0xFFFFFFFF)")}
  {text("777777", ", backgroundColor: Color(0xFF000000)")}
]);
""")
    )
    result = check_project(str(root))
    assert result.summary["checked"] == 2
    assert len(result.findings) == 1
    assert result.findings[0].observed["surface"] == "#ffffff"


def test_comments_and_strings_cannot_supply_structure(make_project):
    root = make_project(
        dart(f"""// ColoredBox(color: Color(0xFFFFFFFF), child: ...
const note = "ColoredBox(color: Color(0xFFFFFFFF))";
Widget build() => {text("777777")}
""")
    )
    result = check_project(str(root))
    assert result.findings == []
    assert result.gaps[0].summary == "No constant surface color"


def test_dynamic_and_alpha_values_stay_incomplete(make_project):
    dynamic = make_project(
        dart(f"""Widget build(BuildContext context) => ColoredBox(
  color: Theme.of(context).colorScheme.surface,
  child: {text("777777")}
);
""")
    )
    result = check_project(str(dynamic))
    assert result.findings == []
    assert result.exit == 2
    assert "dynamic theme value" in result.gaps[0].summary
    alpha = make_project(
        dart(
            "Widget build() => ColoredBox(color: Color(0x80FFFFFF), "
            f"child: {text('777777')});\n"
        )
    )
    result = check_project(str(alpha))
    assert result.findings == []
    assert result.gaps[0].summary == "Alpha colors are not composited"


def test_equivalent_web_and_flutter_pairs_agree(make_project):
    for ink in ("#777777", "#767676"):
        root = make_project(
            {
                "site/index.html": f'<p style="color:{ink};background:#ffffff">text</p>',
                **dart(
                    "import 'package:flutter/material.dart';\n"
                    "Widget build() => Text('Hello', style: TextStyle("
                    f"color: Color(0xFF{ink[1:]}), backgroundColor: Color(0xFFFFFFFF)));\n"
                ),
            }
        )
        result = check_project(str(root))
        web = next(item for item in result.projects if item.kind == "web")
        flutter = next(item for item in result.projects if item.kind == "flutter")
        assert web.exit == flutter.exit
        if web.findings:
            assert (
                web.findings[0].observed["ratio"]
                == flutter.findings[0].observed["ratio"]
            )


def test_mixed_workspace_scopes_repeated_relative_names(make_project):
    root = make_project(
        {
            "one/site/index.html": '<p style="color:#777777;background:#fff">a</p>',
            "two/site/index.html": '<p style="color:#000;background:#fff">b</p>',
            "one/app/pubspec.yaml": APP,
            "one/app/lib/main.dart": text(
                "777777", ", backgroundColor: Color(0xFFFFFFFF)"
            ),
            "two/app/pubspec.yaml": APP,
            "two/app/lib/main.dart": text(
                "000000", ", backgroundColor: Color(0xFFFFFFFF)"
            ),
        }
    )
    result = check_project(str(root))
    assert len(result.projects) == 4
    targets = {project.id: project for project in result.projects}
    assert targets["web:one/site"].findings
    assert not targets["web:two/site"].findings
    assert targets["flutter:one/app"].findings
    assert not targets["flutter:two/app"].findings
    for finding in result.findings:
        assert (
            finding.source.file == "index.html"
            or finding.source.file == "lib/main.dart"
        )
