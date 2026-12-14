import {
	normalizeResultUrl,
	type PagefindResultData,
} from "@/lib/search/pagefind";
import type { CommandGroup } from "./search-commands";

export function pagefindResultsToGroup(
	results: PagefindResultData[],
): CommandGroup {
	return {
		id: "content",
		label: "Content",
		items: results.map((raw, index) => {
			const result = normalizeResultUrl(raw);
			return {
				id: `content:${index}:${result.url}`,
				kind: "content",
				label: result.meta.title,
				subtitle: result.excerpt,
				icon: "file-text",
				href: result.url,
			};
		}),
	};
}
