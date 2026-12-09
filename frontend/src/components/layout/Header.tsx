import { Menu, X } from "lucide-react";
import { useState } from "react";
import { NavLink } from "react-router-dom";

import { logos } from "../../constants/assets";
import { PageContainer } from "./PageContainer";

const navigation = [
	{
		label: "Início",
		to: "/",
	},
	{
		label: "Indicadores",
		to: "/indicadores",
	},
	{
		label: "Relatórios",
		to: "/relatorios",
	},
	{
		label: "Sobre",
		to: "/sobre",
	},
];

export function Header() {
	const [isMenuOpen, setIsMenuOpen] = useState(false);

	return (
		<header className="border-b border-srs-border bg-srs-surface">
			<PageContainer size="wide">
				<div className="flex h-24 items-center justify-between">
					<NavLink
						to="/"
						aria-label="Página inicial do Observatório do Turismo"
						className="flex items-center gap-3"
						onClick={() => setIsMenuOpen(false)}
					>
						<img
							src={logos.observatorio.black}
							alt="Observatório do Turismo de Santa Rita do Sapucaí"
							className="h-12 w-auto object-contain"
						/>
					</NavLink>

					<nav
						aria-label="Navegação principal"
						className="hidden items-center gap-8 md:flex"
					>
						{navigation.map((item) => (
							<NavLink
								key={item.to}
								to={item.to}
								className={({ isActive }) =>
									[
										"text-sm font-medium transition-colors",
										isActive
											? "text-srs-primary"
											: "text-srs-ink-muted hover:text-srs-ink",
									].join(" ")
								}
							>
								{item.label}
							</NavLink>
						))}
					</nav>

					<button
						type="button"
						aria-label={isMenuOpen ? "Fechar menu" : "Abrir menu"}
						aria-expanded={isMenuOpen}
						className="rounded-srs-sm p-2 text-srs-ink-muted md:hidden"
						onClick={() => setIsMenuOpen((current) => !current)}
					>
						{isMenuOpen ? <X size={24} /> : <Menu size={24} />}
					</button>
				</div>

				{isMenuOpen && (
					<nav
						aria-label="Navegação mobile"
						className="border-t border-srs-border py-4 md:hidden"
					>
						<div className="flex flex-col gap-1">
							{navigation.map((item) => (
								<NavLink
									key={item.to}
									to={item.to}
									onClick={() => setIsMenuOpen(false)}
									className={({ isActive }) =>
										[
											"rounded-srs-sm px-3 py-3 text-sm font-medium transition-colors",
											isActive
												? "bg-srs-surface-muted text-srs-primary"
												: "text-srs-ink-muted hover:bg-srs-surface-muted hover:text-srs-ink",
										].join(" ")
									}
								>
									{item.label}
								</NavLink>
							))}
						</div>
					</nav>
				)}
			</PageContainer>
		</header>
	);
}
