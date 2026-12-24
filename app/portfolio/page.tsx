import { Heading, PageIntro, Shell } from "@/components/agency/Shell";
import { Showreel } from "@/components/agency/Hero";
import Work from "@/components/agency/Work";
import s from "@/components/agency/agency.module.css";
import hero from "@/components/agency/hero.module.css";

export const metadata = {
  title: "Creative Portfolio | Beyond Framez",
  description: "Explore Beyond Framez projects across video production, motion graphics, branding, web design and digital marketing.",
};

export default function PortfolioPage() {
  return (
    <Shell>
      <PageIntro title={<>Experience the<br />future of visuals</>} image="/portfolio.webp" label="Portfolio">
        <p>Dive into our most impactful projects ranging from cinematic VFX to immersive digital experiences.</p>
        <div className={hero.actions}><Showreel /></div>
      </PageIntro>
      <section id="selected" className={`${s.wrap} ${s.block}`}>
        <Heading title="Selected work" label="Our masterpieces" />
        <Work />
      </section>
    </Shell>
  );
}
