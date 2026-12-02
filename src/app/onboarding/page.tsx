import { redirect } from "next/navigation";
import { agencyOf, requireUser, COUNTRIES, CURRENCIES } from "@/modules/accounts";
import { OnboardingForm } from "./OnboardingForm";

export default async function OnboardingPage() {
  const session = await requireUser();
  if (await agencyOf(session)) redirect("/dashboard");
  return <OnboardingForm countries={{ ...COUNTRIES }} currencies={CURRENCIES} />;
}
