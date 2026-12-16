import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { chromium, firefox, webkit } from "playwright";

export const engines = [chromium, firefox, webkit];
export function launch(engine: typeof chromium) {
	const dir = `${homedir()}/.cache/xprax-webkit-2405`;
	if (engine !== webkit || !existsSync(dir)) return engine.launch();
	// The WPE launcher replaces LD_LIBRARY_PATH. Scope compatibility libraries to WebKit.
	const libs = [
		"libicudata.so.74",
		"libicuuc.so.74",
		"libicui18n.so.74",
		"libsystemd.so.0",
	];
	return engine.launch({
		env: {
			...process.env,
			LD_PRELOAD: libs.map((name) => `${dir}/${name}`).join(":"),
		},
	});
}
