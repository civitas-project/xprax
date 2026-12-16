import { readFileSync } from "node:fs";
import { approve, preview } from "../interchange/index";
import { prepare } from "./token-write";

export async function proposeTokens(
	authority: "kdl" | "dtcg",
	source: string,
	destination: string,
	baseDtcg: string,
) {
	if (authority !== "kdl" && authority !== "dtcg")
		throw Error("Invalid authority");
	return {
		authority,
		...(await preview(authority, source, destination, baseDtcg)),
	};
}

export async function approveLocal(
	proposal: Awaited<ReturnType<typeof proposeTokens>>,
	source: string,
	destination: string,
	baseDtcg: string,
	confirmation: string,
) {
	if (confirmation !== "approve") throw Error("Explicit approval required");
	const { authority, ...reviewed } = proposal;
	if (authority !== "kdl" && authority !== "dtcg")
		throw Error("Invalid authority");
	const plan = await prepare(authority, source, destination, baseDtcg);
	const output = await approve(
		reviewed,
		readFileSync(source, "utf8"),
		readFileSync(destination, "utf8"),
	);
	if (output !== plan.output) throw Error("Modified proposal");
	await plan.commit();
}
