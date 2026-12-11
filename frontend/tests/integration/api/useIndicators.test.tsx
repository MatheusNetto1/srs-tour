import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../src/api/errors";
import {
	type ApiIndicator,
	findIndicatorBySeries,
	getAvailablePeriods,
	getEvolutionSeries,
	getLatestPeriod,
	getPeriodVariation,
	getSectorDistribution,
	type IndicatorApiResponse,
	mapApiIndicator,
	useIndicators,
} from "../../../src/api/useIndicators";

const apiFixture: IndicatorApiResponse[] = [
	{
		id: 1,
		name: "Meios de hospedagem",
		slug: "meios-de-hospedagem",
		sector: "Hospedagem",
		period: 2024,
		value: 27,
		unit: "estabelecimentos",
		status: "published",
		created_at: "2026-01-01T00:00:00Z",
		updated_at: "2026-01-01T00:00:00Z",
	},
	{
		id: 2,
		name: "Meios de hospedagem",
		slug: "meios-de-hospedagem",
		sector: "Hospedagem",
		period: 2025,
		value: 30,
		unit: "estabelecimentos",
		status: "published",
		created_at: "2026-01-01T00:00:00Z",
		updated_at: "2026-01-01T00:00:00Z",
	},
	{
		id: 3,
		name: "Meios de hospedagem",
		slug: "meios-de-hospedagem",
		sector: "Hospedagem",
		period: 2026,
		value: 32,
		unit: "estabelecimentos",
		status: "published",
		created_at: "2026-01-01T00:00:00Z",
		updated_at: "2026-01-01T00:00:00Z",
	},
	{
		id: 9,
		name: "Estabelecimentos de alimentação",
		slug: "estabelecimentos-de-alimentacao",
		sector: "Alimentação",
		period: 2026,
		value: 58,
		unit: "estabelecimentos",
		status: "published",
		created_at: "2026-01-01T00:00:00Z",
		updated_at: "2026-01-01T00:00:00Z",
	},
	{
		id: 12,
		name: "Empresas de serviços turísticos",
		slug: "empresas-de-servicos-turisticos",
		sector: "Serviços",
		period: 2026,
		value: 49,
		unit: "empresas",
		status: "published",
		created_at: "2026-01-01T00:00:00Z",
		updated_at: "2026-01-01T00:00:00Z",
	},
];

const mappedFixture: ApiIndicator[] = apiFixture.map(mapApiIndicator);

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

describe("useIndicators", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("busca /indicators, converte o payload e vai de loading para success", async () => {
		const fetchMock = vi.fn<typeof fetch>(() =>
			Promise.resolve(jsonResponse(apiFixture)),
		);
		vi.stubGlobal("fetch", fetchMock);

		const { result } = renderHook(() => useIndicators());

		expect(result.current.status).toBe("loading");

		await waitFor(() => expect(result.current.status).toBe("success"));

		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/v1/indicators");
		expect(result.current.data).toEqual(mappedFixture);
		expect(result.current.error).toBeNull();
	});

	it("repassa os parâmetros de filtro na query", async () => {
		const fetchMock = vi.fn<typeof fetch>(() =>
			Promise.resolve(jsonResponse(apiFixture)),
		);
		vi.stubGlobal("fetch", fetchMock);

		const { result } = renderHook(() =>
			useIndicators({ period: 2026, sector: "Hospedagem" }),
		);

		await waitFor(() => expect(result.current.status).toBe("success"));

		expect(fetchMock.mock.calls[0]?.[0]).toBe(
			"/api/v1/indicators?period=2026&sector=Hospedagem",
		);
	});

	it("marca empty quando a API devolve lista vazia", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(() => Promise.resolve(jsonResponse([]))),
		);

		const { result } = renderHook(() => useIndicators());

		await waitFor(() => expect(result.current.status).toBe("empty"));
		expect(result.current.data).toEqual([]);
	});

	it("expõe ApiError em caso de erro e se recupera com refetch", async () => {
		const fetchMock = vi
			.fn()
			.mockRejectedValueOnce(new TypeError("Failed to fetch"))
			.mockResolvedValueOnce(jsonResponse(apiFixture));
		vi.stubGlobal("fetch", fetchMock);

		const { result } = renderHook(() => useIndicators());

		await waitFor(() => expect(result.current.status).toBe("error"));
		expect(result.current.error).toBeInstanceOf(ApiError);
		expect(result.current.error?.code).toBe("network_error");

		act(() => {
			result.current.refetch();
		});

		await waitFor(() => expect(result.current.status).toBe("success"));
		expect(result.current.data).toEqual(mappedFixture);
	});
});

