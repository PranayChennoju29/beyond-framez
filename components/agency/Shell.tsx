import Link from "next/link";
import Image from "next/image";
import { ArrowUp, Instagram, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { Navigation, Logo } from "./Navigation";
import { ProjectLink, Reveal } from "./motion";
import { links } from "./links";
import { number, phoneLabel, secondaryPhone, secondaryLabel } from "./whatsapp";
import ChatLauncher from "./ChatLauncher";
import s from "./agency.module.css";

export const agencyCities = "Warangal, Hyderabad and Nizambadh";

export function ContactDetails() {
  return (
    <address className={s.details}>
      <a href="mailto:beyondframez2801@gmail.com"><Mail />beyondframez2801@gmail.com</a>
      <div>
        <Phone aria-hidden />
        <div className={s.numbers}>
          <a href={`tel:+${number}`}>{phoneLabel}</a>
          <a href={`tel:+${secondaryPhone}`}>{secondaryLabel}</a>
        </div>
      </div>
      <div><MapPin aria-hidden /><span>{agencyCities}, India</span></div>
    </address>
  );
}

export function Socials() {
  return (
    <div className={s.socials}>
      <a href="https://www.instagram.com/beyondframez.co?igsh=MTg2bHpucHo1c3Q3YQ=="
        target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={18} /></a>
      <a href="https://www.linkedin.com/company/beyond-framez"
        target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Linkedin size={18} /></a>
    </div>
  );
}

function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.wrap}>
        <div className={s.footerGrid}>
          <div>
            <Logo />
            <p>Crafting cinematic digital experiences through VFX, motion graphics, website &amp; app development that captivate and convert.</p>
            <Socials />
          </div>
          <div><h2>Company</h2>
            {links.map(([url, title]) => <Link href={url} key={url}>{title}</Link>)}
            <Link href="/register">Register your business</Link>
          </div>
          <div><h2>Services</h2>
            <a href="/services#production">Video Production</a>
            <a href="/services#editing">Video Editing</a>
            <a href="/services#motion">VFX &amp; Motion Graphics</a>
            <a href="/services#branding">Branding</a>
            <a href="/services#web">Website &amp; App Development</a>
            <a href="/services#marketing">Digital Marketing</a>
          </div>
          <div><h2>Contact</h2><ContactDetails /></div>
        </div>
        <div className={s.copyright}>
          © {new Date().getFullYear()} Beyond Framez. All rights reserved.
          <a href="#top">Back to top <ArrowUp size={15} aria-hidden /></a>
        </div>
      </div>
    </footer>
  );
}

export function Shell({ children, enquiry = true, chat = true }: {
  children: ReactNode; enquiry?: boolean; chat?: boolean;
}) {
  return (
    <div id="top" className={s.site}>
      <a className={s.skip} href="#main">Skip to content</a>
      <Navigation />
      <main id="main">
        {children}
        {enquiry && (
          <section className={s.enquiry}>
            <Image src="/agency/rise.webp" alt="" fill sizes="100vw" unoptimized />
            <Reveal className={s.wrap}>
              <span className={s.kicker}>Project enquiries</span>
              <h2>Ready to transform your digital presence<span>?</span></h2>
              <p>Let’s collaborate to create impactful visuals, powerful campaigns, and meaningful brand experiences.</p>
              <ProjectLink />
            </Reveal>
          </section>
        )}
      </main>
      <Footer />
      {chat && <ChatLauncher />}
    </div>
  );
}

export function Heading({label, title, children}: {label: string; title: ReactNode; children?: ReactNode}) {
  return (
    <Reveal className={s.heading}>
      <div><span className={s.kicker}>{label}</span><h2>{title}<span>.</span></h2></div>
      {children}
    </Reveal>
  );
}

export function PageIntro({ title, label, image, children }: {
  title: ReactNode; label: string; image: string; children: ReactNode;
}) {
  return (
    <section className={s.intro}>
      <Image src={image} alt="" fill sizes="100vw" preload unoptimized={image.startsWith("/agency/")} />
      <div className={s.wrap}>
        <div className={s.kicker}>{label}</div>
        <h1>{title}<span>.</span></h1>
        {children}
      </div>
    </section>
  );
}
