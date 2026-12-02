"use client";
import type { FormEvent } from "react";
type Props = { name: string; description: string; visibility: "PUBLIC" | "PRIVATE"; capacity: number; busy: boolean;
  onNameChange: (value: string) => void; onDescriptionChange: (value: string) => void;
  onVisibilityChange: (value: "PUBLIC" | "PRIVATE") => void; onCapacityChange: (value: number) => void;
  onSave: () => void; onCancel: () => void };
export function RoomEditForm(props: Props) {
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); props.onSave(); }
  return <form noValidate onSubmit={submit} className="jr-panel mt-6 space-y-5 p-6">
    <h2 className="text-base font-semibold">Edit room settings</h2>
    <label className="block"><span className="jr-field-label">Room name</span><input required minLength={3} maxLength={80} value={props.name} onChange={(event) => props.onNameChange(event.target.value)} className="jr-input" /></label>
    <label className="block"><span className="jr-field-label">Description</span><textarea maxLength={280} rows={3} value={props.description} onChange={(event) => props.onDescriptionChange(event.target.value)} className="jr-input min-h-24 py-3" /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block"><span className="jr-field-label">Visibility</span><select value={props.visibility} onChange={(event) => props.onVisibilityChange(event.target.value as "PUBLIC" | "PRIVATE")} className="jr-input"><option value="PUBLIC">Public</option><option value="PRIVATE">Private</option></select></label>
      <label className="block"><span className="jr-field-label">Capacity</span><select value={props.capacity} onChange={(event) => props.onCapacityChange(Number(event.target.value))} className="jr-input">{[2, 5, 10, 20, 30, 50, 100].map((value) => <option key={value} value={value}>{value} members</option>)}</select></label>
    </div>
    <div className="flex flex-wrap gap-3"><button disabled={props.busy} className="jr-button-primary">{props.busy ? "Saving…" : "Save changes"}</button><button type="button" onClick={props.onCancel} className="jr-button-secondary">Cancel</button></div>
  </form>;
}
