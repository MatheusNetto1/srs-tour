import { expect, test } from "@playwright/test";

import { indicatorsApiFixture } from "../fixtures/indicators";

test.describe("Home page", () => {
	test.beforeEach(async ({ page }) => {
		await page.route("**/api/v1/indicators**", (route) =>
			route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify(indicatorsApiFixture),
			}),
		);
	});

	test("displays the main public content", async ({ page }) => {
		await page.goto("/");

		await expect(
			page.getByRole("heading", {
				level: 1,
				name: /dados para compreender e fortalecer o turismo/i,
			}),
		).toBeVisible();

		await expect(
			page.getByRole("link", {
				name: /explorar indicadores/i,
			}),
		).toBeVisible();

		await expect(
			page.getByRole("link", {
				name: /ver relatórios/i,
			}),
		).toBeVisible();

		await expect(page.getByText("1.284")).toBeVisible();
	});

	test("navigates to indicators", async ({ page }) => {
		await page.goto("/");

		await page
			.getByRole("link", {
				name: /explorar indicadores/i,
			})
			.click();

		await expect(page).toHaveURL(/\/indicadores$/);
	});
});
