"use client";

import { FormEvent, useState } from "react";
import { Upload } from "lucide-react";
import type { UploadTrackInput } from "../types";

type MusicUploadFormProps = {
  busy: boolean;
  onUpload: (input: UploadTrackInput) => Promise<boolean>;
};

export function MusicUploadForm({ busy, onUpload }: MusicUploadFormProps) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [licenseConfirmed, setLicenseConfirmed] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !title.trim() || !licenseConfirmed) return;

    const formElement = event.currentTarget;
    const uploaded = await onUpload({ file, title: title.trim(), artist: artist.trim() });
    if (!uploaded) return;

    setFile(null);
    setTitle("");
    setArtist("");
    setLicenseConfirmed(false);
    formElement.reset();
  }

  return (
    <section className="rounded-2xl border border-border bg-muted p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Upload size={16} className="text-orange-300" /> Upload your music
      </h2>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        MP3, WAV, FLAC or M4A · up to 25 MB. Only you can access your uploaded files in this phase.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={200}
          placeholder="Track title"
          className="w-full rounded-xl border border-border bg-black/20 px-3 py-3 text-sm outline-none focus:border-orange-400/50"
        />
        <input
          value={artist}
          onChange={(event) => setArtist(event.target.value)}
          maxLength={200}
          placeholder="Artist (optional)"
          className="w-full rounded-xl border border-border bg-black/20 px-3 py-3 text-sm outline-none focus:border-orange-400/50"
        />
        <label htmlFor="audio-upload" className="block text-xs text-muted-foreground">
          Audio file
        </label>
        <input
          id="audio-upload"
          type="file"
          accept=".mp3,.wav,.flac,.m4a,audio/*"
          required
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"
        />
        <label className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <input
            type="checkbox"
            checked={licenseConfirmed}
            onChange={(event) => setLicenseConfirmed(event.target.checked)}
            className="mt-1 accent-orange-500"
          />
          I own this audio or have permission to upload and share it in Jam Room.
        </label>
        <button
          type="submit"
          disabled={busy || !file || !licenseConfirmed || !title.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-orange-400/30 bg-orange-400/10 px-4 py-3 text-sm font-medium text-orange-200 hover:bg-orange-400/15 disabled:opacity-40"
        >
          <Upload size={15} />
          {busy ? "Working…" : "Upload audio"}
        </button>
      </form>
    </section>
  );
}
