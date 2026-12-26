"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { saveHotels } from "./actions";

export function HotelsForm(props: {
  tripId: string;
  makkah: string | null;
  madinah: string | null;
  brnMakkah: string | null;
  brnMadinah: string | null;
  guide: string | null;
}) {
  const t = useTranslations("group");
  const g = useTranslations("groups");
  const tr = useTranslations();
  const [state, form, pending] = useFormAction(saveHotels);
  return (
    <form className="f" {...form}>
      <input type="hidden" name="trip_id" value={props.tripId} />
      {state?.error && <p className="err full" role="alert">{tr(state.error)}</p>}
      <label>
        {g("makkah")}
        <input name="makkah_hotel" defaultValue={props.makkah ?? ""} />
      </label>
      <label>
        {t("brnMakkah")}
        <input name="brn_makkah" defaultValue={props.brnMakkah ?? ""} dir="ltr" style={{ textTransform: "uppercase" }} />
      </label>
      <label>
        {g("madinah")}
        <input name="madinah_hotel" defaultValue={props.madinah ?? ""} />
      </label>
      <label>
        {t("brnMadinah")}
        <input name="brn_madinah" defaultValue={props.brnMadinah ?? ""} dir="ltr" style={{ textTransform: "uppercase" }} />
      </label>
      <label>
        {g("guide")}
        <input name="guide" defaultValue={props.guide ?? ""} />
      </label>
      <div style={{ alignSelf: "end" }} className="row">
        <button className="btn pri" type="submit" disabled={pending} style={{ minHeight: 42 }}>
          {t("save")}
        </button>
        {state?.ok && !pending && <span className="b ok" role="status">{t("saved")}</span>}
      </div>
    </form>
  );
}

export function CopyBox({ text }: { text: string }) {
  const t = useTranslations("group");
  const [done, setDone] = useState(false);
  return (
    <div>
      <pre dir="auto" style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: 12, whiteSpace: "pre-wrap", unicodeBidi: "plaintext", textAlign: "start", fontFamily: "inherit", fontSize: 14, maxHeight: 260, overflow: "auto" }}>
        {text}
      </pre>
      <button
        type="button"
        className="btn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          } catch {}
        }}
      >
        {done ? t("copied") : t("copy")}
      </button>
    </div>
  );
}

/** Submits its form as soon as the select changes (used for "sold by"). */
export function AutoSelect({ name, value, options, label }: { name: string; value: string; options: { value: string; label: string }[]; label: string }) {
  return (
    <select
      className="in"
      name={name}
      defaultValue={value}
      aria-label={label}
      style={{ minHeight: 34, fontSize: 14, padding: "4px 8px" }}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
