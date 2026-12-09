import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Button, buttonClasses } from "../../../src/components/ui/Button";

describe("Button", () => {
	it('usa type="button" por padrão', () => {
		render(<Button>Salvar</Button>);

		expect(screen.getByRole("button", { name: "Salvar" })).toHaveAttribute(
			"type",
			"button",
		);
	});

	it("aplica as classes das variantes primary e danger", () => {
		const { rerender } = render(<Button variant="primary">Confirmar</Button>);

		expect(screen.getByRole("button", { name: "Confirmar" })).toHaveClass(
			"bg-brand-gradient-scrim",
			"text-white",
			"font-semibold",
		);

		rerender(<Button variant="danger">Excluir</Button>);

		expect(screen.getByRole("button", { name: "Excluir" })).toHaveClass(
			"bg-red-600",
		);
	});

	it("usa contorno e texto srs-primary na variante secondary", () => {
		render(<Button variant="secondary">Cancelar</Button>);

		expect(screen.getByRole("button", { name: "Cancelar" })).toHaveClass(
			"border-srs-primary",
			"text-srs-primary",
		);
	});

	it("buttonClasses aplica as mesmas classes a um link", () => {
		render(
			<a href="/x" className={buttonClasses("secondary")}>
				Abrir relatório
			</a>,
		);

		expect(screen.getByRole("link", { name: "Abrir relatório" })).toHaveClass(
			"border-srs-primary",
		);
	});

	it("não executa o clique quando está desabilitado", () => {
		const handleClick = vi.fn();

		render(
			<Button disabled onClick={handleClick}>
				Salvar
			</Button>,
		);

		const button = screen.getByRole("button", { name: "Salvar" });

		expect(button).toBeDisabled();

		fireEvent.click(button);

		expect(handleClick).not.toHaveBeenCalled();
	});
});
