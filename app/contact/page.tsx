import { agencyCities, ContactDetails, Shell, Socials } from "@/components/agency/Shell";
import ContactForm from "@/components/agency/ContactForm";
import { options } from "@/components/agency/lead";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { directChat } from "@/components/agency/whatsapp";
import a from "@/components/agency/agency.module.css";
import s from "@/components/agency/contact.module.css";

export const metadata = {
  title: "Contact Us & Get a Quote | Beyond Framez",
  description: `Contact Beyond Framez in ${agencyCities}, India. Tell us about your project or request a quote.`,
};

export default async function ContactPage({ searchParams }: {
  searchParams: Promise<{ service?: string }>;
}) {
  const { service } = await searchParams;
  const initialService = options.find(item => item.id === service)?.title;

  return (
    <Shell enquiry={false}>
      <section className={s.contact}>
        <div className={a.wrap}>
          <div className={s.intro}>
            <div className={a.kicker}>Contact us</div>
            <h1>Let’s work<br />together<span>.</span></h1>
            <p>Ready to start your next project? Send us a message or get in touch with our team directly.</p>
            <div className={s.actions}>
              <a href={directChat} target="_blank" rel="noopener noreferrer" className={a.primary}>
                <MessageCircle size={19} /> Chat on WhatsApp
              </a>
              <Link href={initialService ? `/register?service=${service}` : "/register"}>Register your business <ArrowUpRight size={16} /></Link>
            </div>
          </div>
          <div className={s.panel}>
            <h2>Send us a message</h2>
            <ContactForm key={initialService} initialService={initialService} />
          </div>
          <div className={s.info}>
            <ContactDetails />
            <h2>Connect with us</h2>
            <Socials />
          </div>
        </div>
      </section>
    </Shell>
  );
}
