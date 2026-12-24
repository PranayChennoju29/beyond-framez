"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import s from "./agency.module.css";

// Observe locally so transitions never install a scroll handler on another route.
export function Reveal({ children, className, order = 0 }: {
  children: ReactNode;
  className?: string;
  order?: number;
}) {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = target.current;
    if (!element || !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        element.dataset.visible = "true";
        observer.disconnect();
      }
    }, { rootMargin: "0px 0px -4% 0px" });
    if (element.getBoundingClientRect().top > window.innerHeight * .95) {
      element.dataset.visible = "false";
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={target} className={`${s.reveal} ${className || ""}`}
      style={{ "--order": order } as CSSProperties}>
      {children}
    </div>
  );
}

export function ProjectLink({ children = "Start Your Project", href = "/register" }: {
  children?: ReactNode;
  href?: string;
}) {
  function attract(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== "mouse") return;
    const button = event.currentTarget;
    const box = button.getBoundingClientRect();
    button.style.setProperty("--x", `${(event.clientX - box.left - box.width / 2) * .09}px`);
    button.style.setProperty("--y", `${(event.clientY - box.top - box.height / 2) * .18}px`);
  }

  return (
    <Link className={s.primary} href={href} onPointerMove={attract}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--x");
        currentTarget.style.removeProperty("--y");
      }}>
      {children}<ArrowUpRight size={19} aria-hidden />
    </Link>
  );
}
