import { Download, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { PageContainer } from "../../components/layout/PageContainer";
import { buttonClasses } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { Eyebrow } from "../../components/ui/Eyebrow";
import { Select } from "../../components/ui/Select";
import { reports } from "../../mocks";

type YearFilter = "all" | number;

function formatDate(date: string) {
	return new Intl.DateTimeFormat("pt-BR", {
		day: "2-digit",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	}).format(new Date(date));
}

export function Reports() {
	const [search, setSearch] = useState("");
	const [selectedYear, setSelectedYear] = useState<YearFilter>("all");

	const publishedReports = useMemo(
		() =>
			reports
				.filter((report) => report.status === "published")
				.sort(
					(a, b) =>
						new Date(b.publishedAt).getTime() -
						new Date(a.publishedAt).getTime(),
				),
		[],
	);

	const availableYears = useMemo(
		() =>
			[...new Set(publishedReports.map((report) => report.year))].sort(
				(a, b) => b - a,
			),
		[publishedReports],
	);

	const filteredReports = useMemo(() => {
		const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");

		return publishedReports.filter((report) => {
			const matchesYear =
				selectedYear === "all" || report.year === selectedYear;

			const matchesSearch =
				normalizedSearch.length === 0 ||
				report.title.toLocaleLowerCase("pt-BR").includes(normalizedSearch) ||
				report.description
					.toLocaleLowerCase("pt-BR")
					.includes(normalizedSearch) ||
				report.category.toLocaleLowerCase("pt-BR").includes(normalizedSearch);

			return matchesYear && matchesSearch;
		});
	}, [publishedReports, search, selectedYear]);

	return (
		<div className="bg-srs-bg">
			<section className="border-b border-srs-border bg-srs-surface">
				<PageContainer size="wide" className="py-14">
					<Eyebrow>Publicações</Eyebrow>

					<h1 className="mt-3 text-srs-page text-srs-ink">
						Relatórios e pesquisas
					</h1>

					<p className="mt-4 max-w-2xl leading-7 text-srs-ink-muted">
						Consulte pesquisas, estudos, boletins e relatórios produzidos pelo
						Observatório do Turismo de Santa Rita do Sapucaí.
					</p>
				</PageContainer>
			</section>

			<PageContainer size="wide" className="py-10">
				<DemoNotice>
					Os relatórios apresentados nesta versão são demonstrativos. Os
					documentos oficiais serão disponibilizados para consulta e download
					conforme forem publicados pelo Observatório.
				</DemoNotice>

				<section className="mt-8">
					<div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
						<div className="flex flex-col gap-2">
							<label
								htmlFor="report-search"
								className="text-srs-sm font-medium text-srs-ink"
							>
								Buscar relatório
							</label>

							<div className="relative">
								<Search
									size={18}
									aria-hidden="true"
									className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-srs-ink-muted"
								/>

								<input
									id="report-search"
									type="search"
									value={search}
									onChange={(event) => setSearch(event.target.value)}
									placeholder="Buscar por título, descrição ou categoria..."
									className="w-full rounded-srs-sm border border-srs-border bg-srs-surface py-2.5 pl-10 pr-4 text-srs-sm text-srs-ink placeholder:text-srs-ink-muted"
								/>
							</div>
						</div>

						<Select
							id="report-year"
							label="Ano"
							value={selectedYear}
							onChange={(event) =>
								setSelectedYear(
									event.target.value === "all"
										? "all"
										: Number(event.target.value),
								)
							}
						>
							<option value="all">Todos os anos</option>

							{availableYears.map((year) => (
								<option key={year} value={year}>
									{year}
								</option>
							))}
						</Select>
					</div>
				</section>

				<section className="mt-10">
					<div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
						<div>
							<h2 className="text-srs-xl text-srs-ink">
								Publicações disponíveis
							</h2>

							<p className="mt-2 text-sm text-srs-ink-muted">
								Documentos publicados para consulta pública.
							</p>
						</div>

						<p className="text-sm text-srs-ink-muted">
							{filteredReports.length}{" "}
							{filteredReports.length === 1
								? "publicação encontrada"
								: "publicações encontradas"}
						</p>
					</div>

					{filteredReports.length > 0 ? (
						<ul className="mt-6 divide-y divide-srs-border border-y border-srs-border">
							{filteredReports.map((report) => (
								<li
									key={report.id}
									className="grid gap-3 py-6 md:grid-cols-[16rem_minmax(0,1fr)_12rem] md:items-center md:gap-8"
								>
									<div>
										<h3 className="text-srs-lg">{report.title}</h3>

										<p className="mt-2 text-srs-sm text-srs-ink-muted">
											{report.category} · {report.year} · Publicado em{" "}
											{formatDate(report.publishedAt)}
										</p>
									</div>

									<p className="max-w-[var(--srs-prose-max)] text-srs-ink-muted">
										{report.description}
									</p>

									<div>
										{report.file ? (
											<a
												href={`${import.meta.env.BASE_URL}reports/${report.file}`}
												download
												className={buttonClasses("secondary")}
											>
												<Download size={17} aria-hidden="true" />
												Baixar PDF
											</a>
										) : (
											<span className="text-srs-sm text-srs-ink-muted">
												Documento demonstrativo
											</span>
										)}
									</div>
								</li>
							))}
						</ul>
					) : (
						<Card className="mt-6 px-6 py-16 text-center">
							<h3 className="font-semibold text-srs-ink">
								Nenhuma publicação encontrada
							</h3>

							<p className="mx-auto mt-2 max-w-md text-srs-sm leading-6 text-srs-ink-muted">
								Tente alterar o termo de busca ou selecionar outro ano.
							</p>
						</Card>
					)}
				</section>
			</PageContainer>
		</div>
	);
}
