import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname } from "node:path";

const direct = Object.keys(
	(await Bun.file("package.json").json()).devDependencies,
);
const packages = [];
for (const path of Array.from(
	new Bun.Glob("node_modules/**/package.json").scanSync("."),
).sort()) {
	if (!/^(node_modules\/(?:@[^/]+\/)?[^/]+\/)+package.json$/.test(path))
		continue;
	const { name, version, license } = await Bun.file(path).json();
	const notices = readdirSync(dirname(path))
		.filter((file) => /^(license|licence|notice|copying)/i.test(file))
		.sort();
	packages.push({
		path,
		name,
		version,
		license: typeof license === "string" ? license : "REVIEW",
		direct:
			direct.includes(name) && path === `node_modules/${name}/package.json`,
		notices,
	});
}
assert.equal(packages.filter((pkg) => pkg.direct).length, direct.length);
assert(packages.length > direct.length);
const counts: Record<string, number> = Object.create(null);
for (const { license } of packages)
	counts[license] = (counts[license] ?? 0) + 1;
const lockSha256 = Bun.SHA256.hash(await Bun.file("bun.lock").bytes(), "hex");
await Bun.write(
	"evidence/licenses.json",
	JSON.stringify({ lockSha256, counts, packages }, null, 2),
);
console.log(
	packages.length,
	direct.length,
	counts,
	packages.filter((pkg) => !pkg.notices.length).map((pkg) => pkg.name),
);
