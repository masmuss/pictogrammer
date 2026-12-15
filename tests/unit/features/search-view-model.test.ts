import { describe, expect, it } from "vitest";
import type { CommandItem } from "@/components/features/search/search-commands";
import {
	createInitialState,
	setGroups,
} from "@/components/features/search/search-state";
import { buildSearchView } from "@/components/features/search/search-view-model";

function command(
	id: string,
	label: string,
	extra: Partial<CommandItem> = {},
): CommandItem {
	return { id, kind: "page", label, ...extra };
}

function stateWithGroups() {
	const state = createInitialState();
	setGroups(state, [
		{
			id: "pages",
			label: "Pages",
			items: [command("page:home", "Home"), command("page:about", "About")],
		},
		{
			id: "actions",
			label: "Actions",
			items: [command("action:theme", "Toggle theme", { kind: "action" })],
		},
	]);
	return state;
}

describe("buildSearchView", () => {
	it("returns hint for an empty query with no items", () => {
		const view = buildSearchView(createInitialState());

		expect(view.mode).toBe("hint");
		expect(view.hasQuery).toBe(false);
	});

	it("returns pending while searching with no items", () => {
		const state = createInitialState();
		state.query = "as";
		state.isSearching = true;

		const view = buildSearchView(state);

		expect(view.mode).toBe("pending");
		expect(view.isSearching).toBe(true);
	});

	it("returns empty when the query has no matches", () => {
		const state = createInitialState();
		state.query = "zzz";

		const view = buildSearchView(state);

		expect(view.mode).toBe("empty");
		expect(view.hasQuery).toBe(true);
		expect(view.emptyMessage).toBe('No results for "zzz"');
	});

	it("numbers options across groups and marks the active one", () => {
		const state = stateWithGroups();
		state.activeIndex = 2;

		const view = buildSearchView(state);

		expect(view.mode).toBe("results");
		expect(view.groups).toHaveLength(2);
		expect(view.options.map((option) => option.optionId)).toEqual([
			"search-option-0",
			"search-option-1",
			"search-option-2",
		]);
		expect(view.options.map((option) => option.index)).toEqual([0, 1, 2]);
		expect(view.activeOptionId).toBe("search-option-2");
		expect(view.options[2]?.selected).toBe(true);
		expect(view.options[0]?.selected).toBe(false);
	});

	it("drops empty groups", () => {
		const state = createInitialState();
		setGroups(state, [
			{ id: "pages", label: "Pages", items: [] },
			{ id: "actions", label: "Actions", items: [command("a", "A")] },
		]);

		expect(buildSearchView(state).groups.map((group) => group.id)).toEqual([
			"actions",
		]);
	});

	it("hides the count label for short queries", () => {
		const state = stateWithGroups();
		state.query = "h";

		expect(buildSearchView(state).countLabel).toBeNull();
	});

	it("shows the count label for search queries", () => {
		const state = stateWithGroups();
		state.query = "home";

		expect(buildSearchView(state).countLabel).toBe("3 results found");
	});
});
