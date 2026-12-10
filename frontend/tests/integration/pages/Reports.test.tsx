import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { buttonClasses } from "../../../src/components/ui/Button";
import { reports } from "../../../src/mocks";
import { Reports } from "../../../src/pages/Reports/Reports";
import type { Report } from "../../../src/types/report";

// Troca o array de relatórios por uma cópia: um teste pode acrescentar um
// relatório (por exemplo, com PDF) sem alterar src/mocks/reports.ts.
vi.mock("../../../src/mocks", async (importOriginal) => {
	const actual = await importOriginal<typeof import("../../../src/mocks")>();

	return { ...actual, reports: [...actual.reports] };
});

describe("Reports page", () => {
	it("renders the reports page", () => {
		render(<Reports />);

		expect(
			screen.getByRole("heading", {
				level: 1,
				name: /relatórios e pesquisas/i,
			}),
		).toBeInTheDocument();

		expect(
			screen.getByText(
				/os relatórios apresentados nesta versão são demonstrativos/i,
			),
		).toBeInTheDocument();

		expect(
			screen.getByRole("heading", {
				name: /publicações disponíveis/i,
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("searchbox", {
				name: /buscar relatório/i,
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("combobox", {
				name: /ano/i,
			}),
		).toBeInTheDocument();
	});

	it("shows only published reports", () => {
		render(<Reports />);

		expect(
			screen.getByRole("heading", {
				name: "Relatório Anual do Turismo 2026",
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("heading", {
				name: "Pesquisa de Perfil do Turista 2026",
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("heading", {
				name: "Boletim do Turismo — 1º semestre de 2026",
			}),
		).toBeInTheDocument();

		expect(
			screen.queryByRole("heading", {
				name: "Boletim do Turismo — 2º semestre de 2026",
			}),
		).not.toBeInTheDocument();

		expect(screen.getByText(/6 publicações encontradas/i)).toBeInTheDocument();
	});

	it("filters reports by search term", () => {
		render(<Reports />);

		const searchInput = screen.getByRole("searchbox", {
			name: /buscar relatório/i,
		});

		fireEvent.change(searchInput, {
			target: {
				value: "Perfil",
			},
		});

		expect(
			screen.getByRole("heading", {
				name: "Pesquisa de Perfil do Turista 2026",
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("heading", {
				name: "Pesquisa de Perfil do Turista 2025",
			}),
		).toBeInTheDocument();

		expect(
			screen.queryByRole("heading", {
				name: "Relatório Anual do Turismo 2026",
			}),
		).not.toBeInTheDocument();

		expect(screen.getByText(/2 publicações encontradas/i)).toBeInTheDocument();
	});

	it("filters reports by year", () => {
		render(<Reports />);

		const yearSelect = screen.getByRole("combobox", {
			name: /ano/i,
		});

		fireEvent.change(yearSelect, {
			target: {
				value: "2025",
			},
		});

		expect(yearSelect).toHaveValue("2025");

		expect(
			screen.getByRole("heading", {
				name: "Relatório Anual do Turismo 2025",
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("heading", {
				name: "Pesquisa de Perfil do Turista 2025",
			}),
		).toBeInTheDocument();

		expect(
			screen.queryByRole("heading", {
				name: "Relatório Anual do Turismo 2026",
			}),
		).not.toBeInTheDocument();

		expect(screen.getByText(/2 publicações encontradas/i)).toBeInTheDocument();
	});

	it("combines search and year filters", () => {
		render(<Reports />);

		const searchInput = screen.getByRole("searchbox", {
			name: /buscar relatório/i,
		});

		const yearSelect = screen.getByRole("combobox", {
			name: /ano/i,
		});

		fireEvent.change(searchInput, {
			target: {
				value: "Perfil",
			},
		});

		fireEvent.change(yearSelect, {
			target: {
				value: "2025",
			},
		});

		expect(
			screen.getByRole("heading", {
				name: "Pesquisa de Perfil do Turista 2025",
			}),
		).toBeInTheDocument();

		expect(
			screen.queryByRole("heading", {
				name: "Pesquisa de Perfil do Turista 2026",
			}),
		).not.toBeInTheDocument();

		expect(screen.getByText(/1 publicação encontrada/i)).toBeInTheDocument();
	});

	it("shows an empty state when no report matches the filters", () => {
		render(<Reports />);

		const searchInput = screen.getByRole("searchbox", {
			name: /buscar relatório/i,
		});

		fireEvent.change(searchInput, {
			target: {
				value: "relatório que não existe",
			},
		});

		expect(
			screen.getByRole("heading", {
				name: /nenhuma publicação encontrada/i,
			}),
		).toBeInTheDocument();

		expect(screen.getByText(/0 publicações encontradas/i)).toBeInTheDocument();

		expect(
			screen.getByText(
				/tente alterar o termo de busca ou selecionar outro ano/i,
			),
		).toBeInTheDocument();
	});

	it("shows the available years in descending order", () => {
		render(<Reports />);

		const yearSelect = screen.getByRole("combobox", {
			name: /ano/i,
		});

		const options = within(yearSelect).getAllByRole("option");

		expect(options).toHaveLength(4);

		expect(options[0]).toHaveTextContent("Todos os anos");
		expect(options[1]).toHaveTextContent("2026");
		expect(options[2]).toHaveTextContent("2025");
		expect(options[3]).toHaveTextContent("2024");
	});

	it("lists reports as an editorial list without cards, badges or icons", () => {
		render(<Reports />);

		const items = within(screen.getByRole("list")).getAllByRole("listitem");

		expect(items).toHaveLength(6);

		for (const item of items) {
			expect(
				within(item).getByRole("heading", { level: 3 }),
			).toBeInTheDocument();
			expect(item.querySelector("svg")).toBeNull();
		}

		const [first] = items;

		expect(
			within(first).getByText(
				"Relatório anual · 2026 · Publicado em 15 de agosto de 2026",
			),
		).toBeInTheDocument();

		// A categoria aparece só nos metadados, não como selo próprio.
		expect(
			within(first).queryByText("Relatório anual"),
		).not.toBeInTheDocument();

		expect(
			within(first).getByText("Documento demonstrativo"),
		).toBeInTheDocument();

		expect(
			screen.queryByRole("link", { name: /baixar pdf/i }),
		).not.toBeInTheDocument();
	});

	it("links the PDF with the secondary button style when the report has a file", () => {
		const reportWithFile: Report = {
			id: "relatorio-com-arquivo",
			title: "Relatório com Arquivo 2026",
			description: "Relatório de teste com documento em PDF.",
			category: "Relatório anual",
			year: 2026,
			publishedAt: "2026-09-01",
			status: "published",
			file: "relatorio-com-arquivo.pdf",
		};

		reports.push(reportWithFile);

		try {
			render(<Reports />);

			const item = screen
				.getByRole("heading", { level: 3, name: reportWithFile.title })
				.closest("li") as HTMLElement;

			const link = within(item).getByRole("link", { name: "Baixar PDF" });

			expect(link).toHaveAttribute(
				"href",
				"/reports/relatorio-com-arquivo.pdf",
			);
			expect(link).toHaveAttribute("download");
			expect(link).toHaveClass(...buttonClasses("secondary").split(" "));
			expect(link).not.toHaveClass("bg-brand-gradient-scrim");

			expect(
				within(item).queryByText("Documento demonstrativo"),
			).not.toBeInTheDocument();
		} finally {
			reports.pop();
		}
	});
});
