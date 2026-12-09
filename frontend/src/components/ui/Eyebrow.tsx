import type { ReactNode } from "react";

interface EyebrowProps {
	children: ReactNode;
	/** `onGradient` é branco, para uso sobre o gradiente com scrim. */
	variant?: "default" | "onGradient";
	className?: string;
}

const variants = {
	default: "text-srs-accent-text",
	onGradient: "text-white",
} as const;

export function Eyebrow({
	children,
	variant = "default",
	className = "",
}: EyebrowProps) {
	return (
		<p
			className={[
				"text-srs-xs font-semibold uppercase tracking-srs-eyebrow",
				variants[variant],
				className,
			].join(" ")}
		>
			{children}
		</p>
	);
}
