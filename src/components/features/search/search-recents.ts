import type { CommandGroup, CommandItem, CommandKind } from "./search-commands";

const STORAGE_KEY = "search:recent";
const MAX_RECENTS = 5;

export interface RecentStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

export interface RecentEntry {
	id: string;
	kind: CommandKind;
	label: string;
	icon?: string;
	href: string;
}

function isRecentEntry(value: unknown): value is RecentEntry {
	if (!value || typeof value !== "object") return false;

	const entry = value as Partial<RecentEntry>;
	return typeof entry.id === "string" && typeof entry.href === "string";
}

export function readRecents(storage: RecentStorage): RecentEntry[] {
	try {
		const raw = storage.getItem(STORAGE_KEY);
		if (!raw) return [];

		const parsed: unknown = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter(isRecentEntry) : [];
	} catch {
		return [];
	}
}

export function mergeRecent(
	entries: RecentEntry[],
	item: CommandItem,
	max = MAX_RECENTS,
): RecentEntry[] {
	if (!item.href) return entries;

	const entry: RecentEntry = {
		id: item.id,
		kind: item.kind,
		label: item.label,
		icon: item.icon,
		href: item.href,
	};

	return [
		entry,
		...entries.filter((existing) => existing.id !== item.id),
	].slice(0, max);
}

export function saveRecent(storage: RecentStorage, item: CommandItem): void {
	if (!item.href) return;

	try {
		const entries = mergeRecent(readRecents(storage), item);
		storage.setItem(STORAGE_KEY, JSON.stringify(entries));
	} catch {
		// Storage can be unavailable (private mode, quota); recents are optional.
	}
}

export function clearRecents(storage: RecentStorage): void {
	try {
		storage.setItem(STORAGE_KEY, "[]");
	} catch {
		// Storage can be unavailable (private mode, quota); recents are optional.
	}
}

export function resolveRecents(
	entries: RecentEntry[],
	available: CommandItem[],
): CommandItem[] {
	const byId = new Map(available.map((item) => [item.id, item]));

	return entries.map(
		(entry) =>
			byId.get(entry.id) ?? {
				id: entry.id,
				kind: entry.kind,
				label: entry.label,
				icon: entry.icon,
				href: entry.href,
			},
	);
}

export function createRecentGroup(
	entries: RecentEntry[],
	available: CommandItem[],
): CommandGroup | null {
	const items = resolveRecents(entries, available);
	if (items.length === 0) return null;

	return { id: "recent", label: "Recent", items };
}
