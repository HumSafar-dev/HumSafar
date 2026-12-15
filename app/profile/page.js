"use client";

import PageShell, { PageTitle } from "@/components/PageShell";
import SignInGate from "@/components/SignInGate";
import ProfileForm from "@/components/ProfileForm";
import Panel from "@/components/ui/Panel";
import VerificationPanel from "@/components/VerificationPanel";
import DeleteAccount from "@/components/DeleteAccount";
import BlockedPeople from "@/components/BlockedPeople";

export default function ProfilePage() {
  return (
    <PageShell center="profile">
      <PageTitle title="profile">your details, shown to people only once a ride is confirmed.</PageTitle>
      <SignInGate>
        <div className="grid gap-7 items-start" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 380px), 1fr))" }}>
          <Panel>
            <ProfileForm />
          </Panel>
          <VerificationPanel />
        </div>
        <div className="mt-7 max-w-[640px] flex flex-col gap-7">
          <BlockedPeople />
          <DeleteAccount />
        </div>
      </SignInGate>
    </PageShell>
  );
}
