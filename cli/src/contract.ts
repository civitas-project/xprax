export const schemaVersion = "1" as const;
export const adapterContractVersion = "1" as const;

export type SourceRef = {
	file: string;
	line?: number;
	column?: number;
	element?: string;
};
export type EvidenceOrigin =
	"static-source" | "runtime-host" | "widget-host" | "config" | "manifest";
export type Severity = "error" | "warning" | "info";

export type Finding = {
	id: string;
	ruleId: string;
	ruleVersion: string;
	target: string;
	applicability: string;
	evidenceOrigin: EvidenceOrigin;
	source: SourceRef;
	expected: unknown;
	observed: unknown;
	severity: Severity;
	/** Certainty about the observation, separate from confidence in the cause. */
	certainty: "verified" | "predicted";
	cause: { confidence: "inferred" | "unknown"; summary: string };
	message: string;
	consequence: string;
	verification: string;
	/** Exact source range when a guarded repair is possible. */
	repair?: { start: number; end: number; before: string };
};

export type Gap = {
	id: string;
	ruleId?: string;
	target: string;
	source?: SourceRef;
	kind: "missing-evidence" | "unsupported" | "unreadable" | "dynamic";
	summary: string;
	consequence?: string;
	verification?: string;
};

export type TargetResult = {
	id: string;
	kind: "web" | "flutter" | "unsupported";
	root: string;
	files: string[];
	/** Files the adapter actually read, including linked dependencies. */
	inputs?: string[];
	profile: string;
	findings: Finding[];
	gaps: Gap[];
	summary: { checked: number; findings: number; gaps: number };
	exit: 0 | 1 | 2;
};

export type EvaluationResult = {
	schemaVersion: typeof schemaVersion;
	run: { id: string; target?: string };
	target: string;
	source: { root: string; files: string[] };
	profile: string;
	findings: Finding[];
	gaps: Gap[];
	projects: TargetResult[];
	limitations: string[];
	summary: {
		projects: number;
		checked: number;
		findings: number;
		gaps: number;
	};
	exit: 0 | 1 | 2;
};

export type Target = {
	id: string;
	kind: "web" | "flutter" | "unsupported";
	root: string;
	files: string[];
	manifest?: string;
	reason?: string;
};

export type Fact = {
	kind: "text-contrast";
	target: string;
	text: string;
	surface: string;
	/** Normal and large text use different WCAG thresholds. */
	textSize: "normal" | "large";
	source: SourceRef;
	applicability: string;
	evidenceOrigin: EvidenceOrigin;
	cause: "literal" | "cascaded";
	repair?: { start: number; end: number; before: string };
};

export type AdapterResult = {
	facts: Fact[];
	gaps: Gap[];
	checked: number;
	/** Files actually read, so a session cache can invalidate on dependencies. */
	inputs?: string[];
};
export type Adapter = {
	id: string;
	version: string;
	contractVersion: string;
	supports(target: Target): boolean;
	extract(target: Target): Promise<AdapterResult>;
};
export type RegisteredAdapter = {
	contractVersion: string;
	adapter: Adapter;
};
