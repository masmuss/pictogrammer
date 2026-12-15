import {
	type CommandGroup,
	type CommandItem,
	flattenGroups,
} from "./search-commands";

export interface SearchState {
	query: string;
	groups: CommandGroup[];
	flatItems: CommandItem[];
	isSearching: boolean;
	activeIndex: number;
}

export function createInitialState(): SearchState {
	return {
		query: "",
		groups: [],
		flatItems: [],
		isSearching: false,
		activeIndex: -1,
	};
}

export function setGroups(state: SearchState, groups: CommandGroup[]): void {
	state.groups = groups;
	state.flatItems = flattenGroups(groups);
	state.activeIndex = state.flatItems.length > 0 ? 0 : -1;
}

export function getActiveItem(state: SearchState): CommandItem | null {
	return state.flatItems[state.activeIndex] ?? null;
}

export function resetState(state: SearchState): void {
	state.query = "";
	state.groups = [];
	state.flatItems = [];
	state.isSearching = false;
	state.activeIndex = -1;
}
