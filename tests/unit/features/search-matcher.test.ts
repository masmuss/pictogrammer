import { describe, expect, it } from "vitest";
import type {
	CommandGroup,
	CommandItem,
} from "@/components/features/search/search-commands";
import {
	MAX_RESULTS_PER_GROUP,
	matchCommandGroups,
	parseSearchQuery,
	scoreCommand,
} from "@/components/features/search/search-matcher";

function command(
	id: string,
	label: string,
	extra: Partial<CommandItem> = {},
): CommandItem {
	return { id, kind: "page", label, ...extra };
}

describe("scoreCommand", () => {
	it("scores prefix matches above substring matches", () => {
		const prefix = scoreCommand(command("a", "Home"), "home");
		const substring = scoreCommand(command("b", "Go Home"), "home");

		expect(prefix).toBeGreaterThan(substring);
		expect(substring).toBeGreaterThan(0);
	});

	it("matches fuzzy subsequences", () => {
		expect(scoreCommand(command("a", "Colophon"), "clph")).toBeGreaterThan(0);
	});

	it("matches keywords", () => {
		const item = command("a", "Blog", { keywords: ["article", "post"] });

		expect(scoreCommand(item, "article")).toBeGreaterThan(0);
	});

	it("is case insensitive", () => {
		expect(scoreCommand(command("a", "Projects"), "PROJ")).toBe(
			scoreCommand(command("a", "Projects"), "proj"),
		);
	});

	it("returns zero when nothing matches", () => {
		expect(scoreCommand(command("a", "Home"), "zzz")).toBe(0);
	});
});

describe("parseSearchQuery", () => {
	it("uses action mode for a > prefix", () => {
		expect(parseSearchQuery("> copy")).toEqual({
			mode: "actions",
			needle: "copy",
		});
	});

	it("keeps normal queries in all mode and trims them", () => {
		expect(parseSearchQuery("  Home ")).toEqual({
			mode: "all",
			needle: "Home",
		});
	});

	it("treats a bare > as action mode with an empty needle", () => {
		expect(parseSearchQuery(">")).toEqual({ mode: "actions", needle: "" });
	});
});

describe("matchCommandGroups", () => {
	const groups: CommandGroup[] = [
		{
			id: "pages",
			label: "Pages",
			items: [
				command("page:home", "Home"),
				command("page:about", "About"),
				command("page:reading", "Reading List"),
			],
		},
		{
			id: "actions",
			label: "Actions",
			items: [command("action:theme", "Toggle theme", { kind: "action" })],
		},
	];

	it("drops groups without matches", () => {
		const result = matchCommandGroups(groups, "home");

		expect(result.map((group) => group.id)).toEqual(["pages"]);
		expect(result[0]?.items.map((item) => item.id)).toEqual(["page:home"]);
	});

	it("ranks items by score", () => {
		const result = matchCommandGroups(
			[
				{
					id: "pages",
					label: "Pages",
					items: [
						command("page:sub", "Go Home"),
						command("page:prefix", "Home"),
					],
				},
			],
			"home",
		);

		expect(result[0]?.items[0]?.id).toBe("page:prefix");
	});

	it("caps the number of items per group", () => {
		const many = Array.from({ length: MAX_RESULTS_PER_GROUP + 2 }, (_, i) =>
			command(`page:${i}`, `Home ${i}`),
		);
		const result = matchCommandGroups(
			[{ id: "pages", label: "Pages", items: many }],
			"home",
		);

		expect(result[0]?.items).toHaveLength(MAX_RESULTS_PER_GROUP);
	});
});
