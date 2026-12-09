import {
	BarChart3,
	BedDouble,
	Building2,
	ClipboardCheck,
	Database,
	ExternalLink,
	FileText,
	Landmark,
	RefreshCw,
	Search,
	Store,
	Users,
} from "lucide-react";

import { PageContainer } from "../../components/layout/PageContainer";
import { Card } from "../../components/ui/Card";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { logos } from "../../constants/assets";

const audiences = [
	{
		title: "Gestores públicos",
		description:
			"Informações organizadas para apoiar o acompanhamento da atividade turística e o planejamento de políticas públicas.",
		icon: Landmark,
	},
	{
		title: "Empreendedores",
		description:
			"Dados que ajudam a compreender características e transformações do setor turístico local.",
		icon: Store,
	},
	{
		title: "Pesquisadores",
		description:
			"Indicadores, pesquisas e relatórios reunidos em um ponto de acesso para consulta e análise.",
		icon: Search,
	},
	{
		title: "População",
		description:
			"Acesso público e simplificado a informações sobre a atividade turística de Santa Rita do Sapucaí.",
		icon: Users,
	},
];

const information = [
	{
		title: "Meios de hospedagem",
		description:
			"Informações relacionadas aos estabelecimentos de hospedagem e à capacidade disponível no município.",
		icon: Building2,
	},
	{
		title: "Empresas e empregos",
		description:
			"Indicadores relacionados aos empreendimentos e à atividade econômica vinculada ao turismo.",
		icon: Store,
	},
	{
		title: "Fluxo de visitantes",
		description:
			"Informações e pesquisas destinadas a compreender a movimentação e o perfil dos visitantes.",
		icon: Users,
	},
	{
		title: "Pesquisas e relatórios",
		description:
			"Publicações produzidas a partir do acompanhamento e das pesquisas realizadas pelo Observatório.",
		icon: FileText,
	},
];

