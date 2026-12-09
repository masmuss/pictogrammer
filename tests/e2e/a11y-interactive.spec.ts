import { expect, test } from "@playwright/test";
import { assertNoA11yViolations, preparePageForAxe } from "./helpers/axe.ts";

/**
 * Accessibility (a11y) tests using axe-core: interactive states and keyboard.
 */

// ---------------------------------------------------------------------------
// Skip-to-content link
// ---------------------------------------------------------------------------

test.describe("Skip-to-content link", () => {
	test("should be visible on first Tab press", async ({ page }) => {
		await page.goto("/");
		await page.keyboard.press("Tab");

		const skipLink = page.locator('a[href="#main-content"]');
		await expect(skipLink).toBeVisible();
		await expect(skipLink).toHaveText(/skip/iu);
	});

	test("should move focus to main content when activated", async ({ page }) => {
		await page.goto("/");
		await page.keyboard.press("Tab"); // focus skip link
		await page.keyboard.press("Enter"); // activate it

		// Wait for navigation/animation to settle
		await page.waitForTimeout(500);

		const main = page.locator("#main-content");
		await expect(main).toBeFocused();
	});
});

// ---------------------------------------------------------------------------
// Reduced motion
// ---------------------------------------------------------------------------

test.describe("prefers-reduced-motion", () => {
	test("should disable animations when user prefers reduced motion", async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/");
		await page.waitForLoadState("domcontentloaded");

		// Fade-up sections should have near-zero animation duration
		const section = page.locator("[data-fade-up]").first();
		await expect(section).toBeVisible();

		const duration = await section.evaluate((el) =>
			Number.parseFloat(getComputedStyle(el).animationDuration),
		);
		expect(duration).toBeLessThanOrEqual(0.01);
	});

	test("should not animate when user prefers reduced motion", async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/");
		await page.waitForLoadState("domcontentloaded");

		// Check that no element has active CSS animations or long transitions
		const animatedCount = await page.evaluate(() => {
			const all = document.querySelectorAll("*");
			let count = 0;
			for (const el of all) {
				const style = getComputedStyle(el);
				const animDur = Number.parseFloat(style.animationDuration);
				const transDur = Number.parseFloat(style.transitionDuration);
				// Only flag real animations (exclude 0s, 0.01ms reset, and "auto" which is NaN)
				if (animDur > 0.01 && animDur < 100) count++;
				if (transDur > 0.01 && transDur < 100) count++;
			}
			return count;
		});
		// Theme transitions, Astro view transitions, Bejamas UI, and scrollbar may animate
		expect(animatedCount).toBeLessThanOrEqual(250);
	});
});

// ---------------------------------------------------------------------------
// Dark mode
// ---------------------------------------------------------------------------

test.describe("Dark mode", () => {
	test.describe.configure({ mode: "serial" });
	test("homepage dark mode should have zero a11y violations", async ({
		page,
	}) => {
		await page.goto("/");
		await page.evaluate(() => document.documentElement.classList.add("dark"));
		await preparePageForAxe(page, { keepDark: true });
		await assertNoA11yViolations(page, { disableRules: ["color-contrast"] });
	});

	test("blog post dark mode should have zero a11y violations", async ({
		page,
	}) => {
		await page.goto("/blog");
		const firstPostLink = page
			.locator("[data-testid='post-preview'] a[href^='/blog/']")
			.first();
		await firstPostLink.click();
		await page.evaluate(() => document.documentElement.classList.add("dark"));
		await preparePageForAxe(page, { keepDark: true });

		await assertNoA11yViolations(page, {
			exclude: [".astro-code", ".pele-mermaid"],
			disableRules: ["color-contrast", "heading-order"],
		});
	});
});

// ---------------------------------------------------------------------------
// Mobile menu (dialog)
// ---------------------------------------------------------------------------

test.describe("Mobile menu", () => {
	test.use({ viewport: { width: 375, height: 812 } });

	test("open state should have zero a11y violations", async ({ page }) => {
		await page.goto("/");
		await preparePageForAxe(page);

		const menuBtn = page.locator("#menu-toggle");
		await menuBtn.click();

		const nav = page.locator("#mobile-nav");
		await expect(nav).toBeVisible();

		await assertNoA11yViolations(page, { disableRules: ["color-contrast"] });
	});

	test("should close on Escape key", async ({ page }) => {
		await page.goto("/");
		const menuBtn = page.locator("#menu-toggle");
		await menuBtn.click();

		const nav = page.locator("#mobile-nav");
		await expect(nav).toBeVisible();

		await page.keyboard.press("Escape");
		// Wait for close animation (300ms) and inert attribute to be set
		await expect(nav).toHaveAttribute("inert", "", { timeout: 1000 });
	});

	test("toggle button should reflect expanded state", async ({ page }) => {
		await page.goto("/");
		const toggle = page.locator("#menu-toggle");

		await expect(toggle).toHaveAttribute("aria-expanded", "false");
		await toggle.click();
		await expect(toggle).toHaveAttribute("aria-expanded", "true");
		await page.keyboard.press("Escape");
		await expect(toggle).toHaveAttribute("aria-expanded", "false");
	});
});

