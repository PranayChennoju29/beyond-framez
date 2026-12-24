"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import Filmstrip from "./Filmstrip";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Globe2, LayoutGrid, Maximize2, Minus, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { Reveal } from "./motion";
import a from "./agency.module.css";
import s from "./work.module.css";

const ProjectGlobe = dynamic(() => import("./ProjectGlobe"), {
  loading: () => <div className={s.loading} aria-label="Loading globe" />,
});

const works = [
  { title: "Product Reel", category: "Video Production", image: "/Video_Production.jpg" },
  { title: "Creative Ad", category: "Paid Ads", image: "/creative_ads.png" },
  { title: "Brand Campaign", category: "Branding", image: "/Brand_Campaign.jpg" },
  { title: "Social Media Marketing", category: "Content", image: "/social_media.png" },
  { title: "Website Launch", category: "Web Design", image: "/website.png" },
  { title: "Motion Visual", category: "Motion Graphics", image: "/graphics.png" },
];
const portfolio = [
  { title: "Ethereal Echoes", category: "Video Production", image: "/sample.png" },
  ...works,
];
const categories = ["All", "Video Production", "Motion Graphics", "VFX & Compositing", "Interactive Experiences", "Branding", "Digital Marketing"];

export type GalleryProps = {
  projects: typeof works;
  preview: (index: number) => void;
};

export default function Work({ featured = false }: { featured?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [globe, setGlobe] = useState(true);
  const [stopped, setStopped] = useState<boolean | null>(null);
  const [filter, setFilter] = useState("All");
  const [index, setIndex] = useState<number | null>(null);
  const modal = useRef<HTMLDialogElement>(null);

  const projects = featured ? works : portfolio.filter(({ category }) => {
    if (filter === "Interactive Experiences") return category === "Web Design";
    if (filter === "Digital Marketing") return category === "Paid Ads" || category === "Content";
    return filter === "All" || category === filter;
  });
  const current = index === null ? null : projects[index];
  const step = (by: number) => setIndex(i => ((i ?? 0) + by + projects.length) % projects.length);
  function preview(i: number) {
    setIndex(i);
    modal.current?.showModal();
  }

  return (
    <>
      {!featured && (
        <div className={s.toolbar}>
          <div className={s.filters} role="group" aria-label="Filter portfolio">
            {categories.map(label => (
              <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
                {label}
              </button>
            ))}
          </div>
          <label className={s.select}>
            <select aria-label="Filter portfolio" value={filter} onChange={e => setFilter(e.target.value)}>
              {categories.map(label => (
                <option key={label} value={label}>{label === "All" ? "All categories" : label}</option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden />
          </label>
          <div className={s.views} role="group" aria-label="Gallery view">
            <button aria-label="Globe view" aria-pressed={globe} onClick={() => setGlobe(true)}>
              <Globe2 size={18} /> <span>Globe</span>
            </button>
            <button aria-label="Grid view" aria-pressed={!globe} onClick={() => setGlobe(false)}>
              <LayoutGrid size={17} /> <span>Grid</span>
            </button>
          </div>
        </div>
      )}
      {featured && !expanded ? (
        <Filmstrip projects={projects} preview={preview} />
      ) : !featured && globe && projects.length > 0 ? (
        <ProjectGlobe key={filter} projects={projects} preview={preview} viewing={current !== null}
          stopped={stopped} setStopped={setStopped} />
      ) : (
        <div className={s.gallery} key={filter}>
          {projects.map(({ title, image, category }, i) => (
            <Reveal key={title} className={s.project} order={i % 2}>
              <button aria-label={`Preview ${title} — ${category}`} onClick={() => preview(i)}>
                <span className={s.photo}>
                  <Image src={image} alt={title} fill sizes="(max-width: 760px) 100vw, 48vw" />
                  <span><Maximize2 size={20} /></span>
                </span>
                <span className={s.name}>{title}<ArrowUpRight size={22} /></span>
                <span className={s.category}>{category}</span>
              </button>
            </Reveal>
          ))}
        </div>
      )}
      {!projects.length && (
        <div className={s.empty} role="status">
          <p>No projects are listed under {filter} yet.</p>
          <button className={a.outline} onClick={() => setFilter("All")}>Show all projects</button>
        </div>
      )}
      {featured && (
        <div className={s.more}>
          <button className={a.outline} aria-expanded={expanded}
            onClick={() => {
              setExpanded(!expanded);
              requestAnimationFrame(() => document.getElementById("featured")?.scrollIntoView());
            }}>
            {expanded ? <>Show Less <Minus size={17} /></> : <>View All <Plus size={17} /></>}
          </button>
          <Link href="/portfolio#selected">Explore portfolio <ArrowUpRight size={17} /></Link>
        </div>
      )}
      <dialog className={s.modal} ref={modal} aria-label="Project preview" onClose={() => setIndex(null)}
        onClick={event => { if (event.target === event.currentTarget) modal.current?.close(); }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") step(-1);
          if (event.key === "ArrowRight") step(1);
        }}>
        <button className={s.close} onClick={() => modal.current?.close()} aria-label="Close preview"><X /></button>
        {current && (
          <div className={s.lightbox}>
            <div className={s.art}><Image key={current.image} src={current.image} alt={current.title} fill sizes="90vw" /></div>
            <div className={s.info}>
              <div aria-live="polite"><h3>{current.title}</h3><p>{current.category}</p></div>
              {projects.length > 1 && <>
                <button onClick={() => step(-1)} aria-label="Previous project"><ArrowLeft size={18} /></button>
                <button onClick={() => step(1)} aria-label="Next project"><ArrowRight size={18} /></button>
              </>}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
