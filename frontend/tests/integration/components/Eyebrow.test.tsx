import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Eyebrow } from "../../../src/components/ui/Eyebrow";

describe("Eyebrow", () => {
	it("usa a cor de destaque em texto por padrão", () => {
		render(<Eyebrow>Panorama</Eyebrow>);

		const eyebrow = screen.getByText("Panorama");

		expect(eyebrow).toHaveClass("text-srs-accent-text", "uppercase");
		expect(eyebrow).toHaveClass("tracking-srs-eyebrow", "text-srs-xs");
	});

	it("tem variante branca para o gradiente e aceita className", () => {
		render(
			<Eyebrow variant="onGradient" className="mb-5">
				Capa
			</Eyebrow>,
		);

		expect(screen.getByText("Capa")).toHaveClass("text-white", "mb-5");
	});
});
