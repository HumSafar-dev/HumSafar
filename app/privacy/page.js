import LegalPage, { ContactLine, Section } from "@/components/LegalPage";

export const metadata = { title: "Privacy policy | HumSafar" };

export default function PrivacyPage() {
  return (
    <LegalPage center="privacy" title="privacy policy" intro="what HumSafar keeps about you, who sees it, and how to remove it.">
      <p className="font-normal">
        HumSafar is a ride-sharing app for college students. It is a prototype run by a small team. This page says in plain
        words what we do with your information.
      </p>

      <Section title="what we keep">
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>Your Google name and email (from sign-in).</li>
          <li>Your profile: gender, college, and an optional UPI id.</li>
          <li>Your ride requests: pickup and drop-off addresses and points, date and time window, and whether you offer or want a ride.</li>
          <li>Your chat messages inside a ride group, your ratings, and your reports and blocks.</li>
          <li>A photo of your college ID, if you upload one to prove you are a student.</li>
          <li>Notifications we show you in the app.</li>
          <li>Your location only if you press SOS during a ride. It is posted in your ride group&apos;s chat as a map link, like any other message. We do not track you otherwise.</li>
        </ul>
        <p>We do not ask for your phone number, and the chat does not allow phone numbers.</p>
      </Section>

      <Section title="who can see it">
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>Before a ride group is confirmed, other riders see only your first name and an approximate pickup and drop-off area.</li>
          <li>After it is confirmed, the people in that group see your full name, exact places, college, ratings, and your UPI id (so they can pay you).</li>
          <li>Your ID photo is seen only by you and the HumSafar admins who check it, and it is deleted once they have decided.</li>
          <li>Admins can also see your name, email and any safety reports about you.</li>
          <li>We do not sell your information and we do not show ads.</li>
        </ul>
      </Section>

      <Section title="services that help us run this">
        <p>
          Sign-in uses Google through Firebase Authentication. Your data is stored in MongoDB Atlas and served from Render. When you
          type an address, your browser sends the text to OpenStreetMap&apos;s search (Nominatim) and sends pickup and drop-off points to
          the OSRM route service to work out the distance. The map shows OpenStreetMap tiles. They receive what you typed and the
          coordinates, not your name.
        </p>
      </Section>

      <Section title="how long we keep it">
        <p>
          Until you delete your account. ID photos are deleted as soon as an admin decides. Safety reports are kept after an account
          is deleted, without any name or email, so that someone cannot erase a complaint by deleting their account.
        </p>
      </Section>

      <Section title="your choices">
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>See and correct your details on the profile page.</li>
          <li>
            Delete your account and data on the profile page. Your name, email, college, UPI id, ID photo, notifications, usual rides,
            chat messages and unshared requests are removed. In rides other people already took part in, your pickup and drop-off are
            kept only as the wider area, and your name shows as &quot;Deleted user&quot;.
          </li>
          <li>Withdraw your agreement at any time by deleting your account.</li>
        </ul>
        <p>
          You have these rights under India&apos;s Digital Personal Data Protection Act, 2023. HumSafar is for college students aged 18 or
          over. If you have a question or a complaint about your information:
        </p>
        <ContactLine />
      </Section>

      <Section title="changes">
        <p>If this page changes in a way that matters, the app will ask you to read and agree again.</p>
      </Section>
    </LegalPage>
  );
}
