import { rules, validate } from "../specification/records";

const source = "artifacts/XPRAX-rc3/01_SPECIFICATION.md";
const references = [
	{
		id: "A3",
		label: "Accessibility",
		line: 47,
		definition:
			"Kemampuan mengakses dan menjalankan aktivitas dalam keterbatasan manusia, teknologi, lingkungan; juga prinsip menghindari hambatan akses yang dapat dicegah. Bukan seluruh usability.",
	},
	{
		id: "S5",
		label: "Controllability",
		line: 52,
		definition:
			"Kapasitas sistem memungkinkan pengguna mengarahkan, mengubah, menjeda, menghentikan interaksi dalam batas kewenangan sah; bukan persepsi kontrol atau hak normatif itu sendiri.",
	},
];
export function context(target: string, rows: unknown, artifact?: string) {
	if (target !== "dialog") throw Error(`Unknown target: ${target}`);
	validate(rules, rows);
	const ids = new Set<string>();
	function include(id: string) {
		if (ids.has(id)) return;
		ids.add(id);
		rules.find((r) => r.id === id)?.dependencies.forEach(include);
	}
	for (const r of rules)
		if (r.applicability === target && r.level === "required") include(r.id);
	const obligations = rules.filter((r) => ids.has(r.id));
	const definitions = [...new Set(obligations.flatMap((r) => r.concepts))]
		.sort()
		.map((id) => {
			const ref = references.find((r) => r.id === id);
			if (!ref) throw Error(`Missing RC3 reference: ${id}`);
			return { ...ref };
		});
	const evidence = rows
		.filter((e) => ids.has(e.requirementId))
		.sort((a, b) => {
			const x = JSON.stringify(a),
				y = JSON.stringify(b);
			return x < y ? -1 : x > y ? 1 : 0;
		});
	const gaps = obligations
		.map((r) => r.id)
		.filter((id) => {
			const matches = evidence.filter((e) => e.requirementId === id);
			return (
				!matches.length ||
				matches.some(
					(e) =>
						e.status !== "pass" ||
						(artifact !== undefined && e.artifact !== artifact),
				)
			);
		});
	return {
		target,
		provenance: `XPRAX Core 0.1.0-rc3 ${source} sha256:b3cfd21299a682af2bddeecf83a832f6dd0c31fe2621f56a30bddec6cc56a5a3`,
		definitions,
		obligations,
		evidence: evidence.map((row) => ({ ...row })),
		gaps,
		exit: evidence.some((e) => e.status === "fail") ? 1 : gaps.length ? 2 : 0,
	};
}
