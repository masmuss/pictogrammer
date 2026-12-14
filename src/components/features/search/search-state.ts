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
	activeId: string | null;
}

export function createInitialState(): SearchState {
	return {
		query: "",
		groups: [],
		flatItems: [],
		isSearching: false,
		activeId: null,
	};
}

export function setGroups(state: SearchState, groups: CommandGroup[]): void {
	state.groups = groups;
	state.flatItems = flattenGroups(groups);
	state.activeId = state.flatItems[0]?.id ?? null;
}

export function getActiveItem(state: SearchState): CommandItem | null {
	return state.flatItems.find((item) => item.id === state.activeId) ?? null;
}

export function resetState(state: SearchState): void {
	state.query = "";
	state.groups = [];
	state.flatItems = [];
	state.isSearching = false;
	state.activeId = null;
}
