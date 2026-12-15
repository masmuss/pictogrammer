import { getAllPosts, getAllProjects } from "@/lib/contents";
import { getPostUrl } from "@/lib/utils/post-route";
import type { CommandItem, SearchResources } from "./search-commands";

const PAGES: CommandItem[] = [
	{ id: "page:home", kind: "page", label: "Home", icon: "house", href: "/" },
	{
		id: "page:about",
		kind: "page",
		label: "About",
		icon: "user",
		href: "/about",
	},
	{
		id: "page:blog",
		kind: "page",
		label: "Blog",
		icon: "article",
		href: "/blog",
	},
	{
		id: "page:projects",
		kind: "page",
		label: "Projects",
		icon: "folder",
		href: "/projects",
	},
	{ id: "page:now", kind: "page", label: "Now", icon: "clock", href: "/now" },
	{
		id: "page:reading-list",
		kind: "page",
		label: "Reading List",
		icon: "book-open",
		href: "/reading-list",
	},
	{
		id: "page:tools",
		kind: "page",
		label: "Tools",
		icon: "wrench",
		href: "/tools",
	},
	{
		id: "page:colophon",
		kind: "page",
		label: "Colophon",
		icon: "palette",
		href: "/colophon",
	},
	{
		id: "page:legal",
		kind: "page",
		label: "Legal",
		icon: "scales",
		href: "/legal",
	},
];

const MAX_POSTS = 5;
const MAX_PROJECTS = 6;

export async function buildSearchResources(): Promise<SearchResources> {
	const posts: CommandItem[] = (await getAllPosts(MAX_POSTS)).map((post) => ({
		id: `post:${post.id}`,
		kind: "post",
		label: post.data.title,
		icon: "article",
		href: getPostUrl(post),
	}));

	const projects: CommandItem[] = (await getAllProjects())
		.slice(0, MAX_PROJECTS)
		.map((project, index) => ({
			id: `project:${index}:${project.text}`,
			kind: "project",
			label: project.text,
			icon: "git-branch",
			href: project.liveHref ?? project.repoHref ?? project.href ?? "/projects",
		}));

	return { pages: PAGES, posts, projects };
}

export function serializeSearchResources(resources: SearchResources): string {
	return JSON.stringify(resources).replace(/</g, "\\u003c");
}
