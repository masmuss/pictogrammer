import { Window } from "happy-dom";
import { beforeEach, describe, expect, it } from "vitest";
import type { CommandItem } from "@/components/features/search/search-commands";
import { SearchRenderer } from "@/components/features/search/search-render";
import {
	createInitialState,
	setGroups,
} from "@/components/features/search/search-state";
import { buildSearchView } from "@/components/features/search/search-view-model";

const happyWindow = new Window();
Object.assign(globalThis, {
	window: happyWindow,
	document: happyWindow.document,
});

function command(
	id: string,
	label: string,
	extra: Partial<CommandItem> = {},
): CommandItem {
	return { id, kind: "page", label, ...extra };
}

function setupRenderer(): SearchRenderer {
	document.body.innerHTML = `
		<div id="search-dialog">
			<div data-slot="dialog-content">
				<span data-search-input-icon></span>
				<input data-search-input />
				<div data-search-spinner class="hidden"></div>
				<div data-search-hint></div>
				<div data-search-empty class="hidden"></div>
				<div data-search-status class="hidden">
					<span data-search-count></span>
				</div>
				<div data-search-list class="hidden" role="listbox"></div>
				<button data-search-esc></button>
				<span data-search-feedback class="hidden"></span>
			</div>
		</div>`;

	const root = document.getElementById("search-dialog");
	if (!root) throw new Error("missing dialog root");
	return new SearchRenderer(root);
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

function element(selector: string): HTMLElement {
	const found = document.querySelector<HTMLElement>(selector);
	if (!found) throw new Error(`missing element: ${selector}`);
	return found;
}

beforeEach(() => {
	document.body.innerHTML = "";
});

describe("SearchRenderer", () => {
	it("renders grouped options and syncs ARIA selection", () => {
		const renderer = setupRenderer();
		renderer.render(buildSearchView(stateWithGroups()));

		const list = element("[data-search-list]");
		const input = element("[data-search-input]") as HTMLInputElement;

		expect(list.classList.contains("hidden")).toBe(false);
		expect(list.querySelectorAll("[data-search-result]")).toHaveLength(3);
		expect(list.querySelectorAll('[role="group"]')).toHaveLength(2);
		expect(input.getAttribute("aria-activedescendant")).toBe("search-option-0");
		expect(
			document.getElementById("search-option-0")?.getAttribute("aria-selected"),
		).toBe("true");
	});

	it("updates the selection without re-rendering options", () => {
		const renderer = setupRenderer();
		renderer.render(buildSearchView(stateWithGroups()));
		const firstOption = document.getElementById("search-option-0");

		renderer.updateSelection(1);

		expect(document.getElementById("search-option-0")).toBe(firstOption);
		expect(
			document.getElementById("search-option-0")?.getAttribute("aria-selected"),
		).toBe("false");
		expect(
			document.getElementById("search-option-1")?.getAttribute("aria-selected"),
		).toBe("true");
		expect(
			(element("[data-search-input]") as HTMLInputElement).getAttribute(
				"aria-activedescendant",
			),
		).toBe("search-option-1");
	});

	it("shows the hint for an empty query", () => {
		const renderer = setupRenderer();
		renderer.render(buildSearchView(createInitialState()));

		expect(element("[data-search-hint]").classList.contains("hidden")).toBe(
			false,
		);
		expect(element("[data-search-list]").classList.contains("hidden")).toBe(
			true,
		);
		expect(element("[data-search-input-icon]").getAttribute("data-icon")).toBe(
			"command",
		);
	});

	it("swaps the input icon when a query is present", () => {
		const state = createInitialState();
		state.query = "as";
		state.isSearching = true;

		const renderer = setupRenderer();
		renderer.render(buildSearchView(state));

		expect(element("[data-search-input-icon]").getAttribute("data-icon")).toBe(
			"magnifying-glass",
		);
	});

	it("hides every panel while searching", () => {
		const state = createInitialState();
		state.query = "as";
		state.isSearching = true;

		const renderer = setupRenderer();
		renderer.render(buildSearchView(state));

		expect(element("[data-search-hint]").classList.contains("hidden")).toBe(
			true,
		);
		expect(element("[data-search-empty]").classList.contains("hidden")).toBe(
			true,
		);
		expect(element("[data-search-list]").classList.contains("hidden")).toBe(
			true,
		);
	});

	it("shows the empty message when nothing matches", () => {
		const state = createInitialState();
		state.query = "zzz";

		const renderer = setupRenderer();
		renderer.render(buildSearchView(state));

		const empty = element("[data-search-empty]");
		expect(empty.classList.contains("hidden")).toBe(false);
		expect(empty.textContent).toContain('No results for "zzz"');
	});

	it("shows the count only for search queries", () => {
		const renderer = setupRenderer();
		const state = stateWithGroups();
		state.query = "home";

		renderer.render(buildSearchView(state));

		expect(element("[data-search-status]").classList.contains("hidden")).toBe(
			false,
		);
		expect(element("[data-search-count]").textContent).toBe("3 results found");
	});
});
