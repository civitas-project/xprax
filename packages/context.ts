import { catalogue, validate } from "../specification/records";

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
type Rule = {
	id: string;
	applicability: string;
	dependencies: string[];
	concepts: string[];
	level: string;
};
export function select<T extends Rule>(target: string, rules: T[]) {
	const scope = rules.filter((r) => r.applicability === target);
	if (!scope.length) throw Error(`Unknown target: ${target}`);
	const ids = new Set<string>();
	function include(id: string, path: string[] = []) {
		const next = [...path, id];
		if (path.includes(id))
			throw Error(`Dependency cycle: ${next.join(" -> ")}`);
		if (ids.has(id)) return;
		const rule = scope.find((r) => r.id === id);
		if (!rule) throw Error(`Missing dependency: ${next.join(" -> ")}`);
		for (const ref of rule.concepts)
			if (!references.some((r) => r.id === ref))
				throw Error(`Missing concept: ${[...next, ref].join(" -> ")}`);
		for (const dep of rule.dependencies) include(dep, next);
		ids.add(id);
	}
	for (const r of scope) if (r.level === "required") include(r.id);
	const obligations = scope.filter((r) => ids.has(r.id));
	const definitions = [...new Set(obligations.flatMap((r) => r.concepts))]
		.sort()
		.map((id) => {
			const ref = references.find((r) => r.id === id);
			if (!ref) throw Error(`Missing RC3 reference: ${id}`);
			return { ...ref };
		});
	return { obligations, definitions, ids };
}
/** Return a detached snapshot. Unknown targets and invalid evidence throw; exit 2 means incomplete. */
export function context(target: string, rows: unknown, artifact?: string) {
	const { obligations, definitions, ids } = select(target, catalogue);
	validate(catalogue, rows);
	const evidence = rows
		.filter((e) => ids.has(e.requirementId))
		.map((row) => ({ key: JSON.stringify(row), row }))
		.sort(({ key: x }, { key: y }) => (x < y ? -1 : x > y ? 1 : 0))
		.map(({ row }) => ({ ...row }));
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
		obligations: obligations.map((r) => ({
			...r,
			dependencies: [...r.dependencies],
			concepts: [...r.concepts],
		})),
		evidence,
		gaps,
		exit: evidence.some((e) => e.status === "fail")
			? 1
			: gaps.length || !ids.size
				? 2
				: 0,
	};
}
