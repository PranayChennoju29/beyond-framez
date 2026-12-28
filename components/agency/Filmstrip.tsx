"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Reveal } from "./motion";
import { ProjectActions } from "./ProjectDetails";
import type { GalleryProps } from "./Work";
import s from "./filmstrip.module.css";

export default function Filmstrip({ projects, preview }: GalleryProps) {
  const [active, setActive] = useState(0);
  const start = useRef<number | null>(null);
  const step = (delta: number) => setActive(i => (i + delta + projects.length) % projects.length);

  return (
    <Reveal className={s.feature}>
      <div className={s.strip} role="group" aria-label="Featured projects"
        onTouchStart={event => { start.current = event.touches[0].clientX; }}
        onTouchEnd={event => {
          if (start.current === null) return;
          const distance = event.changedTouches[0].clientX - start.current;
          if (Math.abs(distance) > 55) step(distance > 0 ? -1 : 1);
          start.current = null;
        }}>
        {projects.map(({ title, image, category, overview }, i) => (
          <div key={title} className={s.frame} data-active={active === i} data-showcase={!!overview && active === i}
            onPointerEnter={event => { if (event.pointerType === "mouse") setActive(i); }}
            onFocus={event => { if (event.target.matches(":focus-visible")) setActive(i); }}>
            <button className={s.preview} onClick={() => { if (i === active) preview(i); else setActive(i); }}
              aria-label={`Preview ${title} — ${category}`}>
              <span className={s.still}>
                <Image src={image} alt="" fill sizes="(max-width: 760px) 90vw, 52vw" draggable={false} />
              </span>
              <span className={s.number}>
                0{i + 1}
                {overview && i === active && <span className={s.note}>{overview.caption}</span>}
              </span>
              <span className={s.spine}>{title}</span>
              <span className={s.caption}>
                <span className={s.category}>{category}</span>
                <span className={s.title}>{title}</span>
              </span>
              {!overview && <span className={s.expand}><ArrowUpRight /></span>}
            </button>
            {overview && i === active && <ProjectActions website={overview.website} preview={() => preview(i)} />}
          </div>
        ))}
      </div>
      <div className={s.controls}>
        <button onClick={() => step(-1)} aria-label="Previous featured project"><ArrowLeft size={19} /></button>
        <div className={s.timeline}>
          {projects.map(({ title, image, overview }, i) => (
            <button key={title} aria-label={`Select ${title}`} onClick={() => setActive(i)}
              aria-pressed={active === i}>
              <Image src={image} alt="" fill sizes="80px" className={overview ? s.thumbnail : undefined} />
            </button>
          ))}
        </div>
        <button onClick={() => step(1)} aria-label="Next featured project"><ArrowRight size={19} /></button>
      </div>
    </Reveal>
  );
}
