import PageShell, { PageTitle } from "@/components/PageShell";

// The same plain layout for the privacy policy and the terms.
export default function LegalPage({ center, title, intro, children }) {
  return (
    <PageShell center={center}>
      <PageTitle title={title}>{intro}</PageTitle>
      <div className="max-w-[720px] flex flex-col gap-6 font-bold text-[15px] leading-[1.55]">{children}</div>
    </PageShell>
  );
}

export function Section({ title, children }) {
  return (
    <section>
      <h2 className="font-accent text-xl uppercase mb-2">{title}</h2>
      <div className="flex flex-col gap-2 font-normal">{children}</div>
    </section>
  );
}

// Where to write to. Set NEXT_PUBLIC_CONTACT_EMAIL when you build the site; until then the text says so honestly.
export function ContactLine() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return email ? (
    <p>
      Write to <a className="underline font-bold" href={`mailto:${email}`}>{email}</a>.
    </p>
  ) : (
    <p>Contact the HumSafar team (the people who run this app at your college).</p>
  );
}
