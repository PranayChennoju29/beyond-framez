"use client";

import { GalleryHorizontal, LayoutGrid, Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import a from "./agency.module.css";
import s from "./clients.module.css";

const clients = [
  { name: "Katlogue", file: "katlogue.png", style: s.katlogue, sizes: "190px" },
  { name: "Irani Cafe", file: "irani-cafe.png", style: s.round, sizes: "96px" },
  { name: "Thakshashila High School", file: "thakshashila-high-school.png", style: s.school, sizes: "360px" },
  { name: "Vishnum College of Hotel Management", file: "vchm.png", style: s.college, sizes: "192px" },
  { name: "Aroma & Crave", file: "aroma-and-crave.png", style: s.aroma, sizes: "228px" },
  { name: "Curious Taekwondo Academy", file: "curious-taekwondo.png", style: s.round, sizes: "96px" },
  { name: "Spice Terrace", file: "spice-terrace.png", style: s.spice, sizes: "200px" },
  {
    name: "Vishwakarma Parinayam", file: "vishwakarma-parinayam.svg", style: s.round, sizes: "96px",
    website: "https://vishwakarmaparinayam.com/",
  },
];

// Keep the original travel speed of seven logos in 44 seconds.
const secondsPerLogo = 44 / 7;

function Logos({ copy = false }: { copy?: boolean }) {
  return (
    <ul className={s.logos} aria-hidden={copy || undefined}>
      {clients.map(({ name, file, style, sizes, website }) => {
        const art = `${s.art} ${style}`;
        const logo = (
          <Image src={`/agency/clients/${file}`} alt={copy ? "" : name} fill sizes={sizes}
            draggable={false} loading="eager" fetchPriority="low" />
        );
        return (
          <li key={file}>
            {website ? (
              <a className={art} href={website} target="_blank" rel="noopener noreferrer"
                tabIndex={copy ? -1 : undefined} draggable={false}>{logo}</a>
            ) : <span className={art}>{logo}</span>}
            <span className={s.caption} aria-hidden>{name}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function Clients() {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; time: number; animation: Animation; duration: number; rate: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.hidden = String(!entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function motion() {
    const element = track.current;
    const animation = element?.getAnimations()[0];
    const duration = animation?.effect?.getComputedTiming().duration;
    if (!element || !animation || typeof duration !== "number" || !duration) return;
    return { animation, duration, rate: duration / (element.getBoundingClientRect().width / 2) };
  }

  function focusLogo(event: FocusEvent<HTMLDivElement>) {
    if (!event.target.matches(":focus-visible")) return;
    const scroll = motion();
    if (!scroll || !track.current) return;
    const logo = event.target.getBoundingClientRect();
    const offset = logo.left - track.current.getBoundingClientRect().left;
    const center = offset + (logo.width - event.currentTarget.clientWidth) / 2;
    scroll.animation.currentTime = Math.max(0, center * scroll.rate);
  }

  function grab(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const scroll = motion();
    if (!scroll) return;
    drag.current = {
      id: event.pointerId, x: event.clientX, time: Number(scroll.animation.currentTime), ...scroll,
    };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const held = drag.current;
    const element = track.current;
    if (!held || held.id !== event.pointerId || !element) return;
    // Let clicks reach the link until a horizontal drag actually starts.
    if (!element.dataset.dragging) {
      if (Math.abs(held.x - event.clientX) < 5) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      element.dataset.dragging = "true";
    }
    const { duration } = held;
    const time = held.time + (held.x - event.clientX) * held.rate;
    held.animation.currentTime = ((time % duration) + duration) % duration;
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (track.current) delete track.current.dataset.dragging;
  }

  return (
    <section id="clients" aria-labelledby="clients-heading" className={s.clients} data-expanded={expanded}>
      <div className={`${a.wrap} ${s.header}`}>
        <h2 className={a.kicker} id="clients-heading">Our clients</h2>
        <div className={s.controls}>
          {!expanded && <button type="button" onClick={() => setPaused(!paused)}
            aria-label={paused ? "Play client logos" : "Pause client logos"}>
            {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
          </button>}
          <button type="button" onClick={() => setExpanded(!expanded)} aria-controls="client-logos" aria-expanded={expanded}
            aria-label={expanded ? "Show client carousel" : "View all clients"}>
            {expanded ? <GalleryHorizontal size={16} /> : <LayoutGrid size={16} />}
            {expanded ? "Carousel" : "View all"}
          </button>
        </div>
      </div>
      <div className={s.viewport} id="client-logos" onFocus={focusLogo} onPointerDown={grab} onPointerMove={move}
        onPointerUp={release} onPointerCancel={release} onPointerLeave={release}>
        <div ref={track} className={s.track} data-paused={paused}
          style={{ animationDuration: `${secondsPerLogo * clients.length}s` }}>
          <Logos />
          <Logos copy />
        </div>
      </div>
    </section>
  );
}
