import { describe, expect, it } from "vitest";
import type { CommandItem } from "@/components/features/search/search-commands";
import {
	createDefaultGroups,
	parseSearchResources,
} from "@/components/features/search/search-registry";

function command(id: string, kind: CommandItem["kind"] = "page"): CommandItem {
	return { id, kind, label: id };
}

describe("parseSearchResources", () => {
	it("returns empty resources for missing or invalid json", () => {
		expect(parseSearchResources(undefined)).toEqual({
			pages: [],
			posts: [],
			projects: [],
		});
		expect(parseSearchResources("not json")).toEqual({
			pages: [],
			posts: [],
			projects: [],
		});
	});

	it("parses known fields and defaults missing ones", () => {
		const resources = parseSearchResources(
			JSON.stringify({ pages: [command("page:home")] }),
		);

		expect(resources.pages).toEqual([command("page:home")]);
		expect(resources.posts).toEqual([]);
		expect(resources.projects).toEqual([]);
	});
});

describe("createDefaultGroups", () => {
	it("keeps group order and drops empty groups", () => {
		const groups = createDefaultGroups({
			pages: [command("page:home")],
			posts: [],
			projects: [command("project:veka", "project")],
		});

		expect(groups.map((group) => group.id)).toEqual(["pages", "projects"]);
		expect(groups[0]?.label).toBe("Pages");
	});
});
