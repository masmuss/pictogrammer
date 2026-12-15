import { describe, expect, it } from "vitest";
import type { CommandItem } from "@/components/features/search/search-commands";
import {
	clearRecents,
	createRecentGroup,
	mergeRecent,
	type RecentStorage,
	readRecents,
	resolveRecents,
	saveRecent,
} from "@/components/features/search/search-recents";

function command(
	id: string,
	label: string,
	extra: Partial<CommandItem> = {},
): CommandItem {
	return { id, kind: "page", label, href: `/${id}`, ...extra };
}

function createStorage(initial: Record<string, string> = {}): RecentStorage {
	const data = new Map(Object.entries(initial));
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => {
			data.set(key, value);
		},
	};
}

describe("readRecents", () => {
	it("returns an empty list for missing or invalid data", () => {
		expect(readRecents(createStorage())).toEqual([]);
		expect(readRecents(createStorage({ "search:recent": "nope" }))).toEqual([]);
	});

	it("drops entries without an id or href", () => {
		const storage = createStorage({
			"search:recent": JSON.stringify([
				{ id: "page:home", kind: "page", label: "Home", href: "/" },
				{ id: "broken", label: "Broken" },
			]),
		});

		expect(readRecents(storage).map((entry) => entry.id)).toEqual([
			"page:home",
		]);
	});
});

describe("mergeRecent", () => {
	it("puts the newest item first and dedupes by id", () => {
		const first = mergeRecent([], command("page:home", "Home"));
		const second = mergeRecent(first, command("page:about", "About"));
		const again = mergeRecent(second, command("page:home", "Home"));

		expect(again.map((entry) => entry.id)).toEqual(["page:home", "page:about"]);
	});

	it("caps the list", () => {
		let entries = mergeRecent([], command("page:0", "Zero"), 2);
		entries = mergeRecent(entries, command("page:1", "One"), 2);
		entries = mergeRecent(entries, command("page:2", "Two"), 2);

		expect(entries.map((entry) => entry.id)).toEqual(["page:2", "page:1"]);
	});

	it("ignores items without href", () => {
		expect(
			mergeRecent([], command("action:theme", "Theme", { href: undefined })),
		).toEqual([]);
	});
});

describe("saveRecent", () => {
	it("persists href items", () => {
		const storage = createStorage();

		saveRecent(storage, command("page:home", "Home"));

		expect(readRecents(storage)[0]?.id).toBe("page:home");
	});

	it("clears stored recents", () => {
		const storage = createStorage();
		saveRecent(storage, command("page:home", "Home"));

		clearRecents(storage);

		expect(readRecents(storage)).toEqual([]);
	});
});

describe("resolveRecents", () => {
	it("prefers the live item over the stored snapshot", () => {
		const live = command("action:rss", "RSS (live)", { kind: "action" });
		const resolved = resolveRecents(
			[
				{
					id: "action:rss",
					kind: "action",
					label: "Old label",
					href: "/old",
				},
			],
			[live],
		);

		expect(resolved[0]?.label).toBe("RSS (live)");
	});

	it("falls back to the snapshot for items that no longer exist", () => {
		const resolved = resolveRecents(
			[
				{
					id: "content:/blog/a",
					kind: "content",
					label: "A",
					href: "/blog/a",
				},
			],
			[],
		);

		expect(resolved[0]).toMatchObject({
			id: "content:/blog/a",
			href: "/blog/a",
		});
	});
});

describe("createRecentGroup", () => {
	it("returns null when there are no recents", () => {
		expect(createRecentGroup([], [])).toBeNull();
	});

	it("builds a labelled group", () => {
		const group = createRecentGroup(
			[{ id: "page:home", kind: "page", label: "Home", href: "/" }],
			[],
		);

		expect(group?.label).toBe("Recent");
		expect(group?.items[0]?.id).toBe("page:home");
	});
});
