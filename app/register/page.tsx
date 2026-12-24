import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, MessageCircle, Phone } from "lucide-react";
import { Logo } from "@/components/agency/Navigation";
import RegisterForm, { CopyRegistrationLink } from "@/components/agency/RegisterForm";
import { directChat, phoneLabel, secondaryPhone, secondaryLabel } from "@/components/agency/whatsapp";
import { options } from "@/components/agency/lead";
import a from "@/components/agency/agency.module.css";
import s from "@/components/agency/lead.module.css";

const title = "Register Your Business | Beyond Framez";
const description = "Share your business goals, choose creative and digital services, and send a project enquiry to Beyond Framez.";
const url = "https://www.beyondframez.com/register";
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, siteName: "Beyond Framez", type: "website",
    images: ["https://www.beyondframez.com/agency/lens.webp"] },
};

export default async function RegisterPage({ searchParams }: {
  searchParams: Promise<{ service?: string }>;
}) {
  const { service } = await searchParams;
  const initialService = options.find(item => item.id === service)?.title;
  return (
    <div className={a.site}>
      <div className={s.register}>
        <a className={a.skip} href="#main">Skip to registration</a>
        <header className={s.bar}><Logo /><CopyRegistrationLink /></header>
        <main id="main"><RegisterForm key={initialService} initialService={initialService} /></main>
        <footer className={s.bar}>
          <Link href="/">Beyond Framez <ArrowUpRight size={15} /></Link>
          <div className={s.phones}>
            <a href={directChat} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${phoneLabel}`}>
              <MessageCircle size={16} /> {phoneLabel}
            </a>
            <a href={`tel:+${secondaryPhone}`} aria-label={`Call ${secondaryLabel}`}>
              <Phone size={16} /> {secondaryLabel}
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
