type Props = { roomName: string; busy: boolean; onConfirm: () => void; onCancel: () => void };
export function RoomDeleteDialog({ roomName, busy, onConfirm, onCancel }: Props) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-5 backdrop-blur-sm" onMouseDown={(event) => {
    if (event.target === event.currentTarget && !busy) onCancel();
  }}>
    <section role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description" className="w-full max-w-md rounded-2xl border border-white/15 bg-[#151a1c] p-6 shadow-2xl">
      <p className="jr-eyebrow">Permanent action</p>
      <h2 id="delete-title" className="mt-3 text-xl font-semibold">Delete “{roomName}”?</h2>
      <p id="delete-description" className="mt-3 text-sm leading-6 text-zinc-400">This permanently removes the room and its invitation links. Members will lose access. This cannot be undone.</p>
      <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={busy} onClick={onCancel} className="jr-button-secondary">Keep room</button><button type="button" disabled={busy} onClick={onConfirm} className="min-h-11 rounded-xl bg-red-500 px-4 text-xs font-bold text-white hover:bg-red-400 disabled:opacity-50">{busy ? "Deleting…" : "Delete room"}</button></div>
    </section>
  </div>;
}
