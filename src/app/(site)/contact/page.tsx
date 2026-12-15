import type { Metadata } from "next";
import { ContactForm } from "@/components/forms/ContactForm";
import { LEGAL } from "@/lib/legal";
import { currentUser } from "@/server/auth";

export const metadata: Metadata = { title: "Contact" };

export default async function Page({ searchParams }: { searchParams: Promise<{ sujet?: string }> }) {
  const [u, { sujet }] = await Promise.all([currentUser(), searchParams]);
  return (
    <div className="container">
      <header className="page-head">
        <h1>Contact</h1>
        <p>Une question, une demande sur tes données, un contenu à signaler ? Écris ici, on lit tout.</p>
      </header>
      <div style={{ maxWidth: 620, marginTop: "var(--s-6)" }}>
        <ContactForm email={u?.email} topic={sujet} />
        {LEGAL.contactEmail && <p className="small muted" style={{ marginTop: "var(--s-5)" }}>Par e-mail : <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a></p>}
      </div>
    </div>
  );
}
