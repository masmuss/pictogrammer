import type { CommandGroup, CommandItem } from "./search-commands";

export const MAX_RESULTS_PER_GROUP = 5;

export interface ParsedSearchQuery {
	mode: "all" | "actions";
	needle: string;
}

export function parseSearchQuery(query: string): ParsedSearchQuery {
	const trimmed = query.trim();

	if (trimmed.startsWith(">")) {
		return { mode: "actions", needle: trimmed.slice(1).trim() };
	}

	return { mode: "all", needle: trimmed };
}

function normalize(value: string): string {
	return value.trim().toLowerCase();
}

function scoreText(text: string, needle: string): number {
	const haystack = text.toLowerCase();
	const direct = haystack.indexOf(needle);

	if (direct === 0) return 100;
	if (direct > 0) return 80 - Math.min(direct, 20);

	let cursor = 0;
	let score = 0;
	let streak = 0;

	for (const char of needle) {
		const index = haystack.indexOf(char, cursor);
		if (index === -1) return 0;

		streak = index === cursor ? streak + 1 : 0;
		score += 10 + streak * 2;
		cursor = index + 1;
	}

	return score;
}

export function scoreCommand(item: CommandItem, query: string): number {
	const needle = normalize(query);
	if (!needle) return 0;

	const fields = [item.label, ...(item.keywords ?? [])];
	return Math.max(...fields.map((field) => scoreText(field, needle)));
}

export function matchCommandGroups(
	groups: CommandGroup[],
	query: string,
): CommandGroup[] {
	return groups
		.map((group) => {
			const items = group.items
				.map((item) => ({ item, score: scoreCommand(item, query) }))
				.filter(({ score }) => score > 0)
				.sort((a, b) => b.score - a.score)
				.slice(0, MAX_RESULTS_PER_GROUP)
				.map(({ item }) => item);

			return { ...group, items };
		})
		.filter((group) => group.items.length > 0);
}
