"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import BrutalInput from "./brutal/BrutalInput";
import CollegePicker from "./CollegePicker";
import BrutalSelect from "./brutal/BrutalSelect";
import BrutalButton from "./brutal/BrutalButton";
import Notice from "./ui/Notice";

// Used for first-time setup and for editing the profile later.
export default function ProfileForm({ submitLabel = "Save profile", onSaved }) {
  const { user, profile, saveProfile } = useAuth();
  const [name, setName] = useState(profile?.name || user?.displayName || "");
  const [gender, setGender] = useState(profile?.gender || "female");
  const [college, setCollege] = useState(profile?.college || null);
  const [upiId, setUpiId] = useState(profile?.upiId || "");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const isNew = !profile; // first-time setup: agreeing to the terms is part of it

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      await saveProfile({ name: name.trim(), gender, collegeId: college?.id || null, upiId: upiId.trim(), ...(isNew && { acceptTerms: true }) });
      setSaved(true);
      onSaved?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
      <BrutalInput label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
      <BrutalSelect label="Gender" fill="yellow" value={gender} onChange={(e) => setGender(e.target.value)}>
        <option value="female">Female</option>
        <option value="male">Male</option>
        <option value="other">Other</option>
      </BrutalSelect>
      <CollegePicker value={college} onChange={setCollege} />
      {!college && profile?.collegeText && (
        <p className="font-mono text-xs uppercase">you wrote &quot;{profile.collegeText}&quot; before. pick it from the list above.</p>
      )}
      <BrutalInput
        label="UPI ID (optional, to receive your share of the fare)"
        placeholder="name@bank"
        value={upiId}
        onChange={(e) => setUpiId(e.target.value)}
      />
      {isNew && (
        <label className="flex items-start gap-2.5 px-[13px] py-3 border-[3px] border-ink bg-paper font-bold text-sm cursor-pointer">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
          <span>
            I am a college student aged 18 or over, and I agree to the{" "}
            <Link href="/terms" target="_blank" className="underline">Terms</Link> and the{" "}
            <Link href="/privacy" target="_blank" className="underline">Privacy Policy</Link>.
          </span>
        </label>
      )}
      <Notice>{error}</Notice>
      {saved && <Notice kind="info">saved</Notice>}
      <BrutalButton type="submit" size="submit" disabled={saving || (isNew && !agreed)}>
        {saving ? "Saving…" : submitLabel}
      </BrutalButton>
    </form>
  );
}
