import { describe, expect, it } from "vitest";
import { createActionGroup } from "@/components/features/search/search-actions";
import {
	type RecentStorage,
	readRecents,
} from "@/components/features/search/search-recents";

function createStorage(initial: Record<string, string> = {}): RecentStorage {
	const data = new Map(Object.entries(initial));
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => {
			data.set(key, value);
		},
	};
}

describe("createActionGroup", () => {
	it("returns the actions group with the core commands", () => {
		const group = createActionGroup(createStorage());
		const ids = group.items.map((item) => item.id);

		expect(group.id).toBe("actions");
		expect(group.label).toBe("Actions");
		expect(ids).toContain("action:theme");
		expect(ids).toContain("action:copy-url");
		expect(ids).toContain("action:clear-recents");
		expect(ids).toContain("action:rss");
	});

	it("gives every action an icon", () => {
		const group = createActionGroup(createStorage());

		for (const item of group.items) {
			expect(item.icon).toBeTruthy();
		}
	});

	it("keeps run-only actions free of href", () => {
		const theme = createActionGroup(createStorage()).items.find(
			(item) => item.id === "action:theme",
		);

		expect(theme?.run).toBeTypeOf("function");
		expect(theme?.href).toBeUndefined();
	});

	it("clears stored recents", async () => {
		const storage = createStorage({
			"search:recent": JSON.stringify([
				{ id: "page:home", kind: "page", label: "Home", href: "/" },
			]),
		});

		const action = createActionGroup(storage).items.find(
			(item) => item.id === "action:clear-recents",
		);
		const message = await action?.run?.();

		expect(readRecents(storage)).toEqual([]);
		expect(message).toBe("Recent searches cleared");
	});
});
