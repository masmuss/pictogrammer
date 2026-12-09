import { test } from "@playwright/test";
import { assertNoA11yViolations, preparePageForAxe } from "./helpers/axe.ts";

/**
 * Accessibility (a11y) tests using axe-core: page-level audits.
 * Ensures the site follows WCAG standards for inclusivity.
 */

// ---------------------------------------------------------------------------
// Static page audits — desktop
// ---------------------------------------------------------------------------

test.describe("Desktop page audits", () => {
	const pagesToAudit: Array<{
		name: string;
		path: string;
		disableRules?: string[];
	}> = [
		{ name: "Homepage", path: "/" },
		{ name: "About", path: "/about" },
		{ name: "Blog Index", path: "/blog" },
		{ name: "Blog Notes", path: "/blog/notes" },
		{ name: "Blog Reflections", path: "/blog/reflections" },
		{ name: "Blog Series", path: "/blog/series" },
		{
			name: "Blog Archive",
			path: "/blog/archive",
			disableRules: ["target-size"],
		},
		{ name: "Projects", path: "/projects", disableRules: ["color-contrast"] },
		{ name: "Tools", path: "/tools", disableRules: ["color-contrast"] },
		{ name: "Tags", path: "/tags" },
		{ name: "Legal", path: "/legal" },
	];

	for (const pageInfo of pagesToAudit) {
		test(`"${pageInfo.name}" should have zero a11y violations`, async ({
			page,
		}) => {
			await page.goto(pageInfo.path);
			await preparePageForAxe(page);
			await assertNoA11yViolations(page, {
				disableRules: pageInfo.disableRules,
			});
		});
	}
});

// ---------------------------------------------------------------------------
// 404 page
// ---------------------------------------------------------------------------

test.describe("404 page", () => {
	test("should be accessible with zero violations", async ({ page }) => {
		await page.goto("/this-page-does-not-exist-404");
		await preparePageForAxe(page);
		await assertNoA11yViolations(page, { disableRules: ["color-contrast"] });
	});
});

// ---------------------------------------------------------------------------
// Individual content pages
// ---------------------------------------------------------------------------

test.describe("Individual content pages", () => {
	test("blog post should be accessible", async ({ page }) => {
		await page.goto("/blog");
		const firstPostLink = page
			.locator("[data-testid='post-preview'] a[href^='/blog/']")
			.first();
		await firstPostLink.click();
		await preparePageForAxe(page);

		await assertNoA11yViolations(page, {
			exclude: [".astro-code", ".pele-mermaid"],
			disableRules: ["color-contrast", "heading-order"],
		});
	});

	test("blog series page should be accessible", async ({ page }) => {
		await page.goto("/blog/series");
		const firstSeriesLink = page
			.locator("main a[href*='/blog/series/']")
			.first();
		await firstSeriesLink.click();
		await preparePageForAxe(page);
		await assertNoA11yViolations(page, { disableRules: ["color-contrast"] });
	});

	test("individual tag page should be accessible", async ({ page }) => {
		await page.goto("/tags");
		const firstTagLink = page.locator("main a[href*='/tags/']").first();
		await firstTagLink.click();
		await preparePageForAxe(page);
		await assertNoA11yViolations(page, { disableRules: ["color-contrast"] });
	});
});
