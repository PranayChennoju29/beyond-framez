import { ArrowUpRight, Maximize2 } from "lucide-react";
import type { Project } from "./projects";
import a from "./agency.module.css";
import s from "./work.module.css";

function VisitWebsite({ website, primary = false }: { website: string; primary?: boolean }) {
  return (
    <a className={primary ? a.primary : a.outline} href={website} target="_blank" rel="noopener noreferrer">
      Visit Website <ArrowUpRight size={17} aria-hidden />
    </a>
  );
}

export function ProjectActions({ website, preview }: { website: string; preview: () => void }) {
  return (
    <div className={s.actions}>
      <button className={a.primary} onClick={preview} aria-haspopup="dialog">
        View Project <Maximize2 size={15} aria-hidden />
      </button>
      <VisitWebsite website={website} />
    </div>
  );
}

export function ProjectDetails({ overview }: { overview: NonNullable<Project["overview"]> }) {
  return (
    <div className={s.details}>
      <div className={a.kicker}>Project overview</div>
      <h4>{overview.subtitle}</h4>
      <p>{overview.description}</p>
      <VisitWebsite website={overview.website} primary />
      <h5>Key features</h5>
      <ul>{overview.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
      <h5>Technology stack</h5>
      <p>{overview.stack.join(" · ")}</p>
    </div>
  );
}
