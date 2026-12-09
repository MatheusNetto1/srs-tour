import type { ReactNode } from "react";

type BadgeVariant = "published" | "draft" | "info";

interface BadgeProps {
	children: ReactNode;
	variant?: BadgeVariant;
}

const variants: Record<BadgeVariant, string> = {
	published: "bg-srs-surface-muted text-srs-success ring-srs-success/20",
	draft: "bg-srs-surface-muted text-srs-ink-muted ring-srs-border",
	info: "bg-srs-surface-muted text-srs-primary ring-srs-primary/20",
};

export function Badge({ children, variant = "info" }: BadgeProps) {
	return (
		<span
			className={[
				"inline-flex items-center rounded-full px-2.5 py-1",
				"text-xs font-medium ring-1 ring-inset",
				variants[variant],
			].join(" ")}
		>
			{children}
		</span>
	);
}
