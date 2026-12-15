import siteConfig from "@/config/site";
import type { CommandGroup, CommandItem } from "./search-commands";
import { clearRecents, type RecentStorage } from "./search-recents";

function toggleTheme(): string {
	const isDark = document.documentElement.classList.contains("dark");
	const theme = isDark ? "light" : "dark";

	document.dispatchEvent(
		new CustomEvent("theme-change", { detail: { theme } }),
	);

	return theme === "dark" ? "Dark mode" : "Light mode";
}

async function copyCurrentUrl(): Promise<string> {
	if (!navigator.clipboard) return "Clipboard unavailable";

	await navigator.clipboard.writeText(window.location.href);
	return "URL copied";
}

function createActionItems(storage: RecentStorage): CommandItem[] {
	const socialActions: CommandItem[] = siteConfig.socialLinks.map((link) => ({
		id: `action:social:${link.text.toLowerCase()}`,
		kind: "action",
		label: link.text,
		icon: link.icon.replace(/^ph:/, ""),
		href: link.href,
	}));

	return [
		{
			id: "action:theme",
			kind: "action",
			label: "Toggle theme",
			icon: "moon",
			run: toggleTheme,
		},
		{
			id: "action:copy-url",
			kind: "action",
			label: "Copy current URL",
			icon: "link",
			run: copyCurrentUrl,
		},
		{
			id: "action:clear-recents",
			kind: "action",
			label: "Clear recent searches",
			icon: "trash",
			run: () => {
				clearRecents(storage);
				return "Recent searches cleared";
			},
		},
		{
			id: "action:rss",
			kind: "action",
			label: "Open RSS feed",
			icon: "rss",
			href: "/rss.xml",
		},
		...socialActions,
		{
			id: "action:email",
			kind: "action",
			label: "Email",
			icon: "envelope",
			href: `mailto:${siteConfig.email}`,
		},
	];
}

export function createActionGroup(storage: RecentStorage): CommandGroup {
	return { id: "actions", label: "Actions", items: createActionItems(storage) };
}