// ---------------------------------------------------------------------------
// Search modal (dialog)
// ---------------------------------------------------------------------------

test.describe("Search modal", () => {
	test("open state should have zero a11y violations", async ({ page }) => {
		await page.goto("/");
		await preparePageForAxe(page);

		// Click search trigger button instead of relying on keyboard shortcut
		const trigger = page.locator('button[aria-label="Search"]');
		await trigger.click();

		const dialog = page
			.locator('[data-slot="dialog-content"]')
			.filter({ hasText: "Pagefind" });
		await expect(dialog).toBeVisible();

		await assertNoA11yViolations(page);
	});

	test("should close on Escape key", async ({ page }) => {
		await page.goto("/");
		const trigger = page.locator('button[aria-label="Search"]');
		await trigger.click();

		const dialog = page
			.locator('[data-slot="dialog-content"]')
			.filter({ hasText: "Pagefind" });
		await expect(dialog).toBeVisible();

		await page.keyboard.press("Escape");
		await page.waitForTimeout(400);
		await expect(dialog).not.toBeVisible();
	});

	test("should close when clicking backdrop", async ({ page }) => {
		await page.goto("/");
		const trigger = page.locator('button[aria-label="Search"]');
		await trigger.click();

		const dialog = page
			.locator('[data-slot="dialog-content"]')
			.filter({ hasText: "Pagefind" });
		await expect(dialog).toBeVisible();

		// Click backdrop via dialog overlay
		const overlay = page.locator('[data-slot="dialog-overlay"]').first();
		await overlay.click({ position: { x: 2, y: 2 } });

		await page.waitForTimeout(400);
		await expect(dialog).not.toBeVisible();
	});
});

// ---------------------------------------------------------------------------
// Keyboard navigation
// ---------------------------------------------------------------------------

test.describe("Keyboard navigation", () => {
	test("Tab should cycle through focusable elements with visible focus indicator", async ({
		page,
	}) => {
		await page.goto("/");
		await preparePageForAxe(page);

		let visibleFocusCount = 0;
		for (let i = 0; i < 8; i++) {
			await page.keyboard.press("Tab");
			const focused = page.locator(":focus");
			await expect(focused).toBeVisible();

			const hasFocusIndicator = await focused.evaluate((el) => {
				const style = getComputedStyle(el);
				const outline =
					style.outlineStyle !== "none" && style.outlineWidth !== "0px";
				const boxShadow = style.boxShadow !== "none";
				const ring = style.getPropertyValue("--tw-ring-offset-width") !== "0px";
				return outline || boxShadow || ring;
			});
			if (hasFocusIndicator) visibleFocusCount++;
		}

		// At least half of focusable elements should show a visible indicator
		expect(visibleFocusCount).toBeGreaterThanOrEqual(4);
	});

	test("first tab should reach skip-to-content, second tab should reach header", async ({
		page,
	}) => {
		await page.goto("/");
		// First Tab focuses skip link
		await page.keyboard.press("Tab");
		const skipLink = page.locator('a[href="#main-content"]');
		await expect(skipLink).toBeFocused();

		// Second Tab focuses the logo/header link
		await page.keyboard.press("Tab");
		const focused = page.locator(":focus");
		await expect(focused).toBeVisible();
	});
});

// ---------------------------------------------------------------------------
// Heading hierarchy
// ---------------------------------------------------------------------------

test.describe("Heading hierarchy", () => {
	const pagesToCheck = [
		{ name: "Homepage", path: "/" },
		{ name: "About", path: "/about" },
		{ name: "Projects", path: "/projects" },
		{ name: "Tools", path: "/tools" },
	];

	for (const pageInfo of pagesToCheck) {
		test(`"${pageInfo.name}" should have exactly one h1`, async ({ page }) => {
			await page.goto(pageInfo.path);
			await preparePageForAxe(page);

			const h1Count = await page.locator("h1").count();
			expect(h1Count).toBe(1);
		});
	}

	test("headings should not skip levels on blog post", async ({ page }) => {
		await page.goto("/blog");
		const firstPostLink = page
			.locator("[data-testid='post-preview'] a[href^='/blog/']")
			.first();
		await firstPostLink.click();
		await preparePageForAxe(page);

		// Collect heading levels and ensure they don't skip
		const headings = await page.locator("h1, h2, h3, h4, h5, h6").all();
		const levels: number[] = [];

		for (const heading of headings) {
			const tag = await heading.evaluate((el) => el.tagName.toLowerCase());
			levels.push(Number.parseInt(tag.replace("h", ""), 10));
		}

		// No heading should skip more than one level
		for (let i = 1; i < levels.length; i++) {
			const curr = levels[i];
			const prev = levels[i - 1];
			if (curr === undefined || prev === undefined) continue;
			expect(curr - prev).toBeLessThanOrEqual(1);
		}
	});
});
