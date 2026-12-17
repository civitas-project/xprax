import model from "../fixtures/atlas.json";
import { analyse } from "../interchange/relationships";

type Observation = {
	host: string;
	run?: string;
	digest: string;
	rows: unknown[][];
	details?: { fallback?: boolean } | null;
	error?: string;
};
export type Review = {
	target: "confirmation";
	host: string;
	status: "pass" | "fail" | "blocked";
	reason?: string;
	exit: 0 | 1 | 2;
	gaps: string[];
	findings: ReturnType<typeof analyse>;
};
const rules = ["CONF-01", "CONF-02", "CONF-03", "CONF-04", "CONF-05"];
function rejected(host: string, reason: string, gaps = rules): Review {
	return {
		target: "confirmation",
		host,
		status: "blocked",
		reason,
		exit: 2,
		gaps: [...gaps],
		findings: [],
	};
}
function row(value: unknown) {
	return (
		Array.isArray(value) && value.length === 8 && typeof value[0] === "string"
	);
}
export function inspect(
	data: unknown,
	host: string,
	run?: string,
	digest?: string,
): Review {
	if (typeof data !== "object" || data === null || Array.isArray(data))
		return rejected(host, "missing record");
	const record = data as Observation;
	if (record.host !== host) return rejected(host, "wrong host");
	if ((record.run ?? null) !== (run ?? null))
		return rejected(host, "stale run");
	if (record.digest !== digest) return rejected(host, "changed digest");
	if (record.error) return rejected(host, "interrupted");
	if (
		!Array.isArray(record.rows) ||
		!record.rows.length ||
		!record.rows.every(row)
	)
		return rejected(host, "invalid rows");
	if (
		typeof record.details !== "object" ||
		record.details === null ||
		typeof record.details.fallback !== "boolean"
	)
		return rejected(host, "missing details", ["CONF-05"]);
	const findings = analyse(
		model,
		record.rows,
		record.details.fallback,
		`atlas:${host}`,
	);
	if (!findings.length)
		return {
			target: "confirmation",
			host,
			status: "pass",
			exit: 0,
			gaps: [],
			findings,
		};
	const gaps = [...new Set(findings.map((finding) => finding.rule))];
	const verified = findings.some((finding) => finding.kind !== "incomplete");
	return {
		target: "confirmation",
		host,
		status: verified ? "fail" : "blocked",
		reason: verified ? "rows differ" : "incomplete rows",
		exit: verified ? 1 : 2,
		gaps,
		findings,
	};
}
export function aggregate(reviews: Review[]) {
	const findings = reviews.flatMap((review) => review.findings);
	const gaps = [...new Set(reviews.flatMap((review) => review.gaps))];
	return {
		target: "confirmation",
		exit: findings.length ? 1 : gaps.length ? 2 : 0,
		gaps,
		hosts: reviews.map(({ host, status, reason }) => ({
			host,
			status,
			reason,
		})),
		findings,
		diagnostic: findings.length
			? "violation"
			: gaps.length
				? "incomplete"
				: "complete",
	};
}
export async function reviewConfirmation() {
	const digest = (await Bun.file("fixtures/atlas.sha256").text()).trim();
	const hosts = process.env.XPRAX_ATLAS_HOSTS?.split(",") ?? [
		"chromium",
		"firefox",
		"webkit",
		"flutter",
	];
	const run = process.env.ATLAS_RUN;
	const observations = await Promise.all(
		hosts.map(async (host) => {
			const file = Bun.file(`evidence/current/atlas/${host}.json`);
			return [host, (await file.exists()) ? await file.json() : null] as const;
		}),
	);
	return aggregate(
		observations.map(([host, data]) => inspect(data, host, run, digest)),
	);
}
