import type { CommandGroup, CommandItem } from "./search-commands";

export const MAX_RESULTS_PER_GROUP = 5;

const RECENT_BOOST = 15;
const MIN_RELATIVE_SCORE = 0.35;

export interface MatchOptions {
	boostIds?: ReadonlySet<string>;
	limit?: number;
}

export function resultLimitForQuery(query: string): number {
	const length = normalize(query).length;

	if (length <= 2) return 3;
	if (length <= 4) return 4;
	return MAX_RESULTS_PER_GROUP;
}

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
	options: MatchOptions = {},
): CommandGroup[] {
	const limit = options.limit ?? resultLimitForQuery(query);

	return groups
		.map((group) => {
			const scored = group.items
				.map((item) => {
					const baseScore = scoreCommand(item, query);
					const boost =
						baseScore > 0 && options.boostIds?.has(item.id) ? RECENT_BOOST : 0;

					return { item, score: baseScore + boost };
				})
				.filter(({ score }) => score > 0)
				.sort((a, b) => b.score - a.score);

			const bestScore = scored[0]?.score ?? 0;
			const items = scored
				.filter(({ score }) => score >= bestScore * MIN_RELATIVE_SCORE)
				.slice(0, limit)
				.map(({ item }) => item);

			return { ...group, items };
		})
		.filter((group) => group.items.length > 0);
}

export function prioritizeRecent(
	items: CommandItem[],
	recentHrefs: ReadonlySet<string>,
): CommandItem[] {
	return [...items].sort(
		(a, b) =>
			Number(recentHrefs.has(b.href ?? "")) -
			Number(recentHrefs.has(a.href ?? "")),
	);
}
