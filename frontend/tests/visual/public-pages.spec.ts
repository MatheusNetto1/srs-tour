import { expect, test } from "@playwright/test";
import { indicatorsApiFixture } from "../fixtures/indicators";
import { routeUrl, waitForStablePage } from "./helpers";

const routes = [
	{ path: "/", name: "home" },
	{ path: "/indicadores", name: "indicadores" },
	{ path: "/relatorios", name: "relatorios" },
	{ path: "/sobre", name: "sobre" },
];

const viewports = [
	{ name: "1440x900", width: 1440, height: 900 },
	{ name: "768x1024", width: 768, height: 1024 },
	{ name: "390x844", width: 390, height: 844 },
];

for (const vp of viewports) {
	test.describe(`viewport ${vp.name}`, () => {
		test.use({ viewport: { width: vp.width, height: vp.height } });

		for (const route of routes) {
			test(`Snapshot: ${route.name} (${vp.name})`, async ({ page }) => {
				// Sem backend: a API de indicadores é interceptada com a fixture.
				await page.route("**/api/v1/indicators**", (route) =>
					route.fulfill({
						status: 200,
						contentType: "application/json",
						body: JSON.stringify(indicatorsApiFixture),
					}),
				);
				await page.goto(routeUrl(route.path));
				await waitForStablePage(page);
				await expect(page).toHaveScreenshot(`${route.name}__${vp.name}.png`, {
					fullPage: true,
				});
			});
		}
	});
}
