import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { useMemo, useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	LabelList,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";

import {
	findIndicatorBySeries,
	getAvailablePeriods,
	getEvolutionSeries,
	getPeriodVariation,
	getSectorDistribution,
	useIndicators,
} from "../../api/useIndicators";
import { PageContainer } from "../../components/layout/PageContainer";
import { Card } from "../../components/ui/Card";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Eyebrow } from "../../components/ui/Eyebrow";
import { LoadingState } from "../../components/ui/LoadingState";
import { ScrollableTable } from "../../components/ui/ScrollableTable";
import { Select } from "../../components/ui/Select";
import {
	axisProps,
	chartAnimation,
	chartColors,
	gridProps,
	tooltipProps,
} from "../../constants/charts";
import type { IndicatorSector } from "../../types/indicator";

type SectorFilter = "all" | IndicatorSector;

const summarySlugs = [
	"meios-de-hospedagem",
	"leitos-disponiveis",
	"empregos-no-turismo",
];

// Enquanto os dados forem demonstrativos, a fonte é declarada como demonstrativa.
const chartSource = "Fonte: dados demonstrativos";

const numberFormat = new Intl.NumberFormat("pt-BR");
const variationFormat = new Intl.NumberFormat("pt-BR", {
	maximumFractionDigits: 1,
	signDisplay: "exceptZero",
});

// Variação sempre com sinal, seta e período de comparação (nunca só cor).
function Variation({ percent, since }: { percent: number; since: number }) {
	const Icon = percent > 0 ? ArrowUp : percent < 0 ? ArrowDown : Minus;

	return (
		<p className="mt-3 inline-flex items-center gap-1 text-srs-sm font-semibold tabular-nums text-srs-ink">
			<Icon size={14} aria-hidden="true" />
			{variationFormat.format(percent)}%
			<span className="font-normal text-srs-ink-muted">vs. {since}</span>
		</p>
	);
}

