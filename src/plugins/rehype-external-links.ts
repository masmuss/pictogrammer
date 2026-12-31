import type { Element, Properties, Root } from "hast";
import { visit } from "unist-util-visit";

const EXTERNAL_PROTOCOLS = new Set(["http:", "https:"]);
const EXTERNAL_LINK_CLASS = "external-link";
const EXTERNAL_ICON_CLASS = "external-link-icon";

interface Options {
	siteOrigin: string;
}

function toClassList(value: Properties[string] | undefined): string[] {
	if (Array.isArray(value)) {
		return value.filter(
			(item): item is string => typeof item === "string" && item.length > 0,
		);
	}
	if (typeof value === "string") {
		return value.split(/\s+/).filter(Boolean);
	}
	return [];
}

function isExternalHref(href: unknown, siteOrigin: string): boolean {
	if (typeof href !== "string" || href.length === 0) return false;

	try {
		const url = new URL(href, siteOrigin);
		return (
			EXTERNAL_PROTOCOLS.has(url.protocol) &&
			url.origin !== new URL(siteOrigin).origin
		);
	} catch {
		return false;
	}
}

function hasExternalIcon(node: Element): boolean {
	return node.children.some(
		(child) =>
			child.type === "element" &&
			toClassList(child.properties?.className).includes(EXTERNAL_ICON_CLASS),
	);
}

function addExternalIcon(node: Element): void {
	if (hasExternalIcon(node)) return;

	node.children.push({
		type: "element",
		tagName: "span",
		properties: {
			className: [EXTERNAL_ICON_CLASS],
			ariaHidden: "true",
		},
		children: [],
	});
}

function updateExternalLink(node: Element): void {
	const { properties } = node;

	const classes = toClassList(properties.className);
	if (!classes.includes(EXTERNAL_LINK_CLASS)) {
		properties.className = [...classes, EXTERNAL_LINK_CLASS];
	}

	const rel = toClassList(properties.rel);
	for (const token of ["noopener", "noreferrer"]) {
		if (!rel.includes(token)) rel.push(token);
	}
	properties.rel = rel;
	properties.target = "_blank";

	addExternalIcon(node);
}

export function rehypeExternalLinks({ siteOrigin }: Options) {
	const origin = new URL(siteOrigin).origin;

	return (tree: Root): void => {
		visit(tree, "element", (node) => {
			if (node.tagName !== "a") return;

			const href = node.properties?.href;
			if (!isExternalHref(href, origin)) return;

			updateExternalLink(node);
		});
	};
}
