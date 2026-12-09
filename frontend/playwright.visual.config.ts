import process from "node:process";
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
	testDir: "./tests/visual",
	snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
	expect: {
		// threshold 0.05 (padrão 0.2): o scrim do hero equivale a 0.093-0.167 na
		// fórmula YIQ do pixelmatch e passava invisível. maxDiffPixelRatio 0.0001
		// (padrão do repo era 0.001): a troca de cor do gráfico mexe em ~0.04-0.07%
		// dos pixels e ficava abaixo do limite antigo. Ver tests/visual/README.md.
		toHaveScreenshot: {
			animations: "disabled",
			threshold: 0.05,
			maxDiffPixelRatio: 0.0001,
		},
	},
	use: {
		baseURL: process.env.VISUAL_BASE_URL ?? "http://localhost:5173",
		contextOptions: { reducedMotion: "reduce" },
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},
	],
	webServer: process.env.VISUAL_BASE_URL
		? undefined
		: {
				command: "npm run dev",
				url: "http://localhost:5173",
				reuseExistingServer: true,
			},
});
