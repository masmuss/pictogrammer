import { describe, expect, it } from "vitest";
import type { CommandItem } from "@/components/features/search/search-commands";
import { pagefindResultsToGroup } from "@/components/features/search/search-content";
import { renderCommandIcon } from "@/components/features/search/search-icons";
import {
	createInitialState,
	getActiveItem,
	resetState,
	setGroups,
} from "@/components/features/search/search-state";
import { MIN_QUERY_LENGTH, SEARCH_DEBOUNCE_MS } from "@/lib/search/constants";
import { normalizeResultUrl } from "@/lib/search/pagefind";

function command(id: string): CommandItem {
	return { id, kind: "page", label: id };
}

describe("createInitialState", () => {
	it("returns an empty command state", () => {
		expect(createInitialState()).toEqual({
			query: "",
			groups: [],
			flatItems: [],
			isSearching: false,
			activeId: null,
		});
	});
});

describe("setGroups", () => {
	it("flattens groups and selects the first item", () => {
		const state = createInitialState();

		setGroups(state, [
			{
				id: "pages",
				label: "Pages",
				items: [command("page:home"), command("page:about")],
			},
			{ id: "actions", label: "Actions", items: [command("action:theme")] },
		]);

		expect(state.flatItems.map((item) => item.id)).toEqual([
			"page:home",
			"page:about",
			"action:theme",
		]);
		expect(state.activeId).toBe("page:home");
	});

	it("clears the selection when there are no items", () => {
		const state = createInitialState();
		state.activeId = "stale";

		setGroups(state, []);

		expect(state.flatItems).toEqual([]);
		expect(state.activeId).toBeNull();
	});
});

describe("getActiveItem", () => {
	it("returns the item matching the active id", () => {
		const state = createInitialState();
		setGroups(state, [
			{ id: "pages", label: "Pages", items: [command("page:home")] },
		]);

		expect(getActiveItem(state)?.id).toBe("page:home");
	});

	it("returns null when the active id is missing", () => {
		const state = createInitialState();
		state.activeId = "missing";

		expect(getActiveItem(state)).toBeNull();
	});
});

describe("resetState", () => {
	it("clears query, groups, items, and selection", () => {
		const state = createInitialState();
		state.query = "astro";
		setGroups(state, [
			{ id: "content", label: "", items: [command("content:/blog/a")] },
		]);
		state.isSearching = true;

		resetState(state);

		expect(state).toEqual(createInitialState());
	});
});

describe("pagefindResultsToGroup", () => {
	it("maps pagefind results to content command items", () => {
		const group = pagefindResultsToGroup([
			{
				url: "/dist/blog/a/",
				excerpt: "<mark>A</mark>",
				meta: { title: "A" },
			},
		]);

		expect(group.items[0]).toMatchObject({
			id: "content:0:/blog/a",
			kind: "content",
			label: "A",
			subtitle: "<mark>A</mark>",
			href: "/blog/a",
		});
	});
});

describe("renderCommandIcon", () => {
	it("renders a phosphor svg for a known icon", () => {
		const svg = renderCommandIcon("house");

		expect(svg).toContain("<svg");
		expect(svg).toContain('viewBox="0 0 256 256"');
	});

	it("renders nothing for an unknown or missing icon", () => {
		expect(renderCommandIcon("missing")).toBe("");
		expect(renderCommandIcon()).toBe("");
	});
});

describe("normalizeResultUrl", () => {
	it("strips /dist/ prefix and trailing slash", () => {
		const result = normalizeResultUrl({
			url: "/dist/blog/a/",
			excerpt: "e",
			meta: { title: "A" },
		});
		expect(result.url).toBe("/blog/a");
	});

	it("leaves clean urls untouched", () => {
		const result = normalizeResultUrl({
			url: "/projects",
			excerpt: "e",
			meta: { title: "P" },
		});
		expect(result.url).toBe("/projects");
	});
});

describe("search thresholds", () => {
	it("requires at least 2 chars before searching", () => {
		expect(MIN_QUERY_LENGTH).toBe(2);
	});

	it("debounces rapid keystrokes", () => {
		expect(SEARCH_DEBOUNCE_MS).toBeGreaterThan(0);
	});
});
