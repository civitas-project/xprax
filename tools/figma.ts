import { catalog } from "../interchange/index";

export function plugin(source: string, scale: number) {
	if (!Number.isFinite(scale) || scale <= 0) throw Error("Invalid rem scale");
	const rows = Object.entries(catalog("kdl", source).tokens).map(
		([path, t]) => {
			if (!/^[A-Za-z0-9_.-]+$/.test(path))
				throw Error(`Unsupported variable name: ${path}`);
			const name = path.replaceAll(".", "/");
			if (t.type === "color") {
				const [r, g, b] = t.value;
				return [name, "COLOR", { r, g, b }];
			}
			if (t.type !== "dimension") throw Error("Unresolved token");
			const value = t.value * (t.unit === "rem" ? scale : 1);
			if (!Number.isFinite(value)) throw Error("Dimension overflow");
			return [name, "FLOAT", value];
		},
	);
	if (!rows.length) throw Error("Empty collection");
	return `let collection;
try {
  collection = figma.variables.createVariableCollection("XPRAX");
  for (const [name,type,value] of ${JSON.stringify(rows)}) {
    figma.variables.createVariable(name,collection,type).setValueForMode(collection.defaultModeId,value);
  }
  figma.closePlugin();
} catch (error) {
  if (collection) collection.remove();
  figma.closePlugin(String(error));
}`;
}
if (import.meta.main)
	console.log(plugin(await Bun.file(Bun.argv[2]).text(), Number(Bun.argv[3])));
