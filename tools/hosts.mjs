import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as analyzer from "xprax/analyzer";
import * as context from "xprax/context";
import { mount } from "xprax/dialog";
import { operation } from "xprax/operation";
import { resolve } from "xprax/tokens";

assert.equal(typeof mount, "function");
assert.ok(Object.keys(analyzer).length && Object.keys(context).length);
assert.match(
	resolve(JSON.parse(readFileSync("themes/light.json", "utf8"))),
	/--surface:/,
);
const op = operation();
op.start()(true);
assert.equal(op.state, "succeeded");
console.log(process.version, process.versions.bun ?? "Node", "exports OK");
