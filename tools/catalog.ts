import { catalog } from "../interchange/index";

try {
	const decoder = new TextDecoder("utf-8", { fatal: true });
	let size = 0,
		source = "";
	for await (const bytes of Bun.stdin.stream()) {
		size += bytes.length;
		if (size > 1048576) throw Error("input exceeds 1 MiB limit");
		source += decoder.decode(bytes, { stream: true });
	}
	console.log(JSON.stringify(catalog(Bun.argv[2], source + decoder.decode())));
} catch (error) {
	console.error(String(error));
	process.exitCode = 2;
}
