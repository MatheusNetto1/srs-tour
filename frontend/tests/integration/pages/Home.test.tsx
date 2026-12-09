import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { App } from "../../../src/App";

describe("Home page", () => {
	it("renders the main institutional content", async () => {
		render(<App />);

		expect(
			await screen.findByRole("heading", {
				level: 1,
				name: /dados para compreender e fortalecer o turismo/i,
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("link", {
				name: /explorar indicadores/i,
			}),
		).toBeInTheDocument();

		expect(
			screen.getByRole("link", {
				name: /ver relatórios/i,
			}),
		).toBeInTheDocument();
	});

	it("renders the tourism indicators section", async () => {
		render(<App />);

		expect(
			await screen.findByRole("heading", {
				name: /turismo em números/i,
			}),
		).toBeInTheDocument();

		expect(screen.getByText("Meios de hospedagem")).toBeInTheDocument();
		expect(screen.getByText("Leitos disponíveis")).toBeInTheDocument();
		expect(
			screen.getByText("Empresas de serviços turísticos"),
		).toBeInTheDocument();
		expect(screen.getByText("Empregos no turismo")).toBeInTheDocument();

		// Valores da mesma fonte de /indicadores (período mais recente), com unidade e período.
		expect(screen.getByText("1.284")).toBeInTheDocument();
		expect(screen.getByText("empregos · 2026")).toBeInTheDocument();
		expect(screen.getByText(/dados demonstrativos/i)).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: /ver todos os indicadores/i }),
		).toHaveAttribute("href", "/indicadores");
	});

	it("renders the observatory resources", async () => {
		render(<App />);

		expect(
			await screen.findByRole("heading", {
				name: /explore o observatório/i,
			}),
		).toBeInTheDocument();

		expect(screen.getByText("Indicadores turísticos")).toBeInTheDocument();
		expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
		expect(screen.getByText("Relatórios públicos")).toBeInTheDocument();
	});
});
