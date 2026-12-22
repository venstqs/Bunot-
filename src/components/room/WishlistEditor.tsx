"use client";

import { useState, type FormEvent } from "react";
import { Button, ErrorNote, Modal, TextField, WishlistItem } from "@/components/ui";
import { api } from "@/lib/api-client";
import { LIMITS, type Wish, type WishInput } from "@/lib/contract";
import { errorText } from "./useRoom";

/** People paste "shopee.ph/..." without the front part. */
function toLink(text: string): string | null {
  const value = text.trim();
  if (!value) return null;
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

export function WishlistEditor({ wishes, onSaved }: { wishes: Wish[]; onSaved: () => void }) {
  /** Which wish the form is for: its index, or wishes.length for a new one. */
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: WishInput[]) {
    setBusy(true);
    setError(null);
    try {
      await api.putWishlist({ wishes: next });
      setEditing(null);
      onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const plain = wishes.map(({ title, note, url }): WishInput => ({ title, note, url }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const wish = {
      title: String(data.get("title")).trim(),
      note: String(data.get("note")).trim() || null,
      url: toLink(String(data.get("url"))),
    };
    if (wish.url && !URL.canParse(wish.url)) {
      setError("That link doesn't look right. Paste the whole link, or leave it empty.");
      return;
    }
    void save(plain.toSpliced(editing!, 1, wish));
  }

  const current = editing === null ? undefined : wishes[editing];

  return (
    <section aria-labelledby="wishes-heading">
      <h2 id="wishes-heading" className="text-2xl font-bold">
        What you&apos;d love
      </h2>
      <p className="mt-1 text-muted">
        {wishes.length === 0
          ? "Add up to three ideas. Only your Santa sees them."
          : "Only your Santa sees these."}
      </p>
      <div className="mt-4 space-y-2.5">
        {wishes.map((wish, i) => (
          <WishlistItem
            key={wish.position}
            wish={wish}
            editable
            onEdit={() => {
              setError(null);
              setEditing(i);
            }}
            onRemove={() => void save(plain.toSpliced(i, 1))}
          />
        ))}
      </div>
      {editing === null ? <div className="mt-3"><ErrorNote>{error}</ErrorNote></div> : null}
      {wishes.length < LIMITS.maxWishes ? (
        <Button
          variant={wishes.length === 0 ? "primary" : "secondary"}
          size="lg"
          fullWidth
          className="mt-3"
          onClick={() => {
            setError(null);
            setEditing(wishes.length);
          }}
        >
          {wishes.length === 0 ? "Add a wish" : "Add another wish"}
        </Button>
      ) : null}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={current ? "Edit wish" : "Add a wish"}>
        <form onSubmit={submit} className="space-y-4">
          <TextField label="What is it?" name="title" required maxLength={80} defaultValue={current?.title} placeholder="Warm slippers" />
          <TextField label="Size, color or other details" name="note" maxLength={200} defaultValue={current?.note ?? ""} placeholder="Size 6, any color" />
          <TextField label="Link, if you have one" name="url" inputMode="url" maxLength={490} defaultValue={current?.url ?? ""} placeholder="shopee.ph/…" />
          <ErrorNote>{error}</ErrorNote>
          <Button type="submit" size="lg" fullWidth loading={busy}>
            Save wish
          </Button>
        </form>
      </Modal>
    </section>
  );
}
