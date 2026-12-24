import { PageIntro, Shell, Heading } from "@/components/agency/Shell";
import { ServiceExplorer } from "@/components/agency/Services";
import { Reveal } from "@/components/agency/motion";
import s from "@/components/agency/agency.module.css";
import styles from "@/components/agency/services.module.css";

export const metadata = {
  title: "Creative & Digital Services | Beyond Framez",
  description: "Explore Beyond Framez services including cinematography, post-production, motion graphics, VFX, marketing, brand design, website and app development.",
};

export default function ServicesPage() {
  return (
    <Shell>
      <PageIntro label="What we do" image="/agency/lens.webp" title="Our services">
        <p>We craft cinematic visuals, powerful brands, and high-performance digital platforms that elevate businesses.</p>
      </PageIntro>
      <section className={`${s.block} ${s.wrap}`}>
        <Heading title="Our expertise" label="Explore our services" />
        <ServiceExplorer />
      </section>
      <section className={`${s.wrap} ${styles.numbers}`}>
        <Heading label="The studio" title="Why choose Beyond Framez" />
        <div className={s.strengths}>
          {[
            ["10+", "Projects Delivered"], ["10+", "Brands Collaborated"],
            ["2+", "Years Experience"], ["100%", "Client Satisfaction"],
          ].map(([number, label], i) => (
            <Reveal key={label} order={i}><strong>{number}</strong><p>{label}</p></Reveal>
          ))}
        </div>
      </section>
    </Shell>
  );
}
