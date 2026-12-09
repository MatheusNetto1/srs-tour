import { Info } from "lucide-react";

interface DemoNoticeProps {
	children?: string;
}

export function DemoNotice({
	children = "Os dados apresentados nesta versão são demonstrativos e serão substituídos pelos dados oficiais do Observatório.",
}: DemoNoticeProps) {
	return (
		<div className="flex gap-3 rounded-srs-md border border-srs-border bg-srs-surface-muted px-4 py-3 text-srs-sm text-srs-ink">
			<Info
				className="mt-0.5 shrink-0 text-srs-primary"
				size={18}
				aria-hidden="true"
			/>

			<p className="leading-6">{children}</p>
		</div>
	);
}
