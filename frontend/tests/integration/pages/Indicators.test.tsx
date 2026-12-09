import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Indicators } from "../../../src/pages/Indicators/Indicators";

describe("Indicators page", () => {
	it("renders the indicators dashboard", () => {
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
			screen.getByRole("heading", {
				name: /evolução dos estabelecimentos/i,
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("heading", {
				name: /distribuição por setor/i,
			}),
		).toBeInTheDocument();
	});

	it("shows only published indicators for the default period", () => {
		render(<Indicators />);

		const table = screen.getByRole("table");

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

	it("filters indicators by sector", () => {
		render(<Indicators />);

		const sectorSelect = screen.getByRole("combobox", {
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

	it("updates the dashboard when the period changes", () => {
		render(<Indicators />);

		const periodSelect = screen.getByRole("combobox", {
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
	it("mostra a variação dos KPIs com sinal, seta e período de comparação", () => {
		render(<Indicators />);

		// Meios de hospedagem: 30 (2025) -> 32 (2026) = +6,7%.
		expect(screen.getByText("+6,7%")).toBeInTheDocument();
		expect(screen.getAllByText("vs. 2025")).toHaveLength(3);
		expect(screen.getAllByText(/estabelecimentos · 2026/)).not.toHaveLength(0);
	});

	it("omite a variação quando a fonte não tem o período anterior", () => {
		render(<Indicators />);

		fireEvent.change(screen.getByRole("combobox", { name: /período/i }), {
			target: { value: "2024" },
		});

		expect(screen.queryByText(/vs\. /)).not.toBeInTheDocument();
	});

	it("declara a fonte dos gráficos e expõe a tabela como região rolável", () => {
		render(<Indicators />);

		expect(screen.getAllByText("Fonte: dados demonstrativos")).toHaveLength(2);
		expect(
			screen.getByRole("region", { name: /indicadores disponíveis/i }),
		).toHaveAttribute("tabindex", "0");
	});
});
