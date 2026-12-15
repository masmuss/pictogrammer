import { describe, expect, it } from "vitest";
import type { SearchResources } from "@/components/features/search/search-commands";
import type { RecentStorage } from "@/components/features/search/search-recents";
import {
	actionCommandGroups,
	defaultCommandGroups,
	staticCommandGroups,
} from "@/components/features/search/search-sources";

const resources: SearchResources = {
	pages: [{ id: "page:home", kind: "page", label: "Home", href: "/" }],
	posts: [],
	projects: [
		{
			id: "project:a",
			kind: "project",
			label: "A",
			href: "https://example.com/a",
		},
	],
};

function createStorage(initial: Record<string, string> = {}): RecentStorage {
	const data = new Map(Object.entries(initial));
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => {
			data.set(key, value);
		},
	};
}

describe("staticCommandGroups", () => {
	it("keeps content groups in order and appends actions", () => {
		const groups = staticCommandGroups(resources, createStorage());

		expect(groups.map((group) => group.id)).toEqual([
			"pages",
			"projects",
			"actions",
		]);
	});
});

describe("actionCommandGroups", () => {
	it("returns only the actions group", () => {
		expect(
			actionCommandGroups(createStorage()).map((group) => group.id),
		).toEqual(["actions"]);
	});
});

describe("defaultCommandGroups", () => {
	it("prepends recents when storage has entries", () => {
		const storage = createStorage({
			"search:recent": JSON.stringify([
				{
					id: "page:home",
					kind: "page",
					label: "Home",
					href: "/",
				},
			]),
		});

		const groups = defaultCommandGroups(resources, storage);

		expect(groups[0]?.id).toBe("recent");
		expect(groups[0]?.items[0]?.id).toBe("page:home");
	});

	it("omits recents when storage is empty", () => {
		const groups = defaultCommandGroups(resources, createStorage());

		expect(groups.map((group) => group.id)).toEqual([
			"pages",
			"projects",
			"actions",
		]);
	});
});
