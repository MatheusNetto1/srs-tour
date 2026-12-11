import { expect, test } from "@playwright/test";

import { indicatorsApiFixture } from "../fixtures/indicators";

test.describe("Indicators page", () => {
	test.beforeEach(async ({ page }) => {
		await page.route("**/api/v1/indicators**", (route) =>
			route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify(indicatorsApiFixture),
			}),
		);
	});

	test("displays the public indicators dashboard", async ({ page }) => {
		await page.goto("/indicadores");

		await expect(
			page.getByRole("heading", {
				level: 1,
				name: /indicadores turísticos/i,
			}),
		).toBeVisible();

		await expect(
			page.getByRole("heading", {
				name: /evolução dos estabelecimentos/i,
			}),
		).toBeVisible();

		await expect(
			page.getByRole("heading", {
				name: /distribuição por setor/i,
			}),
		).toBeVisible();
	});

	test("filters indicators by sector", async ({ page }) => {
		await page.goto("/indicadores");

		await page
			.getByRole("combobox", {
				name: /setor/i,
			})
			.selectOption("Alimentação");

		await expect(
			page.getByText("Estabelecimentos de alimentação"),
		).toBeVisible();

		await expect(
			page.getByText("Empresas de serviços turísticos"),
		).not.toBeVisible();
	});

	test("filters indicators by period", async ({ page }) => {
		await page.goto("/indicadores");

		await page
			.getByRole("combobox", {
				name: /período/i,
			})
			.selectOption("2025");

		await expect(page.getByText(/estabelecimentos em 2025/i)).toBeVisible();
	});

	test("renders the evolution line with the --srs-data-1 token color", async ({
		page,
	}) => {
		await page.goto("/indicadores");

		const line = page.locator(".recharts-line-curve").first();
		await expect(line).toBeVisible();

		const { rendered, token } = await line.evaluate((el) => {
			// Resolve o token pelo mesmo caminho do navegador (cor computada).
			const probe = document.createElement("span");
			probe.style.color = "var(--srs-data-1)";
			document.body.appendChild(probe);
			const token = getComputedStyle(probe).color;
			probe.remove();
			return { rendered: getComputedStyle(el).stroke, token };
		});

		expect(token).toBe("rgb(108, 92, 224)");
		expect(rendered).toBe(token);
	});

	for (const width of [375, 768, 1280]) {
		test(`shows the value labels of the sector bars at ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto("/indicadores");

			const labels = page.locator(".recharts-label-list text");

			await expect(labels).toHaveCount(3);
			await expect(labels.first()).toBeVisible();
			await expect(labels.first()).toHaveText("58");
		});
	}
});
