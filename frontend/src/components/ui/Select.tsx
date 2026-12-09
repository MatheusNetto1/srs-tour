import type { SelectHTMLAttributes } from "react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
	label: string;
}

export function Select({
	label,
	id,
	className = "",
	children,
	...props
}: SelectProps) {
	return (
		<div className="flex flex-col gap-2">
			<label htmlFor={id} className="text-srs-sm font-medium text-srs-ink">
				{label}
			</label>

			<select
				id={id}
				className={[
					"rounded-srs-sm border border-srs-border bg-srs-surface px-3 py-2.5",
					"text-srs-sm text-srs-ink",
					className,
				].join(" ")}
				{...props}
			>
				{children}
			</select>
		</div>
	);
}
