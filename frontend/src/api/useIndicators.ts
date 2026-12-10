import type { IndicatorSector, IndicatorStatus } from "../types/indicator";
import { request } from "./client";
import { type UseApiQueryResult, useApiQuery } from "./useApiQuery";

export interface IndicatorApiResponse {
	id: number;
	name: string;
	slug: string;
	sector: IndicatorSector;
	period: number;
	value: number;
	unit: string;
	status: IndicatorStatus;
	created_at: string;
	updated_at: string;
}

export interface ApiIndicator {
	id: number;
	name: string;
	slug: string;
	sector: IndicatorSector;
	period: number;
	value: number;
	unit: string;
	status: IndicatorStatus;
}

export interface IndicatorsQuery {
	period?: number;
	period_from?: number;
	period_to?: number;
	sector?: IndicatorSector;
	slug?: string;
}

export interface EvolutionPoint {
	year: number;
	value: number;
}

export interface SectorDistributionPoint {
	sector: string;
	value: number;
}

const SECTOR_ESTABLISHMENT_SERIES = [
	{
		sector: "Hospedagem",
		slug: "meios-de-hospedagem",
		name: "Meios de hospedagem",
	},
	{
		sector: "Alimentação",
		slug: "estabelecimentos-de-alimentacao",
		name: "Estabelecimentos de alimentação",
	},
	{
		sector: "Serviços",
		slug: "empresas-de-servicos-turisticos",
		name: "Empresas de serviços turísticos",
	},
] as const;

export function mapApiIndicator(raw: IndicatorApiResponse): ApiIndicator {
	return {
		id: raw.id,
		name: raw.name,
		slug: raw.slug,
		sector: raw.sector,
		period: raw.period,
		value: raw.value,
		unit: raw.unit,
		status: raw.status,
	};
}

export function useIndicators(
	query?: IndicatorsQuery,
): UseApiQueryResult<ApiIndicator[]> {
	const { period, period_from, period_to, sector, slug } = query ?? {};

	return useApiQuery(
		async (signal) => {
			const response = await request<IndicatorApiResponse[]>("/indicators", {
				query: { period, period_from, period_to, sector, slug },
				signal,
			});

			return response.map(mapApiIndicator);
		},
		[period, period_from, period_to, sector, slug],
	);
}

export function getAvailablePeriods(indicators: ApiIndicator[]): number[] {
	const periods = new Set<number>();

	for (const indicator of indicators) {
		if (indicator.status === "published") {
			periods.add(indicator.period);
		}
	}

	return [...periods].sort((a, b) => b - a);
}

export function getLatestPeriod(indicators: ApiIndicator[]): number | null {
	return getAvailablePeriods(indicators)[0] ?? null;
}

export function findIndicatorBySeries(
	indicators: ApiIndicator[],
	slugOrName: string,
	period: number,
): ApiIndicator | undefined {
	return indicators.find(
		(indicator) =>
			indicator.status === "published" &&
			indicator.period === period &&
			(indicator.slug === slugOrName || indicator.name === slugOrName),
	);
}

export function getEvolutionSeries(
	indicators: ApiIndicator[],
	slugOrName: string,
): EvolutionPoint[] {
	return indicators
		.filter(
			(indicator) =>
				indicator.status === "published" &&
				(indicator.slug === slugOrName || indicator.name === slugOrName),
		)
		.sort((a, b) => a.period - b.period)
		.map((indicator) => ({
			year: indicator.period,
			value: indicator.value,
		}));
}

export function getSectorDistribution(
	indicators: ApiIndicator[],
	period: number,
): SectorDistributionPoint[] {
	return SECTOR_ESTABLISHMENT_SERIES.map(({ sector, slug, name }) => {
		const indicator = indicators.find(
			(item) =>
				item.status === "published" &&
				item.period === period &&
				(item.slug === slug || item.name === name),
		);

		return {
			sector,
			value: indicator?.value ?? 0,
		};
	}).sort((a, b) => b.value - a.value);
}

export function getPeriodVariation(
	indicators: ApiIndicator[],
	current: ApiIndicator,
): number | null {
	const previous = indicators.find(
		(indicator) =>
			indicator.status === "published" &&
			indicator.period === current.period - 1 &&
			(indicator.slug === current.slug || indicator.name === current.name),
	);

	if (!previous || previous.value === 0) {
		return null;
	}

	return ((current.value - previous.value) / previous.value) * 100;
}