describe("derivações de indicadores", () => {
	it("retorna os períodos disponíveis em ordem decrescente e ignora rascunhos", () => {
		const withDraft: ApiIndicator[] = [
			...mappedFixture,
			{
				id: 99,
				name: "Rascunho futuro",
				slug: "rascunho-futuro",
				sector: "Geral",
				period: 2027,
				value: 10,
				unit: "itens",
				status: "draft",
			},
		];

		expect(getAvailablePeriods(withDraft)).toEqual([2026, 2025, 2024]);
		expect(getLatestPeriod(withDraft)).toBe(2026);
		expect(getLatestPeriod([])).toBeNull();
	});

	it("encontra indicador por slug ou nome no período pedido", () => {
		expect(
			findIndicatorBySeries(mappedFixture, "meios-de-hospedagem", 2026)?.value,
		).toBe(32);
		expect(
			findIndicatorBySeries(mappedFixture, "Meios de hospedagem", 2025)?.value,
		).toBe(30);
		expect(
			findIndicatorBySeries(mappedFixture, "meios-de-hospedagem", 2023),
		).toBeUndefined();
	});

	it("monta a série de evolução ordenada por ano crescente por slug ou nome", () => {
		const reversed = [...mappedFixture].reverse();

		expect(getEvolutionSeries(reversed, "meios-de-hospedagem")).toEqual([
			{ year: 2024, value: 27 },
			{ year: 2025, value: 30 },
			{ year: 2026, value: 32 },
		]);
		expect(getEvolutionSeries(reversed, "Meios de hospedagem")).toEqual([
			{ year: 2024, value: 27 },
			{ year: 2025, value: 30 },
			{ year: 2026, value: 32 },
		]);
	});

	it("monta a distribuição por setor ordenada do maior para o menor", () => {
		expect(getSectorDistribution(mappedFixture, 2026)).toEqual([
			{ sector: "Alimentação", value: 58 },
			{ sector: "Serviços", value: 49 },
			{ sector: "Hospedagem", value: 32 },
		]);
	});

	it("preenche com zero o setor sem dado no período", () => {
		expect(getSectorDistribution(mappedFixture, 2025)).toEqual([
			{ sector: "Hospedagem", value: 30 },
			{ sector: "Alimentação", value: 0 },
			{ sector: "Serviços", value: 0 },
		]);
	});

	it("calcula a variação percentual contra o período anterior e omite sem base", () => {
		const current2026 = mappedFixture[2];
		const current2024 = mappedFixture[0];

		expect(getPeriodVariation(mappedFixture, current2026)).toBeCloseTo(
			((32 - 30) / 30) * 100,
			5,
		);
		expect(getPeriodVariation(mappedFixture, current2024)).toBeNull();
	});

	it("omite a variação quando o período anterior tem valor zero", () => {
		const zeroBase: ApiIndicator[] = [
			{
				id: 1,
				name: "Série teste",
				slug: "serie-teste",
				sector: "Geral",
				period: 2025,
				value: 0,
				unit: "unidades",
				status: "published",
			},
			{
				id: 2,
				name: "Série teste",
				slug: "serie-teste",
				sector: "Geral",
				period: 2026,
				value: 15,
				unit: "unidades",
				status: "published",
			},
		];

		expect(getPeriodVariation(zeroBase, zeroBase[1])).toBeNull();
	});
});
