"use client";

import { GalleryHorizontal, LayoutGrid, Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import a from "./agency.module.css";
import s from "./clients.module.css";

const clients = [
  { name: "Katlogue", file: "katlogue", style: s.katlogue, sizes: "190px" },
  { name: "Irani Cafe", file: "irani-cafe", style: s.round, sizes: "96px" },
  { name: "Thakshashila High School", file: "thakshashila-high-school", style: s.school, sizes: "360px" },
  { name: "Vishnum College of Hotel Management", file: "vchm", style: s.college, sizes: "192px" },
  { name: "Aroma & Crave", file: "aroma-and-crave", style: s.aroma, sizes: "228px" },
  { name: "Curious Taekwondo Academy", file: "curious-taekwondo", style: s.round, sizes: "96px" },
  { name: "Spice Terrace", file: "spice-terrace", style: s.spice, sizes: "200px" },
];

function Logos({ copy = false }: { copy?: boolean }) {
  return (
    <ul className={s.logos} aria-hidden={copy || undefined}>
      {clients.map(({ name, file, style, sizes }) => (
        <li key={file}>
          <span className={`${s.art} ${style}`}>
            <Image src={`/agency/clients/${file}.png`} alt={copy ? "" : name} fill sizes={sizes}
              draggable={false} loading="eager" fetchPriority="low" />
          </span>
          <span className={s.caption} aria-hidden>{name}</span>
        </li>
      ))}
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

  function grab(event: PointerEvent<HTMLDivElement>) {
    const element = track.current;
    const animation = element?.getAnimations()[0];
    const duration = animation?.effect?.getComputedTiming().duration;
    if (!event.isPrimary || event.button !== 0 || !element || !animation || typeof duration !== "number" || !duration) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    element.dataset.dragging = "true";
    drag.current = {
      id: event.pointerId, x: event.clientX, time: Number(animation.currentTime), animation,
      duration, rate: duration / (element.getBoundingClientRect().width / 2),
    };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const held = drag.current;
    if (!held || held.id !== event.pointerId) return;
    const { duration } = held;
    const time = held.time + (held.x - event.clientX) * held.rate;
    held.animation.currentTime = ((time % duration) + duration) % duration;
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
      <div className={s.viewport} id="client-logos" onPointerDown={grab} onPointerMove={move}
        onLostPointerCapture={() => {
          drag.current = null;
          if (track.current) delete track.current.dataset.dragging;
        }}>
        <div ref={track} className={s.track} data-paused={paused}>
          <Logos />
          <Logos copy />
        </div>
      </div>
    </section>
  );
}
