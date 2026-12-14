import { describe, expect, it } from "vitest";
import { createActionGroup } from "@/components/features/search/search-actions";

describe("createActionGroup", () => {
	it("returns the actions group with the core commands", () => {
		const group = createActionGroup();
		const ids = group.items.map((item) => item.id);

		expect(group.id).toBe("actions");
		expect(group.label).toBe("Actions");
		expect(ids).toContain("action:theme");
		expect(ids).toContain("action:copy-url");
		expect(ids).toContain("action:rss");
	});

	it("gives every action an icon", () => {
		const group = createActionGroup();

		for (const item of group.items) {
			expect(item.icon).toBeTruthy();
		}
	});

	it("keeps run-only actions free of href", () => {
		const theme = createActionGroup().items.find(
			(item) => item.id === "action:theme",
		);

		expect(theme?.run).toBeTypeOf("function");
		expect(theme?.href).toBeUndefined();
	});
});
