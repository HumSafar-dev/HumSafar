"use client";

import Link from "next/link";
import FitHeading from "@/components/ui/FitHeading";
import SmallButton from "@/components/ui/SmallButton";

// Shown when something breaks while a page is drawing. The details stay in the browser console.
export default function ErrorPage({ error, reset }) {
  return (
    <main data-brutal className="flex-1 bg-paper text-ink font-sans px-6 py-12 max-w-[1200px] mx-auto w-full">
      <FitHeading max={96}>oops</FitHeading>
      <p className="font-bold mt-3 max-w-[520px]">Something went wrong on this page. Your data is safe. Try again, or go back home.</p>
      {error?.digest && <p className="font-mono text-[11px] uppercase mt-2">code {error.digest}</p>}
      <div className="flex flex-wrap items-center gap-5 mt-6">
        <SmallButton color="pink" onClick={() => reset()}>
          Try again
        </SmallButton>
        <Link href="/" className="font-accent uppercase text-sm underline">
          back home
        </Link>
      </div>
    </main>
  );
}
