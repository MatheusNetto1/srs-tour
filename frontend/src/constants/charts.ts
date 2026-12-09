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

// Props compartilhadas do Recharts (eixos, grade e tooltip), para todos os
// gráficos terem a mesma aparência: fonte do corpo, 12px, texto em `--srs-ink-muted`
// e grade em `--srs-border` (dataviz.md). Espalhe-as no componente: `<XAxis {...axisProps} />`.
const chartText = {
	fontFamily: "var(--srs-font-body)",
	fontSize: 12,
	fill: "var(--srs-ink-muted)",
} as const;

export const axisProps = {
	tick: chartText,
	tickLine: false,
	axisLine: { stroke: "var(--srs-border)" },
} as const;

// Grade horizontal leve, sem linhas verticais.
export const gridProps = {
	stroke: "var(--srs-border)",
	vertical: false,
} as const;

export const tooltipProps = {
	cursor: { fill: "var(--srs-surface-muted)", stroke: "var(--srs-border)" },
	contentStyle: {
		fontFamily: "var(--srs-font-body)",
		fontSize: 12,
		color: "var(--srs-ink)",
		background: "var(--srs-surface)",
		border: "1px solid var(--srs-border)",
		borderRadius: "var(--srs-radius-sm)",
		boxShadow: "none",
	},
	labelStyle: { color: "var(--srs-ink)", fontWeight: 600 },
	itemStyle: { color: "var(--srs-ink)" },
} as const;

// Entrada curta (≤ 300ms) e sem animação para quem pediu menos movimento.
export function chartAnimation() {
	const reduceMotion =
		typeof window !== "undefined" &&
		typeof window.matchMedia === "function" &&
		window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	return { isAnimationActive: !reduceMotion, animationDuration: 300 };
}