const officialSystems = [
	{
		title: "Cadastur",
		description:
			"Cadastro de pessoas físicas e jurídicas que atuam no setor de turismo, mantido pelo Ministério do Turismo. No site oficial estão as orientações para fazer e manter o cadastro.",
		href: "https://cadastur.turismo.gov.br",
		linkLabel: "Acessar o Cadastur",
		icon: ClipboardCheck,
	},
	{
		title: "FNRH Digital",
		description:
			"Ficha Nacional de Registro de Hóspedes em formato digital, do Ministério do Turismo, usada pelos meios de hospedagem para registrar os hóspedes. No site oficial estão as orientações e os manuais de uso.",
		href: "https://fnrh.turismo.gov.br",
		linkLabel: "Acessar a FNRH Digital",
		icon: BedDouble,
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

export function About() {
	return (
		<div className="bg-slate-50">
			<section className="border-b border-slate-200 bg-white">
				<PageContainer size="wide" className="py-14">
					<p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-blue">
						Institucional
					</p>

					<h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
						Sobre o Observatório
					</h1>

					<p className="mt-4 max-w-3xl leading-7 text-slate-600">
						Conheça o Observatório do Turismo de Santa Rita do Sapucaí e a
						proposta desta plataforma para organizar e ampliar o acesso às
						informações sobre a atividade turística do município.
					</p>
				</PageContainer>
			</section>

			<section className="bg-slate-50 py-16 sm:py-20">
				<PageContainer
					size="wide"
					className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center"
				>
					<div>
						<p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-purple">
							O Observatório
						</p>

						<h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
							Informação para compreender o turismo local
						</h2>

						<div className="mt-6 max-w-3xl space-y-4 leading-7 text-slate-600">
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

					<Card className="overflow-hidden">
						<div className="bg-brand-gradient-scrim p-8 text-white sm:p-10">
							<div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
								<Database size={24} />
							</div>

							<p className="mt-7 text-sm font-medium text-white">
								Observatório do Turismo
							</p>

							<p className="mt-3 text-2xl font-semibold leading-snug">
								Dados organizados para acompanhar o desenvolvimento da atividade
								turística de Santa Rita do Sapucaí.
							</p>
						</div>

						<div className="grid gap-4 p-8 sm:grid-cols-2">
							<div>
								<BarChart3 size={20} className="text-brand-blue" />

								<p className="mt-3 text-sm font-semibold text-slate-900">
									Indicadores
								</p>

								<p className="mt-1 text-sm leading-6 text-slate-500">
									Informações estruturadas sobre o setor.
								</p>
							</div>

							<div>
								<FileText size={20} className="text-brand-purple" />

								<p className="mt-3 text-sm font-semibold text-slate-900">
									Publicações
								</p>

								<p className="mt-1 text-sm leading-6 text-slate-500">
									Pesquisas e relatórios para consulta.
								</p>
							</div>
						</div>
					</Card>
				</PageContainer>
			</section>

			<section className="bg-white py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-3xl">
						<p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-blue">
							A plataforma
						</p>

						<h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
							Por que organizar essas informações?
						</h2>

						<p className="mt-5 leading-7 text-slate-600">
							A coleta e o acompanhamento dos dados turísticos são atividades
							realizadas periodicamente. Esta plataforma propõe centralizar
							essas informações e facilitar sua atualização, publicação e
							consulta.
						</p>
					</div>

					<div className="mt-10 grid gap-6 md:grid-cols-3">
						<Card className="p-7">
							<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
								<Database size={21} />
							</div>

							<h3 className="mt-6 text-lg font-semibold text-slate-950">
								Centralizar
							</h3>

							<p className="mt-3 text-sm leading-6 text-slate-600">
								Reunir indicadores, pesquisas e publicações relacionadas ao
								turismo em um único ambiente.
							</p>
						</Card>

						<Card className="p-7">
							<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-brand-purple">
								<RefreshCw size={21} />
							</div>

							<h3 className="mt-6 text-lg font-semibold text-slate-950">
								Atualizar
							</h3>

							<p className="mt-3 text-sm leading-6 text-slate-600">
								Permitir que as informações sejam mantidas e publicadas de
								maneira mais contínua.
							</p>
						</Card>

						<Card className="p-7">
							<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-pink-50 text-brand-magenta">
								<Users size={21} />
							</div>

							<h3 className="mt-6 text-lg font-semibold text-slate-950">
								Democratizar
							</h3>

							<p className="mt-3 text-sm leading-6 text-slate-600">
								Facilitar o acesso público às informações sobre a atividade
								turística do município.
							</p>
						</Card>
					</div>
				</PageContainer>
			</section>

			<section className="bg-slate-50 py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-3xl">
						<p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-purple">
							Informações
						</p>

						<h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
							O que é acompanhado
						</h2>

						<p className="mt-5 leading-7 text-slate-600">
							O Observatório trabalha com diferentes informações relacionadas à
							dinâmica da atividade turística de Santa Rita do Sapucaí.
						</p>
					</div>

					<div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
						{information.map((item) => {
							const Icon = item.icon;

							return (
								<Card key={item.title} className="p-6">
									<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-blue ring-1 ring-slate-200">
										<Icon size={21} />
									</div>

									<h3 className="mt-6 font-semibold text-slate-950">
										{item.title}
									</h3>

									<p className="mt-3 text-sm leading-6 text-slate-600">
										{item.description}
									</p>
								</Card>
							);
						})}
					</div>
				</PageContainer>
			</section>

			<section className="bg-white py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-3xl">
						<p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-magenta">
							Público
						</p>

						<h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
							Para quem são essas informações?
						</h2>

						<p className="mt-5 leading-7 text-slate-600">
							A plataforma busca tornar as informações do Observatório
							acessíveis a diferentes públicos interessados no turismo e no
							desenvolvimento do município.
						</p>
					</div>

					<div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
						{audiences.map((audience) => {
							const Icon = audience.icon;

							return (
								<Card key={audience.title} className="p-6">
									<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
										<Icon size={21} />
									</div>

									<h3 className="mt-6 font-semibold text-slate-950">
										{audience.title}
									</h3>

									<p className="mt-3 text-sm leading-6 text-slate-600">
										{audience.description}
									</p>
								</Card>
							);
						})}
					</div>
				</PageContainer>
			</section>

			<section className="bg-slate-50 py-16 sm:py-20">
				<PageContainer size="wide">
					<div className="max-w-3xl">
						<p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-blue">
							Estabelecimentos
						</p>

						<h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
							Cadastur e FNRH Digital
						</h2>

						<p className="mt-5 leading-7 text-slate-600">
							Orientações para estabelecimentos e prestadores de serviços
							turísticos sobre dois sistemas do Ministério do Turismo.
						</p>
					</div>

					<div className="mt-10 grid gap-6 md:grid-cols-2">
						{officialSystems.map((system) => {
							const Icon = system.icon;

							return (
								<Card key={system.title} className="flex flex-col p-7">
									<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
										<Icon size={21} />
									</div>

									<h3 className="mt-6 text-lg font-semibold text-slate-950">
										{system.title}
									</h3>

									<p className="mt-3 flex-1 text-sm leading-6 text-slate-600">
										{system.description}
									</p>

									<a
										href={system.href}
										target="_blank"
										rel="noopener noreferrer"
										className="mt-6 inline-flex items-center gap-2 self-start rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
									>
										{system.linkLabel}
										<ExternalLink size={16} aria-hidden="true" />
										<span className="sr-only">(abre em nova aba)</span>
									</a>
								</Card>
							);
						})}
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

			<section className="bg-white py-16 sm:py-20">
				<PageContainer size="wide">
					<Card className="overflow-hidden">
						<div className="grid lg:grid-cols-[0.9fr_1.1fr]">
							<div className="bg-brand-gradient-scrim p-8 text-white sm:p-10 lg:p-12">
								<p className="text-sm font-semibold uppercase tracking-[0.18em] text-white">
									Realização
								</p>

								<h2 className="mt-4 text-3xl font-bold tracking-tight">
									Uma iniciativa voltada ao turismo de Santa Rita do Sapucaí
								</h2>

								<p className="mt-5 max-w-xl leading-7 text-white">
									A plataforma apoia a organização e a divulgação das
									informações produzidas pelo Observatório do Turismo.
								</p>
							</div>

							<div className="p-8 sm:p-10 lg:p-12">
								<p className="text-sm font-semibold text-slate-900">
									Instituições
								</p>

								<p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
									Identidade institucional associada ao Observatório, à gestão
									municipal do turismo e ao contexto regional.
								</p>

								<div className="mt-8 space-y-8">
									{institutionGroups.map((group) => (
										<div key={group.label}>
											<p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
												{group.label}
											</p>

											<div className="mt-4 flex flex-wrap items-center gap-x-10 gap-y-6">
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
							</div>
						</div>
					</Card>
				</PageContainer>
			</section>
		</div>
	);
}
