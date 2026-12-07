import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary";
type Size = "page" | "tool";

const VARIANT: Record<Variant, string> = {
  primary: "bg-ink text-on-ink hover:bg-ink-soft",
  secondary: "border border-border-strong text-ink hover:border-ink-muted",
};

const SIZE: Record<Size, string> = {
  /** 52px: page calls to action. */
  page: "h-13 px-6",
  /** 44px: buttons in the tool. */
  tool: "h-11 px-5",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/**
 * Ink-filled primary or outlined secondary button, 4px corners
 * (DESIGN-SYSTEM.md → Button). Never filled with accent, attention or live.
 */
export function Button({
  variant = "primary",
  size = "tool",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-md type-ui-button transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      {...props}
    />
  );
}
