import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { IndicatorApiResponse } from "../../../src/api/useIndicators";
import { Indicators } from "../../../src/pages/Indicators/Indicators";
import { indicatorsApiFixture } from "../../e2e/fixtures/indicators";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function stubIndicatorsFetch(
	body: IndicatorApiResponse[] = indicatorsApiFixture,
) {
	const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(body)));
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
}

describe("Indicators page", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("renders the indicators dashboard", async () => {
		stubIndicatorsFetch();
		render(<Indicators />);

		expect(
			screen.getByRole("heading", {
				level: 1,
				name: /indicadores turísticos/i,
			}),
		).toBeInTheDocument();

		expect(
			screen.getByText(
				/os dados apresentados nesta versão são demonstrativos/i,
			),
		).toBeInTheDocument();

		expect(
			await screen.findByRole("heading", {
				name: /evolução dos estabelecimentos/i,
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("heading", {
				name: /distribuição por setor/i,
			}),
		).toBeInTheDocument();
	});

	it("shows only published indicators for the default period", async () => {
		stubIndicatorsFetch();
		render(<Indicators />);

		const table = await screen.findByRole("table");

		expect(within(table).getByText("Meios de hospedagem")).toBeInTheDocument();

		expect(within(table).getByText("Leitos disponíveis")).toBeInTheDocument();

		expect(
			within(table).getByText("Estabelecimentos de alimentação"),
		).toBeInTheDocument();

		expect(
			within(table).getByText("Empresas de serviços turísticos"),
		).toBeInTheDocument();

		expect(within(table).getByText("Empregos no turismo")).toBeInTheDocument();

		expect(
			within(table).queryByText("Fluxo estimado de visitantes"),
		).not.toBeInTheDocument();
	});

	it("filters indicators by sector", async () => {
		stubIndicatorsFetch();
		render(<Indicators />);

		const sectorSelect = await screen.findByRole("combobox", {
			name: /setor/i,
		});

		fireEvent.change(sectorSelect, {
			target: {
				value: "Alimentação",
			},
		});

		const table = screen.getByRole("table");

		expect(
			within(table).getByText("Estabelecimentos de alimentação"),
		).toBeInTheDocument();

		expect(
			within(table).queryByText("Meios de hospedagem"),
		).not.toBeInTheDocument();

		expect(
			within(table).queryByText("Empresas de serviços turísticos"),
		).not.toBeInTheDocument();

		expect(
			within(table).queryByText("Empregos no turismo"),
		).not.toBeInTheDocument();
	});

	it("updates the dashboard when the period changes", async () => {
		stubIndicatorsFetch();
		render(<Indicators />);

		const periodSelect = await screen.findByRole("combobox", {
			name: /período/i,
		});

		fireEvent.change(periodSelect, {
			target: {
				value: "2025",
			},
		});

		expect(periodSelect).toHaveValue("2025");

		expect(screen.getByText(/estabelecimentos em 2025/i)).toBeInTheDocument();

		const table = screen.getByRole("table");

		expect(within(table).getAllByText("2025")).toHaveLength(5);

		expect(within(table).queryByText("2026")).not.toBeInTheDocument();
	});

	it("usa o período mais recente retornado pela API e monta as opções em ordem decrescente", async () => {
		const customPeriods: IndicatorApiResponse[] = [
			{
				...indicatorsApiFixture[0],
				id: 101,
				period: 2027,
				value: 35,
			},
			{
				...indicatorsApiFixture[0],
				id: 102,
				period: 2028,
				value: 40,
			},
		];
		stubIndicatorsFetch(customPeriods);
		render(<Indicators />);

		const periodSelect = await screen.findByRole("combobox", {
			name: /período/i,
		});
		const options = within(periodSelect)
			.getAllByRole("option")
			.map((option) => option.textContent);

		expect(periodSelect).toHaveValue("2028");
		expect(options).toEqual(["2028", "2027"]);
	});

	it("mostra a variação dos KPIs com sinal, seta e período de comparação", async () => {
		stubIndicatorsFetch();
		render(<Indicators />);

		// Meios de hospedagem: 30 (2025) -> 32 (2026) = +6,7%.
		expect(await screen.findByText("+6,7%")).toBeInTheDocument();
		expect(screen.getAllByText("vs. 2025")).toHaveLength(3);
		expect(screen.getAllByText(/estabelecimentos · 2026/)).not.toHaveLength(0);
	});

	it("omite a variação quando a fonte não tem o período anterior", async () => {
		stubIndicatorsFetch();
		render(<Indicators />);

		fireEvent.change(
			await screen.findByRole("combobox", { name: /período/i }),
			{
				target: { value: "2024" },
			},
		);

		expect(screen.queryByText(/vs\. /)).not.toBeInTheDocument();
	});

	it("declara a fonte dos gráficos e expõe a tabela como região rolável", async () => {
		stubIndicatorsFetch();
		render(<Indicators />);

		expect(
			await screen.findAllByText("Fonte: dados demonstrativos"),
		).toHaveLength(2);
		expect(
			screen.getByRole("region", { name: /indicadores disponíveis/i }),
		).toHaveAttribute("tabindex", "0");
	});

	it("mostra o estado de carregando enquanto busca os indicadores", () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(() => new Promise<Response>(() => {})),
		);

		render(<Indicators />);

		expect(screen.getByRole("status")).toHaveTextContent(
			"Carregando indicadores...",
		);
	});

	it("mostra o estado de erro e refaz a busca ao clicar em Tentar novamente", async () => {
		const fetchMock = vi
			.fn()
			.mockRejectedValueOnce(new TypeError("Failed to fetch"))
			.mockResolvedValueOnce(jsonResponse(indicatorsApiFixture));
		vi.stubGlobal("fetch", fetchMock);

		render(<Indicators />);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			/não foi possível conectar ao servidor/i,
		);

		fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

		expect(await screen.findByRole("table")).toBeInTheDocument();
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it("mostra o estado vazio quando a API não retorna indicadores", async () => {
		stubIndicatorsFetch([]);

		render(<Indicators />);

		expect(
			await screen.findByText(
				"Nenhum indicador publicado disponível no momento.",
			),
		).toHaveAttribute("role", "status");
	});
});
