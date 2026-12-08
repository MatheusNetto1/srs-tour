// Cores dos gráficos como referências aos tokens `--srs-data-*` (e à marca) de
// src/styles/tokens.css: os valores não se repetem aqui. O Recharts repassa a
// string para `fill`/`stroke` do SVG, que aceita `var(...)`. A ordem segue a
// skill srs-design (references/dataviz.md).
export const chartPalette = [
	"var(--srs-data-1)",
	"var(--srs-data-2)",
	"var(--srs-data-3)",
	"var(--srs-data-4)",
	"var(--srs-data-5)",
	"var(--srs-data-6)",
] as const;

// Cores das séries dos gráficos de Indicadores. Série única usa o roxo da
// paleta (data-1), tanto na linha quanto nas barras (dataviz.md).
export const chartColors = {
	line: chartPalette[0],
	bar: chartPalette[0],
} as const;
