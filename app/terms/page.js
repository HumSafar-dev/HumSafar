import LegalPage, { ContactLine, Section } from "@/components/LegalPage";

export const metadata = { title: "Terms | HumSafar" };

export default function TermsPage() {
  return (
    <LegalPage center="terms" title="terms" intro="the rules for using HumSafar.">
      <Section title="what HumSafar is">
        <p>
          HumSafar helps college students find others going the same way and split the fare. We introduce you to people. We do not
          provide transport, we do not employ drivers, and we are not a party to the ride you arrange.
        </p>
      </Section>

      <Section title="who can use it">
        <p>
          You must be a college student aged 18 or over, use your own Google account, and give true details. A student ID photo may be
          needed before you can post or join rides.
        </p>
      </Section>

      <Section title="how to behave">
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>Be respectful. No harassment, threats or unsafe behaviour.</li>
          <li>No fake profiles, no fake or someone else&apos;s ID, and no spam.</li>
          <li>Show up on time, or cancel or leave the ride so others are not left waiting.</li>
          <li>Keep chat about the ride. Do not share phone numbers there.</li>
          <li>Pay your share of the fare as agreed.</li>
        </ul>
        <p>
          Riders can report and block each other. If several different people report someone, or an admin decides it is needed, the
          account can be suspended for a while, during which it can browse but cannot post, propose or join rides. We may remove
          accounts that break these rules.
        </p>
      </Section>

      <Section title="your safety">
        <p>
          Use your own judgment: check who you are riding with, share your trip with someone you trust, and leave if something feels
          wrong. In an emergency call 112. The SOS button shares your location with your ride group, it does not call anyone for you.
        </p>
      </Section>

      <Section title="what we promise, and what we don&apos;t">
        <p>
          HumSafar is a prototype and is provided as it is, without promises that it will always work or be free of mistakes. We are
          not responsible for what happens during a ride, for payments between riders, or for what other people say or do. Nothing here
          limits rights you have under the law.
        </p>
      </Section>

      <Section title="your information">
        <p>How we handle it is explained in the privacy policy. You can delete your account on the profile page.</p>
        <ContactLine />
      </Section>
    </LegalPage>
  );
}
