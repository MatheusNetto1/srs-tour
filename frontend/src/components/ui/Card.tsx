import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
	children: ReactNode;
}

export function Card({ children, className = "", ...props }: CardProps) {
	return (
		<div
			className={[
				"rounded-srs-md border border-srs-border bg-srs-surface",
				className,
			].join(" ")}
			{...props}
		>
			{children}
		</div>
	);
}
