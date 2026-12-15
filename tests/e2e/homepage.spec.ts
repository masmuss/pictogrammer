import { expect, test } from "@playwright/test";

/**
 * Basic E2E tests for the homepage and core global site features.
 */
test("homepage has correct title and brand", async ({ page }) => {
	await page.goto("/");

	// Verify the page title contains the brand name
	await expect(page).toHaveTitle(/pictogrammer/);

	// Ensure author name is present on the page
	const bodyText = await page.textContent("body");
	expect(bodyText).toContain("Khoirul");
});

test("navigation to blog works", async ({ page }) => {
	await page.goto("/");

	// Click the "Blog" link in the navigation bar
	await page.click("nav >> text=Blog");

	// Verify that the URL has changed to the blog index
	await expect(page).toHaveURL(/\/blog/);
});

test("404 page shows correct content", async ({ page }) => {
	await page.goto("/non-existent-page");

	// Verify that the 404 heading is visible
	await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
	await expect(page.getByText("Frame Not Found")).toBeVisible();

	// Verify navigation link cards are visible
	await expect(page.locator("a[href='/']").first()).toBeVisible();
	await expect(page.locator("a[href='/blog']").first()).toBeVisible();
});

test("theme toggle changes mode", async ({ page }) => {
	await page.goto("/");

	const html = page.locator("html");

	// Locate the first dark mode toggle button (handles desktop/mobile duplicates)
	const toggle = page.locator('button[aria-label="Toggle Dark Mode"]').first();

	// Capture the initial theme state
	const isInitiallyDark = await html.evaluate((el) =>
		el.classList.contains("dark"),
	);

	await toggle.click();

	// Verify that the 'dark' class was toggled on the <html> element
	if (isInitiallyDark) {
		await expect(html).not.toHaveClass(/dark/);
	} else {
		await expect(html).toHaveClass(/dark/);
	}
});

test("search modal supports open, close, no-results, and keyboard navigation", async ({
	page,
}) => {
	await page.goto("/");

	const searchTrigger = page.locator('button[aria-label="Search"]');
	await searchTrigger.click();

	const modal = page
		.locator('[data-slot="dialog-content"]')
		.filter({ hasText: "Pagefind" });
	await expect(modal).toBeVisible();

	const searchInput = page.getByPlaceholder("Search projects, articles...");
	await expect(searchInput).toBeFocused();

	await expect(modal.getByText("Pages", { exact: true })).toBeVisible();
	await expect(modal.locator("[data-search-result]").first()).toBeVisible();

	await expect(searchInput).toHaveAttribute("role", "combobox");
	const activeDescendant = await searchInput.getAttribute(
		"aria-activedescendant",
	);
	expect(activeDescendant).not.toBeNull();
	await expect(page.locator(`#${activeDescendant}`)).toHaveAttribute(
		"aria-selected",
		"true",
	);

	await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
	await modal.getByRole("option", { name: "Copy current URL" }).click();
	await expect(modal.getByText("URL copied")).toBeVisible();

	await searchInput.fill("> toggle");
	await expect(
		modal.getByRole("option", { name: "Toggle theme" }),
	).toBeVisible();
	await expect(modal.getByText("Pages", { exact: true })).not.toBeVisible();

	await page.keyboard.press("Escape");
	await expect(modal).not.toBeVisible();

	await page.keyboard.press("ControlOrMeta+KeyK");
	await expect(modal).toBeVisible();

	await searchInput.fill("zzzzzzzz-no-match-987654321");
	await expect(page.getByText(/No results for/)).toBeVisible();

	await searchInput.fill("Ahmad Musafir");
	await expect(page.getByText(/\d+ results found/)).toBeVisible();

	const initialURL = page.url();
	// Click on the first search result item to navigate
	const firstResult = modal.locator("[data-search-result]").first();
	await firstResult.click();

	// Verify navigation occurred by checking that the URL changed
	await page.waitForURL((url) => url.href !== initialURL);
	expect(page.url()).not.toBe(initialURL);

	await page.waitForFunction(() => typeof window.__openSearch === "function");
	await page.locator('button[aria-label="Search"]').click();
	await expect(page.getByText("Recent", { exact: true })).toBeVisible();
});

test("search keyboard navigation keeps moving past duplicate recent items", async ({
	page,
}) => {
	await page.addInitScript(() => {
		localStorage.setItem(
			"search:recent",
			JSON.stringify([
				{
					id: "page:about",
					kind: "page",
					label: "About",
					icon: "user",
					href: "/about",
				},
			]),
		);
	});

	await page.goto("/");
	await page.locator('button[aria-label="Search"]').click();

	const selected = page.locator('[data-search-result][aria-selected="true"]');
	await expect(selected).toContainText("About");

	const labels: string[] = [];
	for (let i = 0; i < 4; i++) {
		await page.keyboard.press("ArrowDown");
		labels.push((await selected.locator("h3").textContent()) ?? "");
	}

	expect(labels).toEqual(["Home", "About", "Blog", "Projects"]);
});

test("search modal navigates with arrow keys", async ({ page }) => {
	await page.goto("/");
	await page.locator('button[aria-label="Search"]').click();
	await expect(
		page
			.locator('[data-slot="dialog-content"]')
			.filter({ hasText: "Pagefind" }),
	).toBeVisible();

	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("Enter");

	await page.waitForURL("**/about");
});

test("search modal runs the theme action", async ({ page }) => {
	await page.goto("/");
	await page.locator('button[aria-label="Search"]').click();

	const modal = page
		.locator('[data-slot="dialog-content"]')
		.filter({ hasText: "Pagefind" });
	await expect(modal).toBeVisible();

	const html = page.locator("html");
	const wasDark = await html.evaluate((el) => el.classList.contains("dark"));

	await modal.getByRole("option", { name: "Toggle theme" }).click();

	await expect(modal.getByText(/Dark mode|Light mode/)).toBeVisible();
	expect(await html.evaluate((el) => el.classList.contains("dark"))).toBe(
		!wasDark,
	);
});

test("search dialog keeps side gutters on mobile", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await page.goto("/");
	await page.locator('button[aria-label="Search"]').click();

	const modal = page
		.locator('[data-slot="dialog-content"]')
		.filter({ has: page.locator("[data-search-input]") });
	await expect(modal).toBeVisible();

	const box = await modal.boundingBox();
	expect(box).not.toBeNull();
	expect(box?.x).toBeGreaterThanOrEqual(15);
	expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(375 - 15);

	const overflow = await modal
		.locator("[data-search-list]")
		.evaluate((el) => el.scrollWidth - el.clientWidth);
	expect(overflow).toBeLessThanOrEqual(1);
});

test("search clears recent items from the action panel", async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem(
			"search:recent",
			JSON.stringify([
				{
					id: "page:about",
					kind: "page",
					label: "About",
					icon: "user",
					href: "/about",
				},
			]),
		);
	});

	await page.goto("/");
	await page.locator('button[aria-label="Search"]').click();

	const modal = page
		.locator('[data-slot="dialog-content"]')
		.filter({ has: page.locator("[data-search-input]") });
	await expect(modal.getByText("Recent", { exact: true })).toBeVisible();

	await modal.getByRole("option", { name: "Clear recent searches" }).click();

	await expect(modal.getByText("Recent searches cleared")).toBeVisible();
	await expect(modal.getByText("Recent", { exact: true })).not.toBeVisible();
});
