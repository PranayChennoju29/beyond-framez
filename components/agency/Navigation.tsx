"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { links } from "./links";
import s from "./agency.module.css";

export function Logo() {
  return (
    <Link href="/" className={s.logo} aria-label="Beyond Framez home">
      <span className={s.mark}><Image src="/beyondl.png" alt="" width={160} height={90} unoptimized /></span>
      <span>Beyond <strong>Framez</strong></span>
    </Link>
  );
}

export function Navigation() {
  const path = usePathname();
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className={s.header} data-open={expanded}
      onKeyDown={e => {
        if (e.key === "Escape" && expanded) {
          setExpanded(false);
          toggle.current?.focus();
        }
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}>
      <div className={`${s.wrap} ${s.navBar}`} onClick={e => {
        if ((e.target as Element).closest("a")) setExpanded(false);
      }}>
        <Logo />
        <button type="button" className={s.menuToggle} aria-controls="agency-navigation"
          ref={toggle} aria-label={expanded ? "Close menu" : "Open menu"}
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? <X /> : <Menu />}
        </button>
        <nav aria-label="Main" id="agency-navigation" className={s.links}>
          {links.map(([url, label]) => (
            <Link key={url} href={url} aria-current={path === url ? "page" : undefined}>
              {label}<ArrowUpRight size={18} aria-hidden />
            </Link>
          ))}
        </nav>
        <Link href="/contact" className={s.quote}>Get a Quote <ArrowUpRight size={17} aria-hidden /></Link>
      </div>
    </header>
  );
}
