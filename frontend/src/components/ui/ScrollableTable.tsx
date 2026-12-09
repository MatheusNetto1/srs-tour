import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";

interface ScrollableTableProps {
	/** Nome da região rolável, lido por leitores de tela. */
	label: string;
	children: ReactNode;
}

// Tabela com rolagem horizontal e indicação visível de que há mais conteúdo:
// dica de texto (só em telas pequenas) e fade na borda direita enquanto houver
// colunas fora da tela. A região é focável para a rolagem funcionar por teclado.
export function ScrollableTable({ label, children }: ScrollableTableProps) {
	const scrollerRef = useRef<HTMLDivElement>(null);
	const [hasMoreToRight, setHasMoreToRight] = useState(false);

	const update = useCallback(() => {
		const el = scrollerRef.current;

		if (!el) {
			return;
		}

		setHasMoreToRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
	}, []);

	useEffect(() => {
		update();
		window.addEventListener("resize", update);

		return () => window.removeEventListener("resize", update);
	}, [update]);

	return (
		<div>
			{hasMoreToRight && (
				<p className="px-4 pt-3 text-srs-xs text-srs-ink-muted sm:hidden">
					Deslize para ver mais colunas
				</p>
			)}

			<div className="relative">
				<section
					ref={scrollerRef}
					aria-label={label}
					// biome-ignore lint/a11y/noNoninteractiveTabindex: região rolável precisa de foco para rolar por teclado
					tabIndex={0}
					onScroll={update}
					className="overflow-x-auto"
				>
					{children}
				</section>

				{hasMoreToRight && (
					<div
						aria-hidden="true"
						className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-srs-surface to-transparent"
					/>
				)}
			</div>
		</div>
	);
}
