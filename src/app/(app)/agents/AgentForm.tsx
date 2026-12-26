"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { addAgent, editAgent } from "./actions";
import type { Subagent } from "@/modules/subagents";

export function AgentForm({ agent, currency }: { agent?: Subagent; currency: string }) {
  const t = useTranslations("agents");
  const tr = useTranslations();
  const ref = useRef<HTMLFormElement>(null);
  const [state, form, pending] = useFormAction(async (prev: Parameters<typeof addAgent>[0], f: FormData) => {
    const res = await (agent ? editAgent : addAgent)(prev, f);
    if (res?.ok && !agent) ref.current?.reset();
    return res;
  });
  return (
    <form className="f" {...form} ref={ref}>
      {agent && <input type="hidden" name="id" value={agent.id} />}
      {state?.error && <p className="err full" role="alert">{tr(state.error)}</p>}
      <label>
        {t("name")}
        <input name="name" required minLength={2} defaultValue={agent?.name} />
      </label>
      <label>
        {t("city")}
        <input name="city" defaultValue={agent?.city ?? ""} />
      </label>
      <label>
        {t("phone")}
        <input name="phone" type="tel" dir="ltr" defaultValue={agent?.phone ?? ""} />
      </label>
      <label>
        {t("commission")} ({currency})
        <input name="commission" type="number" min={0} step="1" inputMode="numeric" defaultValue={agent?.commission ?? 0} />
      </label>
      <div style={{ alignSelf: "end" }}>
        <button className="btn pri" type="submit" disabled={pending} style={{ minHeight: 42 }}>
          {agent ? t("save") : t("new")}
        </button>
      </div>
    </form>
  );
}
