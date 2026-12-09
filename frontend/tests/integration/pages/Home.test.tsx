import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { App } from "../../../src/App";
import { indicatorsApiFixture } from "../../e2e/fixtures/indicators";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function stubIndicatorsFetch(body: unknown = indicatorsApiFixture) {
	const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(body)));
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
}

describe("Home page", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("renders the main institutional content", async () => {
		stubIndicatorsFetch();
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
		stubIndicatorsFetch();
		render(<App />);

		expect(
			await screen.findByRole("heading", {
				name: /turismo em números/i,
			}),
		).toBeInTheDocument();

		expect(await screen.findByText("Meios de hospedagem")).toBeInTheDocument();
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
		stubIndicatorsFetch();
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

	it("mostra o estado de carregando enquanto busca os indicadores", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(() => new Promise<Response>(() => {})),
		);

		render(<App />);

		const message = await screen.findByText("Carregando indicadores...");
		expect(message.closest('[role="status"]')).toBeInTheDocument();
	});

	it("mostra o estado de erro e refaz a busca ao clicar em Tentar novamente", async () => {
		const fetchMock = vi
			.fn()
			.mockRejectedValueOnce(new TypeError("Failed to fetch"))
			.mockResolvedValueOnce(jsonResponse(indicatorsApiFixture));
		vi.stubGlobal("fetch", fetchMock);

		render(<App />);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			/não foi possível conectar ao servidor/i,
		);

		fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

		expect(await screen.findByText("1.284")).toBeInTheDocument();
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it("mostra o estado vazio quando a API não retorna indicadores", async () => {
		stubIndicatorsFetch([]);

		render(<App />);

		expect(
			await screen.findByText(
				"Nenhum indicador publicado disponível no momento.",
			),
		).toHaveAttribute("role", "status");
	});
});
