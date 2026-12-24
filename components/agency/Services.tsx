"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Heart, MessageCircle, Minus, Monitor, Plus, Send, Smartphone } from "lucide-react";
import { Reveal } from "./motion";
import { services } from "./offerings";
import a from "./agency.module.css";
import s from "./services.module.css";

type ServiceId = typeof services[number]["id"];

function Production({ playing }: { playing?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const film = video.current;
    if (!film) return;
    const play = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      film.play().catch(() => {});
    };
    const stop = () => film.pause();
    if (playing !== undefined) {
      if (!playing) return;
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) play();
        else stop();
      });
      observer.observe(film);
      return () => { observer.disconnect(); stop(); };
    }
    const control = film.closest("a");
    if (!control) return;
    control.addEventListener("mouseenter", play);
    control.addEventListener("focus", play);
    control.addEventListener("mouseleave", stop);
    control.addEventListener("blur", stop);
    return () => {
      stop();
      control.removeEventListener("mouseenter", play);
      control.removeEventListener("focus", play);
      control.removeEventListener("mouseleave", stop);
      control.removeEventListener("blur", stop);
    };
  }, [playing]);

  return (
    <div className={s.film}>
      <video ref={video} muted playsInline loop preload="none" poster="/agency/lens.webp" src="/agency/showreel.mp4" />
      <span>REC</span><i />
    </div>
  );
}

function Visual({ id, playing }: { id: ServiceId; playing?: boolean }) {
  switch (id) {
    case "production": return <Production playing={playing} />;
    case "web": return (
      <div className={s.browser}>
        <span>● ● ●</span>
        <div><b>Beyond.</b><i /></div>
        <aside><i /></aside>
      </div>
    );
    case "editing": return (
      <div className={s.edit}>
        <div><Image src="/Hero.png" alt="" fill sizes="480px" />
          <Image src="/Hero.png" alt="" fill sizes="480px" /></div>
        <span /><span /><span /><i />
      </div>
    );
    case "motion": return (
      <div className={s.motion}>
        {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}
      </div>
    );
    case "marketing": return (
      <div className={s.social}>
        <div><Image src="/social_media.png" alt="" fill sizes="200px" /><Heart /><MessageCircle /><Send /></div>
        <aside>{[28,39,64,48,72,90,76,100].map((height,i) =>
          <i key={i} style={{ height: height + "%", "--i": i } as CSSProperties} />)}
        </aside>
      </div>
    );
    case "branding": return (
      <div className={s.brand}>
        <b>Aa</b>
        <div><i /><i /><i /></div>
      </div>
    );
    case "reels": return (
      <div className={s.reels}>
        {["/Paid_Ads.jpg", "/creative_ads.png", "/social_media.png"].map(src =>
          <div key={src}><Image src={src} alt="" sizes="220px" fill /><i /></div>)}
      </div>
    );
    case "hospitality": return (
      <div className={s.panorama}>
        <Image src="/portfolio.webp" alt="" fill sizes="650px" />
        <i /><i />
      </div>
    );
  }
}

function Preview({ id }: { id: ServiceId }) {
  const [playing, setPlaying] = useState(true);
  const [device, setDevice] = useState<"desktop" | "phone">();
  const [position, setPosition] = useState<number>();

  return (
    <div className={s.demo} data-playing={playing} data-device={device}>
      <div aria-hidden className={s.scene} data-manual={position !== undefined} style={position === undefined ? undefined :
        { "--split": position + "%" } as CSSProperties}>
        <Visual id={id} playing={playing} />
      </div>
      {id === "web" && (
        <div className={s.devices} role="group" aria-label="Device preview">
          {(["desktop","phone"] as const).map(screen => (
            <button key={screen} aria-label={screen === "desktop" ? "Desktop preview" : "Phone preview"}
              aria-pressed={device === screen} onClick={() => { setDevice(screen); setPlaying(false); }}>
              {screen === "desktop" ? <Monitor size={16} /> : <Smartphone size={16} />}
            </button>
          ))}
        </div>
      )}
      {id === "editing" && (
        <label className={s.range}>
          <span>Compare</span>
          <input type="range" min={0} max={100} value={position ?? 50}
            aria-label="Compare original and color graded footage"
            onChange={event => { setPosition(event.target.valueAsNumber); setPlaying(false); }} />
        </label>
      )}
      <button className={s.hint} onClick={() => {
        setDevice(undefined);
        setPosition(undefined);
        setPlaying(!playing);
      }}>
        {playing ? "Pause" : "Play"} preview
      </button>
    </div>
  );
}

export function Capabilities() {
  return (
    <div className={s.cards}>
      {services.slice(0,6).map(({ id, title, intro }, i) => (
        <Reveal key={id} order={i % 2}>
          <Link href={`/services#${id}`} className={s.card}>
            <div className={s.demo} aria-hidden><Visual id={id} /></div>
            <div className={s.caption}>
              <h3>{title} <ArrowUpRight size={24} /></h3>
              <p>{intro}</p>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}

export function ServiceExplorer() {
  const [current, setCurrent] = useState<ServiceId | null>("web");
  const explorer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function readHash() {
      const match = services.find(({ id }) => "#" + id === window.location.hash);
      if (match) setCurrent(match.id);
    }
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  // Re-align the fragment after the previous panel has collapsed.
  useEffect(() => {
    if (current && window.location.hash === "#" + current) {
      explorer.current?.querySelector("#" + current)?.scrollIntoView();
    }
  }, [current]);

  return (
    <div className={s.explorer} ref={explorer}>
      {services.map(({ id, title, detail, intro }, i) => {
        const active = current === id;
        return (
          <article key={id} id={id} className={s.row}>
            <h3><button aria-expanded={active} aria-controls={`panel-${id}`} onClick={() => {
              setCurrent(active ? null : id);
              window.history.replaceState(null, "", active ? location.pathname : "#" + id);
            }}>
              <span>0{i + 1}</span>{title}
              {active ? <Minus /> : <Plus />}
            </button></h3>
            <div id={`panel-${id}`} hidden={!active}>
              <div className={s.panel}>
                <div>
                  <h4>{intro}</h4>
                  <p>{detail}</p>
                  <Link href={`/contact?service=${id}`} className={a.outline}>
                    Get a Quote <ArrowUpRight size={17} />
                  </Link>
                </div>
                {active && <Preview id={id} />}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
