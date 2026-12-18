"""Structured HTML scanning with source spans.

The tree builder mirrors the parts of HTML5 parsing the evaluator depends on:
implied html/head/body wrappers, void elements, raw text elements and the usual
implied end tags. Every element, attribute and text node keeps its original
source position so evidence and repairs can point at real bytes.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from html.parser import HTMLParser

VOID = {
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
}
HEAD_TAGS = {"base", "link", "meta", "title", "style", "script", "noscript"}
BLOCK = {
    "address",
    "article",
    "aside",
    "blockquote",
    "details",
    "dialog",
    "div",
    "dl",
    "fieldset",
    "figcaption",
    "figure",
    "footer",
    "form",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "header",
    "hgroup",
    "hr",
    "main",
    "menu",
    "nav",
    "ol",
    "p",
    "pre",
    "section",
    "table",
    "ul",
}


@dataclass
class AttrSpan:
    value: str
    line: int
    column: int
    start: int
    end: int


@dataclass
class Element:
    tag: str
    attrs: dict[str, str]
    attr_spans: dict[str, AttrSpan]
    line: int
    column: int
    start: int
    end: int = 0
    children: list[Element | Text] = field(default_factory=list)
    parent: Element | None = None
    path: str = ""

    def ancestors(self) -> list[Element]:
        chain: list[Element] = []
        node = self.parent
        while node is not None and node.tag != "#document":
            chain.append(node)
            node = node.parent
        return list(reversed(chain))


@dataclass
class Text:
    text: str
    parent: Element
    line: int
    column: int
    start: int


@dataclass
class HtmlScan:
    texts: list[Text]
    styles: list[tuple[str, int]]
    links: list[tuple[str, int]]
    elements: list[Element]
    document: Element

    def meta(self, element: Element) -> Element:
        return element


class _Builder(HTMLParser):
    def __init__(self, source: str) -> None:
        super().__init__(convert_charrefs=True)
        self.source = source
        self.line_starts = [0]
        for index, char in enumerate(source):
            if char == "\n":
                self.line_starts.append(index + 1)
        self.document = Element("#document", {}, {}, 1, 1, 0)
        self.stack: list[Element] = [self.document]
        self.html: Element | None = None
        self.head: Element | None = None
        self.body: Element | None = None
        self.elements: list[Element] = []
        self.texts: list[Text] = []
        self.styles: list[tuple[str, int]] = []
        self.links: list[tuple[str, int]] = []
        self._style_start: int | None = None

    # -- positions ---------------------------------------------------------
    def _offset(self) -> int:
        line, column = self.getpos()
        return self.line_starts[line - 1] + column

    def position(self, offset: int) -> tuple[int, int]:
        import bisect

        index = bisect.bisect_right(self.line_starts, offset) - 1
        return index + 1, offset - self.line_starts[index] + 1

    # -- tree --------------------------------------------------------------
    def _ensure_html(self) -> Element:
        if self.html is None:
            self.html = Element("html", {}, {}, 1, 1, 0)
            self.document.children.append(self.html)
            self.html.parent = self.document
            self.stack = [self.document, self.html]
        return self.html

    def _ensure_head(self) -> Element:
        html = self._ensure_html()
        if self.head is None:
            self.head = Element("head", {}, {}, 1, 1, 0)
            self.head.parent = html
            html.children.append(self.head)
        return self.head

    def _ensure_body(self) -> Element:
        html = self._ensure_html()
        if self.body is None:
            self.body = Element("body", {}, {}, 1, 1, 0)
            self.body.parent = html
            html.children.append(self.body)
            self.stack = [self.document, html, self.body]
        return self.body

    def _current(self) -> Element:
        return self.stack[-1]

    def _close_to(self, tag: str) -> None:
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                return

    def _implied_end(self, tag: str) -> None:
        current = self._current().tag
        if current == "p" and tag in BLOCK:
            self._close_to("p")
        pairs = {
            "li": {"li"},
            "dt": {"dt", "dd"},
            "dd": {"dt", "dd"},
            "option": {"option"},
            "tr": {"tr"},
            "td": {"td", "th"},
            "th": {"td", "th"},
        }
        if current in pairs.get(tag, set()):
            self._close_to(current)

    def _append(self, element: Element) -> None:
        parent = self._current()
        element.parent = parent
        parent.children.append(element)
        if element.tag not in VOID:
            self.stack.append(element)

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        start = self._offset()
        line, column = self.position(start)
        raw_end = self.source.find(">", start)
        raw = self.source[start : raw_end + 1 if raw_end >= 0 else len(self.source)]
        spans: dict[str, AttrSpan] = {}
        for name, value in attrs:
            pattern = name.lower()
            index = raw.lower().find(pattern)
            if index < 0:
                continue
            equals = raw.find("=", index + len(pattern))
            if equals < 0:
                spans[pattern] = AttrSpan(
                    value or "", line, column + index, start + index, start + index
                )
                continue
            cursor = equals + 1
            while cursor < len(raw) and raw[cursor] in " \t\r\n":
                cursor += 1
            quote = raw[cursor : cursor + 1]
            if quote in {'"', "'"}:
                end = raw.find(quote, cursor + 1)
                end = len(raw) - 1 if end < 0 else end
                value_start, value_end = cursor + 1, end
            else:
                value_end = cursor
                while value_end < len(raw) and raw[value_end] not in " \t\r\n>":
                    value_end += 1
                value_start = cursor
            spans[pattern] = AttrSpan(
                value or "",
                line,
                column + value_start,
                start + value_start,
                start + value_end,
            )
        mapping = {name.lower(): (value or "") for name, value in attrs}
        if tag == "html":
            element = self.html or Element(tag, mapping, spans, line, column, start)
            element.attrs, element.attr_spans = mapping, spans
            element.line, element.column, element.start = line, column, start
            if self.html is None:
                self.html = element
                self.document.children.append(element)
                element.parent = self.document
            self.stack = [self.document, element]
            self.elements.append(element)
            return
        if tag == "head":
            element = self.head or Element(tag, mapping, spans, line, column, start)
            element.attrs, element.attr_spans = mapping, spans
            element.line, element.column, element.start = line, column, start
            if self.head is None:
                self.head = element
                html = self._ensure_html()
                element.parent = html
                html.children.append(element)
            self.stack = [self.document, self._ensure_html(), element]
            self.elements.append(element)
            return
        if tag == "body":
            element = self.body or Element(tag, mapping, spans, line, column, start)
            element.attrs, element.attr_spans = mapping, spans
            element.line, element.column, element.start = line, column, start
            if self.body is None:
                self.body = element
                html = self._ensure_html()
                element.parent = html
                html.children.append(element)
            self.stack = [self.document, self._ensure_html(), element]
            self.elements.append(element)
            return
        self._ensure_html()
        if (
            tag in HEAD_TAGS
            and self.body is None
            and not any(
                isinstance(child, Element) and child.tag not in HEAD_TAGS
                for child in self._ensure_head().children
            )
        ):
            self.stack = [self.document, self._ensure_html(), self._ensure_head()]
        else:
            self._ensure_body()
            self._implied_end(tag)
        element = Element(tag, mapping, spans, line, column, start)
        self._append(element)
        self.elements.append(element)
        if tag == "style":
            self._style_start = start
        if tag == "link" and mapping.get("rel", "").lower() == "stylesheet":
            href = spans.get("href")
            self.links.append((mapping.get("href", ""), href.line if href else line))

    def handle_endtag(self, tag: str) -> None:
        end = self._offset()
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                element = self.stack[index]
                element.end = max(element.end, end)
                del self.stack[index:]
                break
        if tag == "style" and self._style_start is not None:
            self._style_start = None

    def handle_data(self, data: str) -> None:
        start = self._offset()
        line, column = self.position(start)
        parent = self._current()
        if parent.tag in {"style", "script"}:
            if parent.tag == "style":
                self.styles.append((data, line))
            return
        if data.strip():
            self.texts.append(Text(data, parent, line, column, start))


def assign_paths(document: Element) -> None:
    def walk(element: Element, path: str) -> None:
        element.path = path
        siblings: dict[str, int] = {}
        for child in element.children:
            if not isinstance(child, Element):
                continue
            if element.tag == "#document":
                # The document is not a segment; html itself gets no path,
                # matching the historical projection (body[1] > p[1]).
                walk(child, "")
                continue
            count = siblings.get(child.tag, 0) + 1
            siblings[child.tag] = count
            segment = f"{child.tag}[{count}]"
            walk(child, f"{path} > {segment}" if path else segment)

    walk(document, "")


def scan_html(source: str) -> HtmlScan:
    builder = _Builder(source)
    builder.feed(source)
    builder.close()
    for element in builder.elements:
        if not element.end:
            element.end = len(source)
    # Text after the last tag still belongs to the open element.
    if not builder.elements and source.strip():
        builder.texts.append(Text(source, builder.document, 1, 1, 0))
    assign_paths(builder.document)
    return HtmlScan(
        texts=builder.texts,
        styles=builder.styles,
        links=builder.links,
        elements=builder.elements,
        document=builder.document,
    )
