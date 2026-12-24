import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Award, Cpu, Film, Globe, GraduationCap, Monitor, Palette, PenTool, ShieldCheck, Smartphone, Zap } from "lucide-react";
import { Heading, PageIntro, Shell } from "@/components/agency/Shell";
import { Reveal } from "@/components/agency/motion";
import a from "@/components/agency/agency.module.css";
import s from "@/components/agency/about.module.css";

export const metadata = {
  title: "About Our Creative Studio | Beyond Framez",
  description: "Meet the Beyond Framez team and learn about our approach to visual storytelling, VFX, motion design and digital development.",
};

const values = [
  ["Innovation", "We explore new technologies and creative techniques to tell stories in fresh ways."],
  ["Creativity", "We bring imaginative design and artistic expression to every project."],
  ["Excellence", "We hold our VFX and motion graphics to high standards of quality and precision."],
  ["Collaboration", "We work closely with our clients and each other to bring a shared vision to life."],
  ["Integrity", "We value transparency, honesty and ethical practices in every business interaction."],
  ["Impact", "We create meaningful visual content that stays with audiences."],
];

const team = [
  ["Praneeth Chennoju", "Visual Graphics Designer", "/praneeth.jpeg"],
  ["Rishi Renukuntla", "Visual Graphics Designer", "/rishii.jpeg"],
  ["Pranay Chennoju", "Software Engineer", "/pranayy.jpeg"],
  ["Banavath Narahari", "Visual Graphics Designer", "/agency/banavath-narahari.jpeg", s.headshot],
];

const credentials = [
  { icon: ShieldCheck, title: "Certified VFX Specialist", text: "Recognized for advanced expertise in visual effects production and compositing techniques." },
  { icon: Award, title: "Motion Graphics Innovator Award 2024", text: "Awarded for pioneering contributions to interactive motion graphics experiences." },
  { icon: GraduationCap, title: "Advanced Digital Cinematography", text: "Mastery in digital cinematography, advanced camera techniques, and post-production workflows." },
];

const technology = [
  { icon: Monitor, title: "Advanced Compositing", text: "Industry-leading compositing software for seamless visual integration." },
  { icon: Zap, title: "Real-Time VFX", text: "Visual effects optimized for real-time rendering environments." },
  { icon: Cpu, title: "Generative AI Tools", text: "AI for rapid prototyping, content generation, and creative augmentation." },
  { icon: Palette, title: "Color Grading Suites", text: "Precision color work to create a cinematic look and shape the emotional impact of a scene." },
  { icon: Film, title: "Virtual Production", text: "Virtual sets and extended reality for immersive filmmaking experiences." },
  { icon: PenTool, title: "Concept Art & Storyboarding", text: "Visualizing ideas from initial sketches to detailed production-ready storyboards." },
  { icon: Globe, title: "Website Development", text: "High-performance, responsive websites that elevate brand presence and drive conversions." },
  { icon: Smartphone, title: "App Development", text: "Scalable, intuitive mobile applications for iOS and Android." },
];

export default function AboutPage() {
  return (
    <Shell>
      <PageIntro label="About us" title={<>Beyond<br />the frame</>} image="/team_working.webp">
        <p>Beyond Framez is a creative studio driven by vision and precision. We blend VFX, motion design, and digital storytelling to create immersive brand experiences.</p>
        <Link href="/services" className={a.outline}>Our Services <ArrowUpRight size={17} /></Link>
      </PageIntro>
      <section className={`${a.wrap} ${a.block}`}>
        <div className={s.vision}>
          <Heading label="Our vision & values" title="Crafting stories that move the world" />
          <Reveal>
            <p>At Beyond Framez, we transform imagination into reality. Our mission is to push the boundaries of visual storytelling through cutting-edge VFX and motion graphics, creating work that captivates audiences and elevates brands globally.</p>
          </Reveal>
        </div>
        <div className={s.values}>
          {values.map(([name, description], i) => (
            <Reveal key={name} order={i % 3}>
              <h3><span>0{i + 1}</span>{name}</h3>
              <p>{description}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section id="team" className={a.divider}>
        <div className={`${a.wrap} ${a.block}`}>
          <Heading label="Our team" title="Meet the visionaries" />
          <div className={s.team}>
            {team.map(([name, role, src, portraitClass], i) => (
              <Reveal key={name} order={i}>
                <div className={s.portrait}>
                  <Image src={src} alt={name} fill className={portraitClass}
                    sizes="(max-width: 620px) 90vw, (max-width: 960px) 44vw, (max-width: 1760px) 21vw, 360px" />
                </div>
                <h3>{name}</h3><p>{role}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className={`${a.wrap} ${a.block}`}>
        <Heading label="Awards & certifications" title="VFX-certified excellence" />
        <div className={s.credentials}>
          {credentials.map(({ title, text, icon: Icon }, i) => (
            <Reveal key={title} order={i}>
              <Icon size={34} strokeWidth={1.4} />
              <div><h3>{title}</h3><span>Creative Multimedia</span></div>
              <p>{text}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section className={s.tools}>
        <Image src="/about-hero.png" alt="" fill sizes="100vw" />
        <div className={`${a.wrap} ${a.block}`}>
          <Heading label="Technology & tools" title="Our digital arsenal" />
          <div className={`${a.strengths} ${s.stack}`}>
            {technology.map(({ title, text, icon: Icon }, i) => (
              <Reveal key={title} order={i % 4}>
                <Icon size={26} strokeWidth={1.5} />
                <h3>{title}</h3><p>{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  );
}
