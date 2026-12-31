import type { Element, Root } from "hast";
import { describe, expect, it } from "vitest";
import { rehypeExternalLinks } from "@/plugins/rehype-external-links";

const SITE_ORIGIN = "https://khoirul.me";

function link(href: string, properties: Record<string, unknown> = {}): Element {
	return {
		type: "element",
		tagName: "a",
		properties: { href, ...properties },
		children: [{ type: "text", value: "Link" }],
	};
}

function run(children: Root["children"]): Root {
	const tree: Root = { type: "root", children };
	rehypeExternalLinks({ siteOrigin: SITE_ORIGIN })(tree);
	return tree;
}

describe("rehypeExternalLinks", () => {
	it("annotates external links and appends an aria-hidden icon", () => {
		const tree = run([link("https://example.com/docs")]);
		const anchor = tree.children[0] as Element;

		expect(anchor.properties.target).toBe("_blank");
		expect(anchor.properties.rel).toEqual(["noopener", "noreferrer"]);
		expect(anchor.properties.className).toEqual(["external-link"]);
		expect(anchor.children).toHaveLength(2);
		expect(anchor.children[1]).toEqual({
			type: "element",
			tagName: "span",
			properties: {
				className: ["external-link-icon"],
				ariaHidden: "true",
			},
			children: [],
		});
	});

	it("leaves internal, hash, and same-origin links unchanged", () => {
		const tree = run([
			link("/blog/"),
			link("#section"),
			link(`${SITE_ORIGIN}/about/`),
			link("//khoirul.me/blog/"),
		]);

		for (const child of tree.children) {
			const anchor = child as Element;
			expect(anchor.properties.target).toBeUndefined();
			expect(anchor.properties.rel).toBeUndefined();
			expect(anchor.properties.className).toBeUndefined();
			expect(anchor.children).toHaveLength(1);
		}
	});

	it("ignores non-web protocols", () => {
		const tree = run([link("mailto:hello@example.com"), link("tel:+123")]);

		for (const child of tree.children) {
			const anchor = child as Element;
			expect(anchor.properties.target).toBeUndefined();
			expect(anchor.children).toHaveLength(1);
		}
	});

	it("preserves existing classes and rel tokens, and is idempotent", () => {
		const tree = run([
			link("https://example.com", {
				className: ["custom"],
				rel: "nofollow",
			}),
		]);

		rehypeExternalLinks({ siteOrigin: SITE_ORIGIN })(tree);

		const anchor = tree.children[0] as Element;
		expect(anchor.properties.className).toEqual(["custom", "external-link"]);
		expect(anchor.properties.rel).toEqual([
			"nofollow",
			"noopener",
			"noreferrer",
		]);
		expect(anchor.children).toHaveLength(2);
	});
});
