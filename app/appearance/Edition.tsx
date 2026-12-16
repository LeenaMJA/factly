"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { defaultAppearance, type Appearance } from "./settings";

export default function Edition({
  value = defaultAppearance,
  children,
}: {
  value?: Appearance;
  children: ReactNode;
}) {
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const theme = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (!theme || !page.current) return;
    const previous = theme.content;
    theme.content = getComputedStyle(page.current)
      .getPropertyValue("--paper")
      .trim();
    return () => {
      theme.content = previous;
    };
  }, [value.paper]);
  return (
    <div
      ref={page}
      className="edition"
      data-paper={value.paper}
      data-ink={value.ink}
      data-type={value.type}
      data-size={value.size}
      data-spacing={value.spacing}
      data-pictures={value.pictures}
      data-pattern={value.pattern}
    >
      {children}
    </div>
  );
}
