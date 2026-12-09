import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

/** Disable animations and force visibility of fade-up elements for consistent audits. */
export async function preparePageForAxe(
	page: Page,
	{ keepDark = false }: { keepDark?: boolean } = {},
) {
	await page.waitForLoadState("networkidle");
	// Reset dark mode to ensure clean light-mode state, unless testing dark mode
	if (!keepDark) {
		await page.evaluate(() =>
			document.documentElement.classList.remove("dark"),
		);
	}
	await page.addStyleTag({
		content: `
			*, *::before, *::after {
				transition-duration: 0s !important;
				animation-duration: 0s !important;
			}
			[data-fade-up="true"], .scroll-reveal, .opacity-0 {
				opacity: 1 !important;
				transform: none !important;
			}
		`,
	});
	// Running CSS transitions override even !important declarations, so
	// force any in-flight animation (e.g. fade-up reveals) to its end state.
	await page.evaluate(() => {
		for (const animation of document.getAnimations()) {
			animation.finish();
		}
	});
}

/** Run axe-core and assert zero violations, optionally excluding selectors. */
export async function assertNoA11yViolations(
	page: Page,
	options?: { exclude?: string[]; disableRules?: string[] },
) {
	const builder = new AxeBuilder({ page }).withTags([
		"wcag2a",
		"wcag2aa",
		"wcag21a",
		"wcag21aa",
		"wcag22a",
		"wcag22aa",
		"best-practice",
	]);

	if (options?.exclude) {
		for (const selector of options.exclude) {
			builder.exclude(selector);
		}
	}

	if (options?.disableRules) {
		builder.disableRules(options.disableRules);
	}

	const results = await builder.analyze();
	expect(results.violations).toEqual([]);
}
