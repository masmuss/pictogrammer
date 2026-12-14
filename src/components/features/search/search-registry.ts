import type { CommandGroup, CommandItem } from "./search-commands";

export interface SearchResources {
	pages: CommandItem[];
	posts: CommandItem[];
	projects: CommandItem[];
}

const EMPTY_RESOURCES: SearchResources = {
	pages: [],
	posts: [],
	projects: [],
};

export function parseSearchResources(
	json: string | null | undefined,
): SearchResources {
	if (!json) return EMPTY_RESOURCES;

	try {
		const parsed = JSON.parse(json) as Partial<SearchResources>;
		return {
			pages: parsed.pages ?? [],
			posts: parsed.posts ?? [],
			projects: parsed.projects ?? [],
		};
	} catch {
		return EMPTY_RESOURCES;
	}
}

export function readSearchResources(root: ParentNode): SearchResources {
	const element = root.querySelector<HTMLScriptElement>(
		"script[data-search-commands]",
	);
	return parseSearchResources(element?.textContent);
}

export function createDefaultGroups(
	resources: SearchResources,
): CommandGroup[] {
	return [
		{ id: "pages", label: "Pages", items: resources.pages },
		{ id: "posts", label: "Posts", items: resources.posts },
		{ id: "projects", label: "Projects", items: resources.projects },
	].filter((group) => group.items.length > 0);
}
