import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { chartColors, chartPalette } from "../../../src/constants/charts";

const tokens = readFileSync("src/styles/tokens.css", "utf-8");

function tokenValue(name: string): string | undefined {
	return tokens.match(new RegExp(`${name}: *(#[0-9a-fA-F]{6})`))?.[1];
}

describe("paleta dos gráficos", () => {
	it("usa os tokens --srs-data-* na ordem do dataviz.md", () => {
		expect(chartPalette).toEqual([
			"var(--srs-data-1)",
			"var(--srs-data-2)",
			"var(--srs-data-3)",
			"var(--srs-data-4)",
			"var(--srs-data-5)",
			"var(--srs-data-6)",
		]);
	});

	it("usa o roxo da paleta (data-1) na linha e nas barras de Indicadores", () => {
		expect(chartColors).toEqual({
			line: "var(--srs-data-1)",
			bar: "var(--srs-data-1)",
		});
	});

	it("todo token usado existe em tokens.css com os valores da identidade", () => {
		const ordem = [
			"#6c5ce0",
			"#27b7fd",
			"#5fe6e0",
			"#fada77",
			"#b986ed",
			"#f3b8f7",
		];

		ordem.forEach((hex, i) => {
			expect(tokenValue(`--srs-data-${i + 1}`)?.toLowerCase()).toBe(hex);
		});
		expect(tokenValue("--srs-brand-blue")?.toLowerCase()).toBe("#0a4aad");
	});
});
