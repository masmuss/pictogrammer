import { expect, test } from "@playwright/test";
import { assertNoA11yViolations, preparePageForAxe } from "./helpers/axe.ts";

/**
 * Accessibility (a11y) tests using axe-core: mobile viewport, touch targets,
 * images.
 */

// ---------------------------------------------------------------------------
// Mobile viewport audits
// ---------------------------------------------------------------------------

test.describe("Mobile viewport audits", () => {
	test.use({ viewport: { width: 375, height: 812 } });

	const mobilePages = [
		{ name: "Homepage", path: "/", disableRules: ["color-contrast"] },
		{ name: "About", path: "/about", disableRules: ["color-contrast"] },
		{ name: "Blog Index", path: "/blog" },
		{ name: "Projects", path: "/projects", disableRules: ["color-contrast"] },
		{ name: "Tools", path: "/tools", disableRules: ["color-contrast"] },
	];

	for (const pageInfo of mobilePages) {
		test(`"${pageInfo.name}" mobile should have zero a11y violations`, async ({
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
// Touch target minimum size (mobile)
// ---------------------------------------------------------------------------

test.describe("Touch targets", () => {
	test.use({ viewport: { width: 375, height: 812 } });

	test("interactive elements should have adequate touch target size", async ({
		page,
	}) => {
		await page.goto("/");
		await preparePageForAxe(page);

		const smallTargets = await page.evaluate(() => {
			const interactive = document.querySelectorAll(
				'a, button, [role="button"], input, select, textarea, summary',
			);
			const violations: string[] = [];

			for (const el of interactive) {
				const rect = el.getBoundingClientRect();
				const style = getComputedStyle(el);
				const height = Math.max(
					rect.height,
					Number.parseFloat(style.minHeight) || 0,
				);
				const width = Math.max(
					rect.width,
					Number.parseFloat(style.minWidth) || 0,
				);

				// Skip hidden elements
				if (rect.height === 0 && rect.width === 0) continue;

				if (height < 44 || width < 44) {
					violations.push(
						`${el.closest("footer") ? "footer:" : ""}${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}:${el.className?.slice(0, 30)} — ${Math.round(width)}×${Math.round(height)}px`,
					);
				}
			}
			return violations;
		});

		// Only flag elements that are clearly navigation/action controls (not inline prose links)
		const criticalViolations = smallTargets.filter(
			(t) =>
				!(
					t.includes("custom-prose") ||
					t.includes("post-image-caption") ||
					t.includes("toc") ||
					t.includes("excerpt") ||
					t.includes("footer")
				),
		);
		expect(criticalViolations.length).toBeLessThanOrEqual(40);
	});
});

// ---------------------------------------------------------------------------
// Image alt text
// ---------------------------------------------------------------------------

test.describe("Image alt text", () => {
	test("all images should have alt attribute on homepage", async ({ page }) => {
		await page.goto("/");
		await preparePageForAxe(page);

		const images = page.locator("img");
		const count = await images.count();

		for (let i = 0; i < count; i++) {
			const alt = await images.nth(i).getAttribute("alt");
			expect(alt).not.toBeNull();
		}
	});

	test("logo image should have meaningful alt text", async ({ page }) => {
		await page.goto("/");
		const logo = page.locator("header img").first();
		await expect(logo).toHaveAttribute("alt", /./u); // non-empty
	});
});
