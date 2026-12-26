"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { inviteStaff } from "@/modules/accounts/actions/team";

export function InviteForm({ agency }: { agency: string }) {
  const t = useTranslations("team");
  const [state, form, pending] = useFormAction(inviteStaff);
  return (
    <>
      <form className="f" {...form}>
        {state?.error && <p className="err full" role="alert">{t(`errors.${state.error}`)}</p>}
        <label>
          {t("name")}
          <input name="full_name" required minLength={2} maxLength={80} autoComplete="off" />
        </label>
        <div style={{ alignSelf: "end" }}>
          <button className="btn pri" type="submit" disabled={pending} style={{ minHeight: 42 }}>{t("invite")}</button>
        </div>
      </form>
      {state?.token && !pending && <InviteLink key={state.token} token={state.token} name={state.name ?? ""} agency={agency} />}
    </>
  );
}

/** Built from the address the owner is using right now, so it always points to the live app. */
function InviteLink({ token, name, agency }: { token: string; name: string; agency: string }) {
  const t = useTranslations("team");
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/join?t=${token}`;
  return (
    <div className="note" role="status" style={{ marginTop: 14 }}>
      <b>{t("linkTitle", { name })}</b>
      <p style={{ margin: "4px 0 8px" }}>{t("linkHint")}</p>
      <input readOnly dir="ltr" value={link} aria-label={t("linkLabel")} onFocus={(e) => e.currentTarget.select()} />
      <div className="row" style={{ justifyContent: "flex-start", marginTop: 8 }}>
        <button
          type="button"
          className="btn pri"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
            } catch {}
          }}
        >
          {copied ? t("copied") : t("copy")}
        </button>
        <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(t("message", { name, agency, link }))}`} target="_blank" rel="noopener noreferrer">
          {t("whatsapp")}
        </a>
      </div>
    </div>
  );
}
