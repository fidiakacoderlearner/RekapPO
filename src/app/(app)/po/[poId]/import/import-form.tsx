"use client";

import { useActionState, useState } from "react";
import { stageImportAction } from "./actions";
import {
  initialStageImportState,
  type StageImportActionState,
} from "./schema";

type ImportFormProps = {
  poId: number;
  maxBytes: number;
};

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function ImportForm({ poId, maxBytes }: ImportFormProps) {
  const [state, formAction, pending] = useActionState<
    StageImportActionState,
    FormData
  >(stageImportAction, initialStageImportState);
  const [rawText, setRawText] = useState("");
  const usedBytes = byteLength(rawText);
  const tooLarge = usedBytes > maxBytes;

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="poId" value={poId} />

      <div>
        <label
          htmlFor="rawText"
          className="block text-sm font-semibold mb-2"
        >
          Tempel chat WhatsApp
        </label>
        <p id="rawText-help" className="text-sm text-muted-foreground mb-3">
          Salin percakapan dari WhatsApp lalu tempel di sini. Pesanan yang
          meragukan akan ditandai untuk dicek, bukan ditebak diam-diam.
        </p>
        <textarea
          id="rawText"
          name="rawText"
          value={rawText}
          onChange={(event) => setRawText(event.target.value)}
          rows={12}
          required
          aria-describedby="rawText-help rawText-counter"
          className="w-full min-h-56 p-3 border border-border rounded-lg font-mono text-sm leading-relaxed resize-y"
          placeholder={"Contoh:\n12/06/2026, 09:15 - Rina: 2x brownis coklat\nAlamat: gg mawar no 4"}
        />
        <div
          id="rawText-counter"
          className={`mt-2 text-xs ${
            tooLarge ? "text-red-600 font-semibold" : "text-muted-foreground"
          }`}
        >
          {usedBytes.toLocaleString("id-ID")} /{" "}
          {maxBytes.toLocaleString("id-ID")} byte
          {tooLarge ? " — teks melebihi batas." : ""}
        </div>
      </div>

      {!state.ok && state.message ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={pending || tooLarge}
          className="w-full sm:w-auto bg-primary text-white px-6 py-3 rounded-lg font-bold disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {pending ? "Memproses chat…" : "Proses Chat"}
        </button>
        <p className="text-xs text-muted-foreground sm:self-center">
          Hasil parsing akan tampil di halaman review sebelum disimpan.
        </p>
      </div>
    </form>
  );
}
