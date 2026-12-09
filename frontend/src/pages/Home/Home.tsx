import { ArrowRight, FileText } from "lucide-react";
import { Link } from "react-router-dom";

import { PageContainer } from "../../components/layout/PageContainer";
import { Eyebrow } from "../../components/ui/Eyebrow";
import { indicators } from "../../mocks";

// Mesma fonte de /indicadores: os valores publicados do período mais recente.
const highlightNames = [
	"Meios de hospedagem",
	"Leitos disponíveis",
	"Empresas de serviços turísticos",
	"Empregos no turismo",
];

const publishedIndicators = indicators.filter(
	(indicator) => indicator.status === "published",
);
const latestPeriod = Math.max(
	...publishedIndicators.map((indicator) => indicator.period),
);
const highlights = highlightNames.flatMap((name) => {
	const indicator = publishedIndicators.find(
		(item) => item.name === name && item.period === latestPeriod,
	);

	return indicator ? [indicator] : [];
});

const resources = [
	{
		title: "Indicadores turísticos",
		description:
			"Consulte dados organizados sobre hospedagem, empresas, empregos e outros indicadores do turismo local.",
		linkLabel: "Acessar indicadores",
		to: "/indicadores",
	},
	{
		title: "Relatórios públicos",
		description:
			"Acesse pesquisas e relatórios produzidos pelo Observatório do Turismo para consulta e download.",
		linkLabel: "Acessar relatórios",
		to: "/relatorios",
	},
];

const audiences = [
	"Gestores públicos",
	"Empreendedores",
	"Pesquisadores",
	"População em geral",
];

// Foco branco: o roxo padrão some sobre o gradiente.
const heroLinkFocus = "focus-visible:outline-white";

export function Home() {
	return (
		<>
			<section className="bg-brand-gradient-scrim text-white">
				<PageContainer size="wide" className="py-20 md:py-28">
					<Eyebrow variant="onGradient" className="mb-5">
						Observatório do Turismo
					</Eyebrow>

					<h1 className="max-w-3xl text-srs-3xl">
						Dados para compreender e fortalecer o turismo de Santa Rita do
						Sapucaí
					</h1>

					<p className="mt-6 max-w-[var(--srs-prose-max)] text-srs-md text-white sm:text-srs-lg">
						Consulte indicadores, acompanhe informações do setor e acesse
						pesquisas produzidas pelo Observatório do Turismo do município.
					</p>

					<div className="mt-8 flex flex-wrap gap-4">
						<Link
							to="/indicadores"
							className={`inline-flex items-center gap-2 rounded-srs-sm bg-white px-5 py-3 text-srs-sm font-semibold text-srs-primary transition hover:bg-srs-surface-muted ${heroLinkFocus}`}
						>
							Explorar indicadores
							<ArrowRight size={18} aria-hidden="true" />
						</Link>

						<Link
							to="/relatorios"
							className={`inline-flex items-center gap-2 rounded-srs-sm border border-white/40 bg-white/10 px-5 py-3 text-srs-sm font-semibold text-white transition hover:bg-white/15 ${heroLinkFocus}`}
						>
							Ver relatórios
							<FileText size={18} aria-hidden="true" />
						</Link>
					</div>
				</PageContainer>
			</section>

			<section className="bg-srs-bg py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-2xl">
						<Eyebrow>Panorama</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">Turismo em números</h2>

						<p className="mt-4 max-w-[var(--srs-prose-max)] text-srs-ink-muted">
							Principais indicadores do setor turístico de Santa Rita do Sapucaí
							em {latestPeriod}.
						</p>
					</div>

					<dl className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
						{highlights.map((indicator) => (
							<div
								key={indicator.id}
								className="border-t border-srs-border pt-4"
							>
								<dt className="text-srs-sm text-srs-ink-muted">
									{indicator.name}
								</dt>

								<dd className="mt-2 font-srs-heading text-srs-3xl font-bold tabular-nums text-srs-ink">
									{indicator.value.toLocaleString("pt-BR")}
								</dd>

								<dd className="mt-1 text-srs-sm text-srs-ink-muted">
									{indicator.unit} · {indicator.period}
								</dd>
							</div>
						))}
					</dl>

					<div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<p className="text-srs-sm text-srs-ink-muted">
							Dados demonstrativos: os valores serão substituídos pelos dados
							oficiais do Observatório.
						</p>

						<Link
							to="/indicadores"
							className="inline-flex items-center gap-2 text-srs-sm font-semibold text-srs-primary hover:text-srs-primary-hover"
						>
							Ver todos os indicadores
							<ArrowRight size={16} aria-hidden="true" />
						</Link>
					</div>
				</PageContainer>
			</section>

			<section className="bg-srs-surface py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-2xl">
						<Eyebrow>Explore</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">Explore o Observatório</h2>

						<p className="mt-4 max-w-[var(--srs-prose-max)] text-srs-ink-muted">
							Encontre informações públicas sobre o turismo local de forma
							simples e organizada.
						</p>
					</div>

					<ul className="mt-10 divide-y divide-srs-border border-y border-srs-border">
						{resources.map((resource) => (
							<li
								key={resource.title}
								className="grid gap-3 py-6 md:grid-cols-[16rem_minmax(0,1fr)_12rem] md:items-center md:gap-8"
							>
								<h3 className="text-srs-lg">{resource.title}</h3>

								<p className="max-w-[var(--srs-prose-max)] text-srs-ink-muted">
									{resource.description}
								</p>

								<Link
									to={resource.to}
									className="inline-flex items-center gap-2 text-srs-sm font-semibold text-srs-primary hover:text-srs-primary-hover"
								>
									{resource.linkLabel}
									<ArrowRight size={16} aria-hidden="true" />
								</Link>
							</li>
						))}
					</ul>
				</PageContainer>
			</section>

			<section className="bg-srs-bg py-16 sm:py-20">
				<PageContainer
					size="wide"
					className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start"
				>
					<div>
						<Eyebrow>Conheça</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">Sobre o Observatório</h2>

						<p className="mt-5 max-w-[var(--srs-prose-max)] text-srs-ink-muted">
							O Observatório do Turismo de Santa Rita do Sapucaí reúne e
							organiza informações sobre a atividade turística do município,
							contribuindo para o acompanhamento do setor e para decisões
							baseadas em dados.
						</p>

						<Link
							to="/sobre"
							className="mt-6 inline-flex items-center gap-2 text-srs-sm font-semibold text-srs-primary hover:text-srs-primary-hover"
						>
							Conhecer o Observatório
							<ArrowRight size={16} aria-hidden="true" />
						</Link>
					</div>

					<div>
						<h3 className="text-srs-lg">Para quem são esses dados?</h3>

						<ul className="mt-4 divide-y divide-srs-border border-y border-srs-border text-srs-ink">
							{audiences.map((audience) => (
								<li key={audience} className="py-3">
									{audience}
								</li>
							))}
						</ul>
					</div>
				</PageContainer>
			</section>
		</>
	);
}
