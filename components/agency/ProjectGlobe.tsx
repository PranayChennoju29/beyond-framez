"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, MoveHorizontal, Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { drawEarth } from "./earth";
import type { GalleryProps } from "./Work";
import s from "./globe.module.css";

const turn = Math.PI * 2;
const preference = "(prefers-reduced-motion: reduce)";
function subscribe(callback: () => void) {
  const query = window.matchMedia(preference);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

type GlobeProps = GalleryProps & {
  viewing: boolean;
  stopped: boolean | null;
  setStopped: (value: boolean) => void;
};

export default function ProjectGlobe({ projects, preview, viewing, stopped, setStopped }: GlobeProps) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const orbit = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const target = useRef<number | null>(null);
  const drag = useRef<{ x: number; start: number; pointer: number } | null>(null);
  const moved = useRef(false);
  const redraw = useRef(() => {});
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(preference).matches, () => true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = stopped ?? reduced;
  const spinning = !viewing && !paused && !hovered && !focused;
  const count = projects.length;

  useEffect(() => {
    const root = stage.current;
    const earth = canvas.current;
    const cards = orbit.current;
    if (!root || !earth || !cards) return;
    const ctx = earth.getContext("2d");
    const frames = Array.from(cards.children) as HTMLElement[];
    let width = 0, height = 0, frame = 0, previous = 0;
    let visible = false;

    function paint() {
      if (ctx) drawEarth(ctx, angle.current - .8);
      const compact = width < 660;
      const rx = width * (compact ? .36 : .37);
      const ry = height * .345;
      frames.forEach((node, i) => {
        const theta = count === 1 ? 0 : angle.current + turn * i / count;
        const depth = Math.cos(theta);
        // Spread the front and back cards further apart on a narrow orbit.
        const x = Math.sin(theta) * rx * (compact ? 1 + .18 * depth * depth : 1);
        const y = depth * ry - x * (compact ? .035 : .09);
        const scale = 1 - (1 - depth) * (compact ? .105 : .136);
        node.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale})`;
        node.style.zIndex = String(Math.round(100 + 90 * depth));
        node.style.opacity = String(.94 + .06 * depth);
      });
    }

    function schedule() {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
    }

    function tick(now: number) {
      frame = 0;
      const elapsed = Math.min(60, now - previous);
      if (elapsed < 30) { schedule(); return; }
      previous = now;
      if (target.current !== null) {
        const delta = target.current - angle.current;
        angle.current += delta * (1 - Math.exp(-elapsed / 135));
        if (Math.abs(delta) < .002) {
          angle.current = target.current;
          target.current = null;
        }
      } else if (spinning && !drag.current) {
        angle.current += elapsed * .00014;
      }
      paint();
      if ((spinning && !drag.current) || target.current !== null) schedule();
    }

    redraw.current = schedule;
    const size = new ResizeObserver(() => {
      width = root.clientWidth;
      height = root.clientHeight;
      const resolution = Math.round(earth.clientWidth * Math.min(devicePixelRatio, 2));
      earth.width = earth.height = resolution;
      if (resolution) paint();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else { cancelAnimationFrame(frame); frame = 0; }
    });
    size.observe(root);
    visibility.observe(root);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      size.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      cancelAnimationFrame(frame);
    };
  }, [count, spinning]);

  function rotate(direction: number) {
    const destination = (target.current ?? angle.current) + direction * turn / count;
    if (reduced) angle.current = destination;
    else target.current = destination;
    redraw.current();
  }

  return (
    <div className={s.globe} role="group" aria-label="Project globe"
      onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          rotate(event.key === "ArrowLeft" ? 1 : -1);
        }
      }}>
      <div className={s.stage} ref={stage}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          target.current = null;
          moved.current = false;
          drag.current = { x: event.clientX, start: angle.current, pointer: event.pointerId };
        }}
        onPointerMove={event => {
          const gesture = drag.current;
          if (!gesture || gesture.pointer !== event.pointerId) return;
          const dx = event.clientX - gesture.x;
          if (!moved.current && Math.abs(dx) < 5) return;
          moved.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          angle.current = gesture.start + dx * 5 / event.currentTarget.clientWidth;
          redraw.current();
        }}
        onPointerUp={event => {
          if (drag.current?.pointer !== event.pointerId) return;
          drag.current = null;
          redraw.current();
        }}
        onPointerCancel={() => { drag.current = null; redraw.current(); }}
        onPointerLeave={() => { if (!moved.current) { drag.current = null; redraw.current(); } }}>
        <div className={s.planet} aria-hidden>
          <canvas ref={canvas} />
        </div>
        <div className={s.track} aria-hidden />
        <div ref={orbit} className={s.orbit}>
          {projects.map(({ title, category, image, overview }, i) => (
            <button key={title} className={s.project} aria-label={`Preview ${title} — ${category}`}
              onPointerEnter={e => { if (e.pointerType === "mouse") setHovered(true); }}
              onPointerLeave={() => setHovered(false)}
              onFocus={e => setFocused(e.currentTarget.matches(":focus-visible"))}
              onBlur={() => setFocused(false)}
              onClick={e => { if (!moved.current || e.detail === 0) preview(i); }}>
              <span className={s.card} data-showcase={!!overview}>
                <Image draggable={false} src={image} alt="" fill sizes="(max-width: 760px) 40vw, 22vw" />
                <span>{title}<ArrowUpRight size={16} /></span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className={s.controls}>
        {count > 1 && <button aria-label="Rotate left" onClick={() => rotate(1)}><ArrowLeft size={18} /></button>}
        <button onClick={() => setStopped(!paused)} aria-label={paused ? "Play rotation" : "Pause rotation"}>
          {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
        </button>
        {count > 1 && <button aria-label="Rotate right" onClick={() => rotate(-1)}><ArrowRight size={18} /></button>}
        <span><MoveHorizontal size={18} /> Drag to rotate</span>
      </div>
    </div>
  );
}
