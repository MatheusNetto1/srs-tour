import { ArrowRight, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";

import { PageContainer } from "../../components/layout/PageContainer";
import { buttonClasses } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { Eyebrow } from "../../components/ui/Eyebrow";
import { logos } from "../../constants/assets";

const platformLinks = [
	{
		title: "Indicadores",
		description: "Informações estruturadas sobre o setor.",
		to: "/indicadores",
	},
	{
		title: "Relatórios",
		description: "Pesquisas e relatórios para consulta.",
		to: "/relatorios",
	},
];

const purposes = [
	{
		title: "Centralizar",
		description:
			"Reunir indicadores, pesquisas e publicações relacionadas ao turismo em um único ambiente.",
	},
	{
		title: "Atualizar",
		description:
			"Permitir que as informações sejam mantidas e publicadas de maneira mais contínua.",
	},
	{
		title: "Democratizar",
		description:
			"Facilitar o acesso público às informações sobre a atividade turística do município.",
	},
];

const information = [
	{
		title: "Meios de hospedagem",
		description:
			"Informações relacionadas aos estabelecimentos de hospedagem e à capacidade disponível no município.",
	},
	{
		title: "Empresas e empregos",
		description:
			"Indicadores relacionados aos empreendimentos e à atividade econômica vinculada ao turismo.",
	},
	{
		title: "Fluxo de visitantes",
		description:
			"Informações e pesquisas destinadas a compreender a movimentação e o perfil dos visitantes.",
	},
	{
		title: "Pesquisas e relatórios",
		description:
			"Publicações produzidas a partir do acompanhamento e das pesquisas realizadas pelo Observatório.",
	},
];

const audiences = [
	{
		title: "Gestores públicos",
		description:
			"Informações organizadas para apoiar o acompanhamento da atividade turística e o planejamento de políticas públicas.",
	},
	{
		title: "Empreendedores",
		description:
			"Dados que ajudam a compreender características e transformações do setor turístico local.",
	},
	{
		title: "Pesquisadores",
		description:
			"Indicadores, pesquisas e relatórios reunidos em um ponto de acesso para consulta e análise.",
	},
	{
		title: "População",
		description:
			"Acesso público e simplificado a informações sobre a atividade turística de Santa Rita do Sapucaí.",
	},
];

const officialSystems = [
	{
		title: "Cadastur",
		description:
			"Cadastro de pessoas físicas e jurídicas que atuam no setor de turismo, mantido pelo Ministério do Turismo. No site oficial estão as orientações para fazer e manter o cadastro.",
		href: "https://cadastur.turismo.gov.br",
		linkLabel: "Acessar o Cadastur",
	},
	{
		title: "FNRH Digital",
		description:
			"Ficha Nacional de Registro de Hóspedes em formato digital, do Ministério do Turismo, usada pelos meios de hospedagem para registrar os hóspedes. No site oficial estão as orientações e os manuais de uso.",
		href: "https://fnrh.turismo.gov.br",
		linkLabel: "Acessar a FNRH Digital",
	},
];

const institutionGroups = [
	{
		label: "Marca do projeto",
		logos: [
			{
				src: logos.observatorio.black,
				alt: "Observatório do Turismo de Santa Rita do Sapucaí",
				className: "h-16",
			},
			{
				src: logos.santaRita.black,
				alt: "Santa Rita do Sapucaí – Cidade Criativa, Cidade Feliz",
				className: "h-24",
			},
		],
	},
	{
		label: "Realização e apoio",
		logos: [
			{
				src: logos.prefeitura.black,
				alt: "Prefeitura Municipal de Santa Rita do Sapucaí",
				className: "h-12",
			},
			{
				src: logos.smcelt.black,
				alt: "Secretaria Municipal de Cultura, Esporte, Lazer e Turismo",
				className: "h-16",
			},
			{
				src: logos.comtur.black,
				alt: "Conselho Municipal de Turismo",
				className: "h-14",
			},
		],
	},
	{
		label: "Contexto regional",
		logos: [
			{
				src: logos.caminhosMantiqueira.principal,
				alt: "Circuito Turístico Caminhos da Mantiqueira",
				className: "h-20",
			},
			{
				src: logos.minas.principal,
				alt: "Minas Gerais",
				className: "h-10",
			},
		],
	},
];

const linkClasses =
	"inline-flex items-center gap-2 text-srs-sm font-semibold text-srs-primary hover:text-srs-primary-hover";

export function About() {
	return (
		<div className="bg-srs-bg">
			<section className="border-b border-srs-border bg-srs-surface">
				<PageContainer size="wide" className="py-14">
					<Eyebrow>Institucional</Eyebrow>

					<h1 className="mt-3 text-srs-page text-srs-ink">
						Sobre o Observatório
					</h1>

					<p className="mt-4 max-w-3xl leading-7 text-srs-ink-muted">
						Conheça o Observatório do Turismo de Santa Rita do Sapucaí e a
						proposta desta plataforma para organizar e ampliar o acesso às
						informações sobre a atividade turística do município.
					</p>
				</PageContainer>
			</section>

			<section className="bg-srs-bg py-16 sm:py-20">
				<PageContainer
					size="wide"
					className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start"
				>
					<div>
						<Eyebrow>O Observatório</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">
							Informação para compreender o turismo local
						</h2>

						<div className="mt-6 max-w-[var(--srs-prose-max)] space-y-4 leading-7 text-srs-ink-muted">
							<p>
								O Observatório do Turismo de Santa Rita do Sapucaí reúne e
								organiza informações relacionadas à atividade turística do
								município.
							</p>

							<p>
								Entre as informações acompanhadas estão dados sobre meios de
								hospedagem, leitos, empresas, empregos, fluxo de visitantes e
								pesquisas relacionadas ao perfil do turista.
							</p>

							<p>
								A organização dessas informações contribui para o acompanhamento
								do setor e amplia as possibilidades de consulta por gestores,
								empreendedores, pesquisadores e pela população.
							</p>
						</div>
					</div>

					<div>
						<h3 className="text-srs-lg">Nesta plataforma</h3>

						<ul className="mt-4 divide-y divide-srs-border border-y border-srs-border">
							{platformLinks.map((item) => (
								<li
									key={item.to}
									className="flex items-center justify-between gap-6 py-4"
								>
									<div>
										<p className="font-semibold text-srs-ink">{item.title}</p>

										<p className="mt-1 text-srs-sm text-srs-ink-muted">
											{item.description}
										</p>
									</div>

									<Link to={item.to} className={`${linkClasses} shrink-0`}>
										Acessar {item.title.toLowerCase()}
										<ArrowRight size={16} aria-hidden="true" />
									</Link>
								</li>
							))}
						</ul>
					</div>
				</PageContainer>
			</section>

			<section className="bg-srs-surface py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-3xl">
						<Eyebrow>A plataforma</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">
							Por que organizar essas informações?
						</h2>

						<p className="mt-5 max-w-[var(--srs-prose-max)] leading-7 text-srs-ink-muted">
							A coleta e o acompanhamento dos dados turísticos são atividades
							realizadas periodicamente. Esta plataforma propõe centralizar
							essas informações e facilitar sua atualização, publicação e
							consulta.
						</p>
					</div>

					<div className="mt-10 grid gap-x-8 gap-y-8 md:grid-cols-3">
						{purposes.map((purpose) => (
							<div
								key={purpose.title}
								className="border-t border-srs-border pt-4"
							>
								<h3 className="text-srs-lg">{purpose.title}</h3>

								<p className="mt-3 text-srs-ink-muted">{purpose.description}</p>
							</div>
						))}
					</div>
				</PageContainer>
			</section>

			<section className="bg-srs-bg py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-3xl">
						<Eyebrow>Informações</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">O que é acompanhado</h2>

						<p className="mt-5 max-w-[var(--srs-prose-max)] leading-7 text-srs-ink-muted">
							O Observatório trabalha com diferentes informações relacionadas à
							dinâmica da atividade turística de Santa Rita do Sapucaí.
						</p>
					</div>

					<ul className="mt-10 grid gap-x-12 sm:grid-cols-2">
						{information.map((item) => (
							<li key={item.title} className="border-t border-srs-border py-5">
								<h3 className="text-srs-md">{item.title}</h3>

								<p className="mt-2 text-srs-ink-muted">{item.description}</p>
							</li>
						))}
					</ul>
				</PageContainer>
			</section>

			<section className="bg-srs-surface py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-3xl">
						<Eyebrow>Público</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">
							Para quem são essas informações?
						</h2>

						<p className="mt-5 max-w-[var(--srs-prose-max)] leading-7 text-srs-ink-muted">
							A plataforma busca tornar as informações do Observatório
							acessíveis a diferentes públicos interessados no turismo e no
							desenvolvimento do município.
						</p>
					</div>

					<ul className="mt-10 grid gap-x-12 sm:grid-cols-2">
						{audiences.map((audience) => (
							<li
								key={audience.title}
								className="border-t border-srs-border py-5"
							>
								<h3 className="text-srs-md">{audience.title}</h3>

								<p className="mt-2 text-srs-ink-muted">
									{audience.description}
								</p>
							</li>
						))}
					</ul>
				</PageContainer>
			</section>

			<section className="bg-srs-bg py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-3xl">
						<Eyebrow>Estabelecimentos</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">Cadastur e FNRH Digital</h2>

						<p className="mt-5 max-w-[var(--srs-prose-max)] leading-7 text-srs-ink-muted">
							Orientações para estabelecimentos e prestadores de serviços
							turísticos sobre dois sistemas do Ministério do Turismo.
						</p>
					</div>

					<div className="mt-10 grid gap-6 md:grid-cols-2">
						{officialSystems.map((system) => (
							<Card key={system.title} className="flex flex-col p-7">
								<h3 className="text-srs-lg">{system.title}</h3>

								<p className="mt-3 flex-1 text-srs-ink-muted">
									{system.description}
								</p>

								<a
									href={system.href}
									target="_blank"
									rel="noopener noreferrer"
									className={`mt-6 self-start ${buttonClasses("secondary")}`}
								>
									{system.linkLabel}
									<ExternalLink size={16} aria-hidden="true" />
									<span className="sr-only">(abre em nova aba)</span>
								</a>
							</Card>
						))}
					</div>

					<div className="mt-6">
						<DemoNotice>
							O Observatório não se integra ao Cadastur nem à FNRH Digital: os
							cadastros e registros são feitos diretamente nos sistemas oficiais
							do Ministério do Turismo.
						</DemoNotice>
					</div>
				</PageContainer>
			</section>

			<section className="bg-srs-surface py-16 sm:py-20">
				<PageContainer
					size="wide"
					className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]"
				>
					<div>
						<Eyebrow>Realização</Eyebrow>

						<h2 className="mt-3 text-srs-2xl">
							Uma iniciativa voltada ao turismo de Santa Rita do Sapucaí
						</h2>

						<p className="mt-5 max-w-[var(--srs-prose-max)] leading-7 text-srs-ink-muted">
							A plataforma apoia a organização e a divulgação das informações
							produzidas pelo Observatório do Turismo.
						</p>

						<h3 className="mt-8 text-srs-md">Instituições</h3>

						<p className="mt-2 max-w-[var(--srs-prose-max)] text-srs-sm leading-6 text-srs-ink-muted">
							Identidade institucional associada ao Observatório, à gestão
							municipal do turismo e ao contexto regional.
						</p>
					</div>

					<div className="divide-y divide-srs-border border-y border-srs-border">
						{institutionGroups.map((group) => (
							<div
								key={group.label}
								className="grid gap-4 py-8 sm:grid-cols-[11rem_1fr] sm:items-center"
							>
								<Eyebrow>{group.label}</Eyebrow>

								<div className="flex flex-wrap items-center gap-x-10 gap-y-6">
									{group.logos.map((logo) => (
										<img
											key={logo.alt}
											src={logo.src}
											alt={logo.alt}
											className={`${logo.className} w-auto object-contain`}
										/>
									))}
								</div>
							</div>
						))}
					</div>
				</PageContainer>
			</section>
		</div>
	);
}
