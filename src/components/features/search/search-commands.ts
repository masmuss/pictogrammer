export type CommandKind = "page" | "post" | "project" | "action" | "content";

export interface CommandItem {
	id: string;
	kind: CommandKind;
	label: string;
	subtitle?: string;
	icon?: string;
	keywords?: string[];
	href?: string;
	run?: () => string | undefined | Promise<string | undefined>;
}

export interface CommandGroup {
	id: string;
	label: string;
	items: CommandItem[];
}

export interface SearchResources {
	pages: CommandItem[];
	posts: CommandItem[];
	projects: CommandItem[];
}

export function flattenGroups(groups: CommandGroup[]): CommandItem[] {
	return groups.flatMap((group) => group.items);
}
