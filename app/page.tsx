import Link from "next/link";
import { ArrowUpRight, BarChart3, Rocket, Target, Users } from "lucide-react";
import Hero from "@/components/agency/Hero";
import Clients from "@/components/agency/Clients";
import { agencyCities, Heading, Shell } from "@/components/agency/Shell";
import { Reveal } from "@/components/agency/motion";
import { Capabilities } from "@/components/agency/Services";
import Work from "@/components/agency/Work";
import s from "@/components/agency/agency.module.css";

export const metadata = {
  title: "Beyond Framez | Creative & Digital Marketing Agency",
  description: `Beyond Framez serves ${agencyCities}, India with video production, VFX, branding, digital marketing, website and app development.`,
};

const strengths = [
  { title: "Strategy First", text: "Every project starts with clarity, research, and a plan.", icon: Target },
  { title: "Creative That Converts", text: "We blend creativity with performance to turn attention into action.", icon: Rocket },
  { title: "Built for Brands", text: "From startups to growing businesses, we design for long-term brand value.", icon: Users },
  { title: "Results You Can Measure", text: "Transparent metrics, clear insights, and growth you can track.", icon: BarChart3 },
];

export default function Home() {
  return (
    <Shell>
      <Hero />
      <Clients />
      <section id="capabilities" className={`${s.wrap} ${s.block}`}>
        <Heading label="What we do" title="Our capabilities">
          <Link href="/services" className={s.outline}>Our Services <ArrowUpRight size={17} /></Link>
        </Heading>
        <Capabilities />
      </section>
      <section id="featured" className={s.divider}>
        <div className={`${s.wrap} ${s.block}`}>
          <Heading label="Portfolio" title="Featured works">
            <p>A selection of our recent work across branding, video, and digital.</p>
          </Heading>
          <Work featured />
        </div>
      </section>
      <section className={`${s.wrap} ${s.block}`}>
        <Heading label="The studio" title={<>Why partner with<br />Beyond Framez</>}>
          <p>We’re a growth partner focused on strategy, execution, and real results.</p>
        </Heading>
        <div className={s.strengths}>
          {strengths.map(({ title, text, icon: Icon }, i) => (
            <Reveal key={title} order={i}>
              <Icon size={25} strokeWidth={1.6} />
              <h3>{title}</h3><p>{text}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </Shell>
  );
}
