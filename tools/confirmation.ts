import model from "../fixtures/atlas.json";
import oracle from "../fixtures/atlas-oracle.json";
import { analyse } from "../interchange/relationships";

type Observation = {
	host: string;
	run?: string;
	digest: string;
	rows: unknown[][];
	details?: { fallback?: boolean } | null;
	error?: string;
};
type Review = {
	target: string;
	host?: string;
	status: string;
	reason?: string;
	exit?: number;
	gaps: string[];
	findings: ReturnType<typeof analyse>;
};
export function inspect(
	data: unknown,
	host: string,
	run?: string,
	digest?: string,
): Review {
	const record = data as Observation | null;
	const reason =
		!record || record.host !== host
			? "wrong host"
			: (record.run ?? null) !== (run ?? null)
				? "stale run"
				: record.digest !== digest
					? "changed digest"
					: record.error
						? "interrupted"
						: !record.details
							? "missing details"
							: JSON.stringify(record.rows) === JSON.stringify(oracle)
								? ""
								: "rows differ";
	if (reason)
		return {
			target: "confirmation",
			host,
			status: "blocked",
			reason,
			gaps: ["CONF-01", "CONF-02", "CONF-03", "CONF-04", "CONF-05"],
			findings:
				reason === "rows differ"
					? analyse(
							model,
							record?.rows ?? [],
							record?.details?.fallback ?? false,
							`atlas:${host}`,
						)
					: [],
		};
	return {
		target: "confirmation",
		host,
		status: "pass",
		exit: 0,
		gaps: [],
		findings: [],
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
	const results = observations.map(([host, data]) =>
		inspect(data, host, run, digest),
	);
	const findings = observations.flatMap(([host, data]) =>
		data?.rows
			? analyse(model, data.rows, data.details?.fallback, `atlas:${host}`)
			: [],
	);
	const gaps = [...new Set(results.flatMap((r) => r.gaps))];
	return {
		target: "confirmation",
		exit:
			results.some((r) => r.reason === "rows differ") || findings.length
				? 1
				: gaps.length
					? 2
					: 0,
		gaps,
		hosts: results.map((r) => ({
			host: r.host,
			status: r.status,
			reason: r.reason,
		})),
		findings,
		diagnostic: gaps.length ? "incomplete" : "complete",
	};
}