export function Indicators() {
	const [selectedSector, setSelectedSector] = useState<SectorFilter>("all");
	const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);
	const { status, data, error, refetch } = useIndicators();

	const publishedIndicators = useMemo(
		() => (data ?? []).filter((indicator) => indicator.status === "published"),
		[data],
	);

	const availablePeriods = useMemo(
		() => getAvailablePeriods(publishedIndicators),
		[publishedIndicators],
	);

	const activePeriod =
		selectedPeriod !== null && availablePeriods.includes(selectedPeriod)
			? selectedPeriod
			: (availablePeriods[0] ?? null);

	const filteredIndicators = useMemo(() => {
		if (activePeriod === null) {
			return [];
		}

		return publishedIndicators.filter((indicator) => {
			const matchesSector =
				selectedSector === "all" || indicator.sector === selectedSector;

			const matchesPeriod = indicator.period === activePeriod;

			return matchesSector && matchesPeriod;
		});
	}, [publishedIndicators, activePeriod, selectedSector]);

	const summary = useMemo(() => {
		if (activePeriod === null) {
			return [];
		}

		return summarySlugs
			.map((slug) => {
				const indicator = findIndicatorBySeries(
					publishedIndicators,
					slug,
					activePeriod,
				);

				if (!indicator) {
					return null;
				}

				// Só há variação se a fonte tiver o período anterior.
				return {
					...indicator,
					variation: getPeriodVariation(publishedIndicators, indicator),
				};
			})
			.filter((indicator) => indicator !== null);
	}, [publishedIndicators, activePeriod]);

	const evolution = useMemo(
		() => getEvolutionSeries(publishedIndicators, "meios-de-hospedagem"),
		[publishedIndicators],
	);

	// Barras horizontais ordenadas da maior para a menor (dataviz.md).
	const sectorDistribution = useMemo(
		() =>
			activePeriod === null
				? []
				: getSectorDistribution(publishedIndicators, activePeriod),
		[publishedIndicators, activePeriod],
	);

	const firstYear = evolution[0]?.year;
	const lastYear = evolution.at(-1)?.year;
	const evolutionPeriod =
		firstYear === undefined
			? ""
			: firstYear === lastYear
				? `${firstYear}`
				: `${firstYear}–${lastYear}`;
	const animation = chartAnimation();

	return (
		<div className="bg-srs-bg">
			<section className="border-b border-srs-border bg-srs-surface">
				<PageContainer size="wide" className="py-14">
					<Eyebrow>Dados</Eyebrow>

					<h1 className="mt-3 text-srs-page text-srs-ink">
						Indicadores turísticos
					</h1>

					<p className="mt-4 max-w-2xl leading-7 text-srs-ink-muted">
						Explore informações sobre a atividade turística de Santa Rita do
						Sapucaí por meio de indicadores e visualizações.
					</p>
				</PageContainer>
			</section>

			<PageContainer size="wide" className="py-10">
				<DemoNotice />

				{status === "loading" && (
					<div className="mt-8">
						<LoadingState message="Carregando indicadores..." />
					</div>
				)}

				{status === "error" && error && (
					<div className="mt-8">
						<ErrorState error={error} onRetry={refetch} />
					</div>
				)}

				{(status === "empty" ||
					(status === "success" && activePeriod === null)) && (
					<div className="mt-8">
						<EmptyState message="Nenhum indicador publicado disponível no momento." />
					</div>
				)}

				{status === "success" && activePeriod !== null && (
					<>
						<section className="mt-8">
							<div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
								<Select
									id="sector"
									label="Setor"
									value={selectedSector}
									onChange={(event) =>
										setSelectedSector(event.target.value as SectorFilter)
									}
								>
									<option value="all">Todos os setores</option>
									<option value="Hospedagem">Hospedagem</option>
									<option value="Alimentação">Alimentação</option>
									<option value="Serviços">Serviços</option>
									<option value="Geral">Geral</option>
								</Select>

								<Select
									id="period"
									label="Período"
									value={activePeriod}
									onChange={(event) =>
										setSelectedPeriod(Number(event.target.value))
									}
								>
									{availablePeriods.map((period) => (
										<option key={period} value={period}>
											{period}
										</option>
									))}
								</Select>
							</div>
						</section>

						<section className="mt-10">
							<div className="grid gap-5 md:grid-cols-3">
								{summary.map((item) => (
									<Card key={item.name} className="p-6">
										<p className="text-srs-sm font-medium text-srs-ink-muted">
											{item.name}
										</p>

										<p className="mt-3 font-srs-heading text-srs-2xl font-bold tabular-nums text-srs-ink">
											{numberFormat.format(item.value)}
										</p>

										<p className="mt-1 text-srs-xs text-srs-ink-muted">
											{item.unit} · {item.period}
										</p>

										{item.variation !== null && (
											<Variation
												percent={item.variation}
												since={item.period - 1}
											/>
										)}
									</Card>
								))}
							</div>
						</section>

						<section className="mt-10 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
							<Card className="p-6">
								<div>
									<h2 className="text-srs-md font-semibold text-srs-ink">
										Evolução dos estabelecimentos
									</h2>

									<p className="text-srs-sm text-srs-ink-muted">
										Meios de hospedagem por ano
										{evolutionPeriod ? ` · ${evolutionPeriod}` : ""}
									</p>
								</div>

								<div className="mt-8 h-80">
									<ResponsiveContainer width="100%" height="100%">
										<LineChart
											data={evolution}
											margin={{
												top: 8,
												right: 12,
												left: 0,
												bottom: 0,
											}}
										>
											<CartesianGrid {...gridProps} />

											<XAxis dataKey="year" {...axisProps} />

											<YAxis allowDecimals={false} {...axisProps} />

											<Tooltip
												{...tooltipProps}
												labelFormatter={(year) => `Ano ${year}`}
												formatter={(value) => [
													`${numberFormat.format(Number(value))} estabelecimentos`,
													"Meios de hospedagem",
												]}
											/>

											<Line
												type="monotone"
												dataKey="value"
												stroke={chartColors.line}
												strokeWidth={3}
												activeDot={{ r: 6 }}
												{...animation}
											/>
										</LineChart>
									</ResponsiveContainer>
								</div>

								<p className="mt-4 text-srs-xs text-srs-ink-muted">
									{chartSource}
								</p>
							</Card>

							<Card className="p-6">
								<div>
									<h2 className="text-srs-md font-semibold text-srs-ink">
										Distribuição por setor
									</h2>

									<p className="text-srs-sm text-srs-ink-muted">
										Estabelecimentos em {activePeriod}
									</p>
								</div>

								<div className="mt-8 h-80">
									<ResponsiveContainer width="100%" height="100%">
										<BarChart
											data={sectorDistribution}
											layout="vertical"
											barCategoryGap={12}
											margin={{
												top: 8,
												right: 40,
												left: 0,
												bottom: 0,
											}}
										>
											<XAxis type="number" domain={[0, "dataMax"]} hide />

											<YAxis
												type="category"
												dataKey="sector"
												width={96}
												interval={0}
												{...axisProps}
											/>

											<Tooltip
												{...tooltipProps}
												labelFormatter={(sector) =>
													`${sector} · ${activePeriod}`
												}
												formatter={(value) => [
													`${numberFormat.format(Number(value))} estabelecimentos`,
													"Total",
												]}
											/>

											<Bar
												dataKey="value"
												fill={chartColors.bar}
												stroke="var(--srs-surface)"
												strokeWidth={2}
												radius={[0, 6, 6, 0]}
												// Sem animação: o Recharts esconde o LabelList até a animação terminar
												// (e a reinicia ao medir o container), e os valores das barras sumiam.
												isAnimationActive={false}
											>
												<LabelList
													dataKey="value"
													position="right"
													formatter={(value) =>
														numberFormat.format(Number(value))
													}
													style={{
														fontFamily: "var(--srs-font-body)",
														fontSize: 12,
														fontWeight: 600,
														fill: "var(--srs-ink)",
													}}
												/>
											</Bar>
										</BarChart>
									</ResponsiveContainer>
								</div>

								<p className="mt-4 text-srs-xs text-srs-ink-muted">
									{chartSource}
								</p>
							</Card>
						</section>

						<section className="mt-14">
							<div>
								<h2 className="text-srs-xl">Indicadores disponíveis</h2>

								<p className="mt-2 text-srs-sm text-srs-ink-muted">
									Consulte os indicadores publicados no Observatório.
								</p>
							</div>

							<Card className="mt-6 overflow-hidden">
								<ScrollableTable label="Indicadores disponíveis (role na horizontal)">
									<table className="w-full min-w-[36rem] text-left text-srs-sm">
										<thead className="border-b border-srs-border bg-srs-surface-muted text-srs-ink-muted">
											<tr>
												<th className="sticky left-0 bg-srs-surface-muted px-6 py-4 font-semibold max-sm:border-r max-sm:border-srs-border">
													Indicador
												</th>

												<th className="px-6 py-4 font-semibold">Setor</th>

												<th className="px-6 py-4 font-semibold">Período</th>

												<th className="px-6 py-4 text-right font-semibold">
													Valor
												</th>
											</tr>
										</thead>

										<tbody className="divide-y divide-srs-border">
											{filteredIndicators.map((indicator) => (
												<tr key={indicator.id}>
													<td className="sticky left-0 bg-srs-surface px-6 py-4 font-medium text-srs-ink max-sm:border-r max-sm:border-srs-border">
														{indicator.name}
													</td>

													<td className="px-6 py-4 text-srs-ink-muted">
														{indicator.sector}
													</td>

													<td className="px-6 py-4 text-srs-ink-muted">
														{indicator.period}
													</td>

													<td className="px-6 py-4 text-right font-semibold tabular-nums text-srs-ink">
														{numberFormat.format(indicator.value)}{" "}
														<span className="font-normal text-srs-ink-muted">
															{indicator.unit}
														</span>
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</ScrollableTable>

								{filteredIndicators.length === 0 && (
									<div className="px-6 py-12 text-center">
										<p className="font-medium text-srs-ink">
											Nenhum indicador encontrado
										</p>

										<p className="mt-1 text-srs-sm text-srs-ink-muted">
											Tente selecionar outro setor ou período.
										</p>
									</div>
								)}
							</Card>
						</section>
					</>
				)}
			</PageContainer>
		</div>
	);
}
