import { type DefaultTreeAdapterTypes, parse } from "parse5";

type Element = DefaultTreeAdapterTypes.Element;
type Node = DefaultTreeAdapterTypes.Node;
type TextNode = DefaultTreeAdapterTypes.TextNode;

export type ElementMeta = {
	path: string;
	ancestors: Element[];
	line: number;
	column: number;
	style?: {
		line: number;
		column: number;
		startOffset: number;
		endOffset: number;
	};
};
export type HtmlText = {
	text: string;
	parent: Element;
	line: number;
	column: number;
};
export type HtmlScan = {
	texts: HtmlText[];
	styles: { css: string; line: number }[];
	links: { href: string; line: number }[];
	elements: Element[];
	meta: Map<Element, ElementMeta>;
};

export function attrs(element: Element) {
	const map: Record<string, string> = {};
	const locations: Record<
		string,
		{ line: number; column: number; startOffset: number; endOffset: number }
	> = {};
	for (const attr of element.attrs) {
		map[attr.name.toLowerCase()] = attr.value;
		const location = element.sourceCodeLocation?.attrs?.[attr.name];
		if (location)
			locations[attr.name.toLowerCase()] = {
				line: location.startLine,
				column: location.startCol,
				startOffset: location.startOffset,
				endOffset: location.endOffset,
			};
	}
	return { map, locations };
}

export function scanHtml(source: string): HtmlScan {
	const document = parse(source, { sourceCodeLocationInfo: true }) as Node;
	const scan: HtmlScan = {
		texts: [],
		styles: [],
		links: [],
		elements: [],
		meta: new Map(),
	};
	function text(node: Node): string {
		return "childNodes" in node
			? node.childNodes.map((child) => text(child)).join("")
			: node.nodeName === "#text"
				? (node as TextNode).value
				: "";
	}
	function walk(node: Node, ancestors: Element[], path: string) {
		if (node.nodeName === "#text") {
			const value = (node as TextNode).value;
			const parent = ancestors[ancestors.length - 1];
			const location = node.sourceCodeLocation;
			if (parent && value.trim() && location)
				scan.texts.push({
					text: value,
					parent,
					line: location.startLine,
					column: location.startCol,
				});
			return;
		}
		if (!("tagName" in node) || !node.tagName) return;
		const element = node as Element;
		const location = element.sourceCodeLocation;
		const { map, locations } = attrs(element);
		scan.elements.push(element);
		scan.meta.set(element, {
			path,
			ancestors: [...ancestors],
			line: location?.startLine ?? 1,
			column: location?.startCol ?? 1,
			style: locations.style,
		});
		if (element.tagName === "style") {
			const first = element.childNodes.find(
				(child) => child.nodeName === "#text",
			) as TextNode | undefined;
			scan.styles.push({
				css: text(element),
				line: first?.sourceCodeLocation?.startLine ?? location?.startLine ?? 1,
			});
		}
		if (element.tagName === "link" && map.rel?.toLowerCase() === "stylesheet")
			scan.links.push({
				href: map.href ?? "",
				line: locations.href?.line ?? location?.startLine ?? 1,
			});
		const next = [...ancestors, element];
		const siblings = new Map<string, number>();
		for (const child of element.childNodes) {
			let childPath = "";
			if ("tagName" in child && child.tagName) {
				const count = (siblings.get(child.tagName) ?? 0) + 1;
				siblings.set(child.tagName, count);
				const segment = `${child.tagName}[${count}]`;
				childPath = path ? `${path} > ${segment}` : segment;
			}
			walk(child, next, childPath);
		}
	}
	if ("childNodes" in document)
		for (const child of document.childNodes) walk(child, [], "");
	return scan;
}

export function elementInfo(element: Element) {
	const { map } = attrs(element);
	return {
		tag: element.tagName,
		id: map.id,
		classes: map.class?.split(/\s+/).filter(Boolean) ?? [],
	};
}
