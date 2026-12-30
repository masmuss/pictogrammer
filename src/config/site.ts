import type {
	FaviconLink,
	Header,
	NavLink,
	OgPageMeta,
	Page,
	SiteConfig,
	SocialLink,
} from "./types";

const socialLinks: SocialLink[] = [
	{
		text: "GitHub",
		href: "https://github.com/masmuss",
		icon: "ph:github-logo",
		showInHeader: true,
	},
	{
		text: "Twitter",
		href: "https://x.com/rexbocho",
		icon: "ph:x-logo",
		showInHeader: true,
	},
	{
		text: "LinkedIn",
		href: "https://www.linkedin.com/in/masmuss",
		icon: "ph:linkedin-logo",
	},
	{
		text: "Instagram",
		href: "https://www.instagram.com/pictogrammmer",
		icon: "ph:instagram-logo",
	},
	{
		text: "Threads",
		href: "https://www.threads.net/@khoe__rul",
		icon: "ph:threads-logo",
	},
	{
		text: "Wiki",
		href: "https://wiki.khoirul.me",
		icon: "ph:notebook",
	},
];

export const header: Header = {
	logo: {
		src: "/logo.svg",
		alt: "Website Logo",
	},
	textLinks: [
		{ text: "About", href: "/about" },
		{ text: "Blog", href: "/blog" },
		{ text: "Projects", href: "/projects" },
		{ text: "Now", href: "/now" },
	],
};

export const footerLinks: NavLink[] = [
	{ text: "Reading List", href: "/reading-list" },
	{ text: "Tools", href: "/tools" },
	{ text: "Colophon", href: "/colophon" },
	{ text: "RSS", href: "/rss.xml" },
];

const faviconLinks: FaviconLink[] = [
	{
		rel: "apple-touch-icon",
		sizes: "180x180",
		href: "/favicon/apple-touch-icon.png",
	},
	{
		rel: "icon",
		type: "image/png",
		sizes: "192x192",
		href: "/favicon/android-chrome-192x192.png",
	},
	{
		rel: "icon",
		type: "image/png",
		sizes: "32x32",
		href: "/favicon/favicon-32x32.png",
	},
	{
		rel: "icon",
		type: "image/png",
		sizes: "16x16",
		href: "/favicon/favicon-16x16.png",
	},
	{ rel: "manifest", href: "/favicon/site.webmanifest" },
	{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
	{
		rel: "icon",
		href: "/favicon.svg",
		type: "image/svg+xml",
		media: "(prefers-color-scheme: light)",
	},
	{ rel: "sitemap", href: "/sitemap-index.xml" },
];

const page: Page = {
	blogLinks: [
		{
			text: "Blog",
			href: "/blog",
		},
	],
};

const ogPages: Record<string, OgPageMeta> = {
	about: {
		title: "About",
		description:
			"Learn more about Khoirul Fattah - a full-stack developer and photographer based in Surabaya.",
	},
	blog: {
		title: "Blog",
		description:
			"Read my latest blog posts on various topics including technology, programming, and personal experiences.",
	},
	notes: {
		title: "Notes",
		description: "Learning notes, tutorials, and project documentation.",
	},
	projects: {
		title: "Projects",
		description:
			"Explore my projects that showcase my skills and creativity in various domains.",
	},
	reflections: {
		title: "Reflections",
		description: "Personal thoughts, reflections, and life experiences.",
	},
	series: {
		title: "Series",
		description: "Grouped writing series organized by specific topics.",
	},
	tags: {
		title: "All Tags",
		description: "A list of all the topics I've written about in my posts.",
	},
	tools: {
		title: "Tools",
		description:
			"Explore the tools and software I use daily to enhance my productivity and creativity.",
	},
	now: {
		title: "Now",
		description: "What I'm currently up to right now.",
	},
	colophon: {
		title: "Colophon",
		description: "How this digital garden is crafted and maintained.",
	},
	"reading-list": {
		title: "Reading List",
		description: "Books I've read, currently reading, or want to read.",
	},
};

const siteConfig: SiteConfig = {
	author: "Ahmad Musafir Khoirul Fattah",
	title: "pictogrammer",
	subtitle: "Khoirul's Personal Website",
	homepage: "https://khoirul.me",
	description:
		"Personal website of Khoirul Fattah: full-stack projects with a backend focus, technical writing, and photography from Surabaya.",
	email: "hello@khoirul.me",
	cvLink:
		"https://github.com/masmuss/curriculum-vitae/releases/download/latest/Ahmad_Musafir_Khoirul_Fattah_Software_Engineer_CV.pdf",
	image: {
		src: "/og.png",
		alt: "Open Graph",
	},
	date: {
		locale: "id-ID",
		options: {
			day: "numeric",
			month: "short",
			year: "numeric",
		},
	},
	socialLinks,
	header,
	footerLinks,
	page,
	ogPages,
	faviconLinks,
};

export default siteConfig;
