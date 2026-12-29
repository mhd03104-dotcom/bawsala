import type { Metadata } from "next";
import { AuthCard } from "../AuthCard";
import { ResetForm } from "./ResetForm";

// The address holds a secret: never pass it on to other sites or search engines.
export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false } };

/** The link in the "forgot password" email opens this page. */
export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token_hash?: string | string[] }> }) {
  const { token_hash } = await searchParams;
  return (
    <AuthCard>
      <ResetForm token={typeof token_hash === "string" ? token_hash : ""} />
    </AuthCard>
  );
}
