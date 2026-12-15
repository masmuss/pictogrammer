import { MIN_QUERY_LENGTH } from "@/lib/search/constants";
import type { CommandItem } from "./search-commands";
import type { SearchState } from "./search-state";

export type SearchViewMode = "hint" | "pending" | "empty" | "results";

export interface SearchOptionView {
	index: number;
	optionId: string;
	command: CommandItem;
	selected: boolean;
}

export interface SearchGroupView {
	id: string;
	label: string;
	options: SearchOptionView[];
}

export interface SearchView {
	mode: SearchViewMode;
	groups: SearchGroupView[];
	options: SearchOptionView[];
	activeOptionId: string | null;
	countLabel: string | null;
	emptyMessage: string | null;
	isSearching: boolean;
}

export function optionId(index: number): string {
	return `search-option-${index}`;
}

function emptyView(mode: SearchViewMode, isSearching: boolean): SearchView {
	return {
		mode,
		groups: [],
		options: [],
		activeOptionId: null,
		countLabel: null,
		emptyMessage: null,
		isSearching,
	};
}

export function buildSearchView(state: SearchState): SearchView {
	const isSearch = state.query.trim().length >= MIN_QUERY_LENGTH;
	const options: SearchOptionView[] = [];
	const groups: SearchGroupView[] = state.groups
		.filter((group) => group.items.length > 0)
		.map((group) => ({
			id: group.id,
			label: group.label,
			options: group.items.map((command) => {
				const index = options.length;
				const option: SearchOptionView = {
					index,
					optionId: optionId(index),
					command,
					selected: index === state.activeIndex,
				};
				options.push(option);
				return option;
			}),
		}));

	if (options.length > 0) {
		return {
			mode: "results",
			groups,
			options,
			activeOptionId: options[state.activeIndex]?.optionId ?? null,
			countLabel: isSearch ? `${options.length} results found` : null,
			emptyMessage: null,
			isSearching: state.isSearching,
		};
	}

	if (state.isSearching) {
		return emptyView("pending", true);
	}

	if (isSearch) {
		return {
			...emptyView("empty", false),
			emptyMessage: `No results for "${state.query}"`,
		};
	}

	return emptyView("hint", false);
}
