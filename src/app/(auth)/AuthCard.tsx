import type { ReactNode } from "react";
import { Logo } from "@/shared/ui/Icon";
import { LangSelect } from "@/shared/ui/LangSelect";

/** The dark page with the language menu and one white card, for pages without a login. */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-lang">
        <LangSelect />
      </div>
      <div className="card stack">
        <div className="brand">
          <Logo ring="currentColor" hole="none" />
          <span className="brandname">Bawsala</span>
        </div>
        {children}
      </div>
    </div>
  );
}
