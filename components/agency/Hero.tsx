"use client";

import { ArrowDown, ArrowLeft, ArrowRight, Play, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import { ProjectLink } from "./motion";
import a from "./agency.module.css";
import s from "./hero.module.css";

const scenes = [
  { word: "Expectation", src: "/agency/frame.webp" },
  { word: "Marketing", src: "/agency/lens.webp" },
  { word: "Growth", src: "/agency/rise.webp" },
];

export function Showreel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  return (
    <>
      <button className={s.watch} onClick={() => {
        dialog.current?.showModal();
        video.current?.play().catch(() => { /* Native controls remain available. */ });
      }}>
        <span><Play size={16} fill="currentColor" /></span>Watch Showreel
      </button>
      <dialog ref={dialog} className={s.reel} aria-label="Beyond Framez studio reel"
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
        onClose={() => { if (video.current) { video.current.pause(); video.current.currentTime = 0; } }}>
        <div>
          <div className={s.reelBar}>
            <span>Beyond Framez &nbsp; / &nbsp; Studio reel</span>
            <button onClick={() => dialog.current?.close()} aria-label="Close showreel"><X /></button>
          </div>
          <video ref={video} src="/agency/showreel.mp4" controls playsInline preload="none"
            aria-label="Silent montage of video production, editing, motion graphics, branding, web and app development, and digital marketing" />
        </div>
      </dialog>
    </>
  );
}

export default function Hero() {
  const [scene, setScene] = useState(0);
  const start = useRef<number | null>(null);
  const step = (direction: number) => setScene(i => (i + scenes.length + direction) % scenes.length);

  function pan(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = event.currentTarget;
    const box = hero.getBoundingClientRect();
    hero.style.setProperty("--pan-x", `${(event.clientX / box.width - .5) * -17}px`);
    hero.style.setProperty("--pan-y", `${((event.clientY - box.top) / box.height - .5) * -12}px`);
  }

  return (
    <section className={s.hero} aria-label="Beyond Framez" aria-roledescription="carousel"
      onPointerMove={pan}
      onTouchStart={event => { start.current = event.touches[0].clientX; }}
      onTouchEnd={event => {
        if (start.current === null) return;
        const delta = start.current - event.changedTouches[0].clientX;
        if (Math.abs(delta) > 58) step(Math.sign(delta));
        start.current = null;
      }}>
      <div className={s.art} aria-hidden>
        {scenes.map(({ src }, index) => (
          <Image key={src} src={src} className={scene === index ? s.active : undefined}
            alt="" fill unoptimized preload={index === 0} fetchPriority={index === 0 ? "high" : "low"} />
        ))}
      </div>
      <div className={`${a.wrap} ${s.copy}`}>
        <div className={a.kicker}>Digital &amp; Creative Agency</div>
        <h1 aria-live="polite" aria-atomic="true">
          <span><b>Beyond</b></span>{" "}
          <span><b key={scene}>{scenes[scene].word}<i>.</i></b></span>
        </h1>
        <p>Beyond Framez is a passion-led creative studio turning bold ideas into visuals that move people and drive results.</p>
        <div className={s.actions}><ProjectLink /><Showreel /></div>
      </div>
      <div className={`${a.wrap} ${s.rail}`}>
        <a href="#clients"><ArrowDown size={17} />Scroll to explore</a>
        <div className={s.controls} onKeyDown={e => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}>
          <div className={s.index} aria-hidden>
            0{scene + 1}<span><i style={{ transform: `translateX(${scene * 100}%)` }} /></span><b>03</b>
          </div>
          <button onClick={() => step(-1)} aria-label="Previous slide"><ArrowLeft size={19} /></button>
          <button onClick={() => step(1)} aria-label="Next slide"><ArrowRight size={19} /></button>
        </div>
      </div>
    </section>
  );
}
