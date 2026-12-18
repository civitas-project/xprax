import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkProject } from "../src/app";

function project(entries: Record<string, string>) {
	const root = mkdtempSync(join(tmpdir(), "xprax-m90-"));
	for (const [path, content] of Object.entries(entries)) {
		const file = join(root, path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, content);
	}
	return root;
}
const app = (dart: string) => ({
	"app/pubspec.yaml": "name: app\n",
	"app/lib/main.dart": dart,
});
const text = (ink: string, extra = "") =>
	`Text('Hello', style: TextStyle(color: Color(0xFF${ink})${extra}));`;

test("a sibling color is never the surface of the M90 minimal case", async () => {
	const root = project(
		app(`Widget build(BuildContext context) => Scaffold(
  backgroundColor: Color(0xFF000000),
  body: Column(children: [
    ColoredBox(color: Color(0xFFFFFFFF), child: SizedBox()),
    Text('Hello', style: TextStyle(color: Color(0xFF777777))),
  ]),
);
`),
	);
	try {
		const result = await checkProject({ root });
		// White belongs to a sibling. Either a provable ancestor surface (black)
		// is used or a gap is reported; a white-surface finding is the defect.
		for (const finding of result.findings)
			expect((finding.observed as { surface: string }).surface).not.toBe(
				"#ffffff",
			);
		expect(result.summary.checked + result.gaps.length).toBeGreaterThan(0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("without a provable ancestor the result is a gap, not a guess", async () => {
	const root = project(
		app(`Widget build() => Column(children: [
  ColoredBox(color: Color(0xFFFFFFFF), child: SizedBox()),
  ${text("777777")}
]);
`),
	);
	try {
		const result = await checkProject({ root });
		expect(result.findings).toEqual([]);
		expect(result.summary.checked).toBe(0);
		expect(result.exit).toBe(2);
		expect(result.gaps[0].summary).toBe("No constant surface color");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("an enclosing ColoredBox is a provable surface through nesting", async () => {
	const root = project(
		app(`Widget build() => ColoredBox(
  color: Color(0xFFFFFFFF),
  child: Padding(
    padding: EdgeInsets.zero,
    child: ${text("777777")}
  ),
);
`),
	);
	try {
		const result = await checkProject({ root });
		expect(result.findings).toHaveLength(1);
		expect(result.findings[0].observed).toMatchObject({
			text: "#777777",
			surface: "#ffffff",
		});
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("adjacent Text widgets keep their own styles", async () => {
	const root = project(
		app(`Widget build() => Column(children: [
  ${text("777777", ", backgroundColor: Color(0xFFFFFFFF)")}
  ${text("777777", ", backgroundColor: Color(0xFF000000)")}
]);
`),
	);
	try {
		const result = await checkProject({ root });
		expect(result.summary.checked).toBe(2);
		expect(result.findings).toHaveLength(1);
		expect(result.findings[0].observed).toMatchObject({
			surface: "#ffffff",
		});
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("comments and strings cannot supply a surface", async () => {
	const root = project(
		app(`// ColoredBox(color: Color(0xFFFFFFFF), child: ...
const note = "ColoredBox(color: Color(0xFFFFFFFF))";
Widget build() => ${text("777777")}
`),
	);
	try {
		const result = await checkProject({ root });
		expect(result.findings).toEqual([]);
		expect(result.gaps[0].summary).toBe("No constant surface color");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("a dynamic ancestor surface stays uncertain", async () => {
	const root = project(
		app(`Widget build(BuildContext context) => ColoredBox(
  color: Theme.of(context).colorScheme.surface,
  child: ${text("777777")}
);
`),
	);
	try {
		const result = await checkProject({ root });
		expect(result.findings).toEqual([]);
		expect(result.exit).toBe(2);
		expect(result.gaps[0].summary).toContain("dynamic theme value");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("alpha colors are gaps, never composited guesses", async () => {
	const root = project(
		app(
			`Widget build() => ColoredBox(color: Color(0x80FFFFFF), child: ${text("777777")});\n`,
		),
	);
	try {
		const result = await checkProject({ root });
		expect(result.findings).toEqual([]);
		expect(result.gaps[0].summary).toBe("Alpha colors are not composited");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
