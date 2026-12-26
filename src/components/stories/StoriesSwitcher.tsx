"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";

const PAGES = [
  { href: "/stories", label: "Your stories" },
  { href: "/stories/growth", label: "Growth stories" },
] as const;

/**
 * The page's heading as a way between Your stories and Growth stories, for
 * the growth team (DESIGN-SYSTEM.md → Growth stories). A press elsewhere or
 * Escape closes it.
 */
export function StoriesSwitcher({
  current,
}: {
  current: (typeof PAGES)[number]["href"];
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={box} className="relative self-start">
      <h1 className="type-display-page">
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="stories-pages"
          onClick={() => setOpen(!open)}
          className="flex cursor-pointer items-center gap-2 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          {PAGES.find((page) => page.href === current)?.label}
          <span
            aria-hidden
            className={`text-ink-muted transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          >
            <ChevronDownIcon />
          </span>
        </button>
      </h1>
      <ul
        id="stories-pages"
        hidden={!open}
        className="absolute top-full left-0 z-30 mt-2 w-56 rounded-md border border-control bg-surface p-1 shadow-float"
      >
        {PAGES.map((page) => (
          <li key={page.href}>
            <Link
              href={page.href}
              aria-current={page.href === current ? "page" : undefined}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center justify-between gap-2 rounded-sm px-3 type-ui-body text-ink hover:bg-control focus-visible:outline-2 focus-visible:outline-accent"
            >
              {page.label}
              {page.href === current && <CheckIcon />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
