import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	children: ReactNode;
	variant?: ButtonVariant;
}

// primary: gradiente da marca com scrim (texto branco passa contraste); use só
// na ação principal da tela, no máximo um por dobra e nunca dois lado a lado.
// secondary: contorno e texto `--srs-primary` em fundo claro.
// O foco visível vem do `:focus-visible` global (index.css).
const variants: Record<ButtonVariant, string> = {
	primary: "bg-brand-gradient-scrim text-white hover:brightness-110",
	secondary:
		"border border-srs-primary bg-transparent text-srs-primary hover:bg-srs-surface-muted",
	ghost:
		"bg-transparent text-srs-ink-muted hover:bg-srs-surface-muted hover:text-srs-ink",
	danger: "bg-red-600 text-white hover:bg-red-700",
};

/** Classes de botão, para `<a>`/`<Link>` com a mesma aparência de `Button`. */
export function buttonClasses(variant: ButtonVariant = "primary") {
	return [
		"inline-flex items-center justify-center gap-2 rounded-srs-sm px-5 py-2.5",
		"text-srs-md font-semibold transition",
		"disabled:pointer-events-none disabled:opacity-50",
		variants[variant],
	].join(" ");
}

export function Button({
	children,
	variant = "primary",
	className = "",
	type = "button",
	...props
}: ButtonProps) {
	return (
		<button
			type={type}
			className={[buttonClasses(variant), className].join(" ")}
			{...props}
		>
			{children}
		</button>
	);
}
