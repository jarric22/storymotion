import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "accent";
type Size = "page" | "tool" | "compact";

const VARIANT: Record<Variant, string> = {
  primary: "bg-ink text-on-ink hover:bg-ink-soft",
  secondary: "border border-border-strong text-ink hover:border-ink-muted",
  /** The landing hero's call to action only: cyan, dark text. */
  accent: "bg-accent text-on-ink hover:bg-accent/85",
};

const SIZE: Record<Size, string> = {
  /** 52px: page calls to action. */
  page: "h-13 px-6",
  /** 44px: buttons in the tool. */
  tool: "h-11 px-5",
  /** 40px: stacked or toolbar buttons (DESIGN-SYSTEM.md → Button heights). */
  compact: "h-10 px-4",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/** Button styles, for links that should look like buttons. */
export function buttonClasses(
  variant: Variant = "primary",
  size: Size = "tool"
): string {
  return `inline-flex items-center justify-center rounded-md type-ui-button transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]}`;
}

/**
 * Ink-filled primary or outlined secondary button, 4px corners
 * (DESIGN-SYSTEM.md → Button). Never filled with attention or live; filled
 * with accent (`accent`) only for the landing hero's call to action.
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
      className={`${buttonClasses(variant, size)} ${className}`}
      {...props}
    />
  );
}
