"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { shrinkImage } from "@/shared/ui/shrinkImage";
// Rules only, no server code (the module's index pulls in the database).
import { MAX_FILE_BYTES, type FileKind } from "@/modules/documents/domain/file";
import { deleteFile, uploadFile } from "../actions";

/** One document of the pilgrim: preview, open, add from the camera or from the device, replace, remove. */
export function FileSlot({
  customerId,
  kind,
  label,
  file,
  canRemove,
  children,
}: {
  customerId: string;
  kind: FileKind;
  label: string;
  file: { mime: string; version: string; date: string } | null;
  canRemove: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations("files");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const href = `/pilgrims/${customerId}/files/${kind}`;

  const send = (input: HTMLInputElement) => {
    const picked = input.files?.[0];
    input.value = ""; // so the same file can be picked again after an error
    if (!picked) return;
    setError(undefined);
    start(async () => {
      let blob: Blob | null = picked;
      if (picked.type === "application/pdf") {
        if (kind === "photo") return setError("type.photo");
        if (picked.size > MAX_FILE_BYTES) return setError("size");
      } else {
        blob = await shrinkImage(picked, kind === "passport" ? 2400 : 1600, MAX_FILE_BYTES);
        if (!blob) return setError(`type.${kind}`);
      }
      const data = new FormData();
      data.set("id", customerId);
      data.set("kind", kind);
      data.set("file", blob, kind);
      try {
        const res = await uploadFile(data);
        if (res?.error) setError(res.error);
      } catch {
        setError("saved"); // connection lost on the way
      }
    });
  };

  const remove = () => {
    if (!window.confirm(t("removeConfirm", { name: label }))) return;
    setError(undefined);
    start(async () => {
      try {
        const res = await deleteFile(customerId, kind);
        if (res?.error) setError(res.error);
      } catch {
        setError("removed");
      }
    });
  };

  return (
    <div className="file" aria-busy={pending}>
      {file ? (
        <a className="thumb" href={href} target="_blank" rel="noopener" aria-label={t("openName", { name: label })}>
          {file.mime === "image/jpeg" ? (
            // Private file behind the login: next/image can't fetch it.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${href}?v=${file.version}`} alt="" loading="lazy" />
          ) : (
            <span>PDF</span>
          )}
        </a>
      ) : (
        <span className="thumb none" aria-hidden="true">+</span>
      )}
      <div className="file-b">
        <b>{label}</b>
        <div className="muted">{file ? t("added", { date: file.date }) : t(`none.${kind}`)}</div>
        {children}
        <div className="file-a">
          <button type="button" className="btn cam" disabled={pending} onClick={() => camera.current?.click()}>
            {t("camera")}
          </button>
          <button type="button" className="btn" disabled={pending} onClick={() => picker.current?.click()}>
            {file ? t("replace") : t("choose")}
          </button>
          {file && <a className="btn" href={`${href}?download=1`}>{t("download")}</a>}
          {file && canRemove && (
            <button type="button" className="btn" style={{ color: "var(--bad)" }} disabled={pending} onClick={remove}>
              {t("remove")}
            </button>
          )}
        </div>
        {error && <p className="err" role="alert">{t(`errors.${error}`)}</p>}
      </div>
      <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={(e) => send(e.currentTarget)} data-testid={`${kind}-camera`} />
      <input ref={picker} type="file" hidden accept={kind === "passport" ? "image/*,application/pdf" : "image/*"} onChange={(e) => send(e.currentTarget)} data-testid={`${kind}-file`} />
    </div>
  );
}
