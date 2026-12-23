"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Button, buttonClasses, ErrorNote, Modal, SelectField, TextField } from "@/components/ui";
import { api, ApiRequestError } from "@/lib/api-client";
import type { ModeratedHint, RequestOf, RoomSettings } from "@/lib/contract";
import { formatLocalDate, roomLine, ROOM_STATUS_LABEL } from "../lib/format";
import { CopyButton } from "./CopyButton";
import { DetailsFields, detailsReady, fromDetails, toDetails, type Details } from "./DetailsFields";
import { Households, type HouseholdMap } from "./Households";
import { Holly } from "../decor/Decor";
import { NewOrganizerPin } from "./OrganizerPin";
import { AddNames, PairPicker } from "./PeopleFields";
import { QrCode } from "./QrCode";
import { errorText, useLive } from "./useRoom";

type Change = RequestOf<"updateRoom">;
type Player = RoomSettings["players"][number];

export function OrganizeScreen({ code }: { code: string }) {
  const [settings, setSettings] = useState<RoomSettings | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setSettings(await api.getSettings(code));
      setBlocked(null);
    } catch (e) {
      const isAccess = e instanceof ApiRequestError && ["unauthorized", "forbidden", "not_found"].includes(e.code);
      if (isAccess) setBlocked(errorText(e));
      else setError(errorText(e));
    }
  }, [code]);
  useEffect(() => {
    // Everything it sets happens after a network reply.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  useLive(code, load, 20_000);

  /** True when it worked, so a form knows it can close. */
  async function run(action: () => Promise<RoomSettings | void>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const next = await action();
      if (next) setSettings(next);
      else await load();
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  const change = (body: Change) => run(() => api.updateRoom(code, body));

  if (blocked || !settings) {
    return (
      <PageShell size="phone">
        <p className="text-muted">{blocked ?? error ?? "Opening…"}</p>
        {blocked ? (
          <Link href={`/r/${code}`} className={buttonClasses({ size: "lg", className: "mt-6" })}>
            Go to the room
          </Link>
        ) : null}
      </PageShell>
    );
  }

  const { room, players } = settings;
  const isOpen = room.status === "setup" || room.status === "joining";
  const props = { settings, busy, change };

  return (
    <PageShell size="phone">
      <Link href={`/r/${code}`} className="text-sm font-semibold text-gold underline underline-offset-4">
        Back to your own screen
      </Link>
      <h1 className="mt-4 font-condensed text-5xl leading-[0.95] font-extrabold break-words">{room.name}</h1>
      <p className="mt-2 text-muted">
        {ROOM_STATUS_LABEL[room.status]}. {roomLine(room)}.
      </p>

      <div className="mt-8 space-y-12">
        {/* Kept at the top: it can come from any part of the page. */}
        {error ? (
          <div className="sticky top-3 z-10">
            <ErrorNote>{error}</ErrorNote>
          </div>
        ) : null}
        {isOpen ? (
          <>
            <Invite settings={settings} />
            <DrawNames {...props} onDraw={() => run(async () => void (await api.lockRoom(code)))} />
          </>
        ) : null}
        {room.status === "drawn" || room.status === "hula" ? (
          <>
            <Section
              title="Everyone in one room?"
              intro="Party Mode passes one phone around. Each person taps their name, sets a PIN, opens their slip and hands it on."
            >
              <Link href={`/r/${code}/party`} className={buttonClasses({ variant: "secondary", size: "lg", fullWidth: true })}>
                Start Party Mode
              </Link>
            </Section>
            <StartReveal settings={settings} busy={busy} onStart={() => run(async () => void (await api.nextReveal(code, { from: null })))} />
          </>
        ) : null}
        {room.status === "reveal" || room.status === "done" ? (
          <Link href={`/r/${code}`} className={buttonClasses({ size: "lg", fullWidth: true })}>
            {room.status === "reveal" ? "Open the remote" : "See the scores"}
          </Link>
        ) : null}
        <People {...props} isOpen={isOpen} />
        <YourPin code={code} />
        {isOpen ? (
          <>
            <EditHouseholds {...props} />
            <Section title="Other pairs to keep apart" intro="Anyone else who shouldn't draw each other.">
              <PairPicker
                people={players.map((p) => ({ id: p.id, name: p.displayName }))}
                pairs={settings.blockedPairs.map((p) => [p.playerA, p.playerB])}
                disabled={busy}
                onChange={(pairs) =>
                  void change({ blockedPairs: pairs.map(([playerA, playerB]) => ({ playerA, playerB })) })
                }
              />
            </Section>
            <EditDetails {...props} />
          </>
        ) : null}
        {!isOpen && room.status !== "drawn" && room.hulaDays > 0 ? <Hints code={code} onError={setError} /> : null}
      </div>
    </PageShell>
  );
}

function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-bold">{title}</h2>
      {intro ? <p className="mt-1 leading-relaxed text-muted">{intro}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Invite({ settings: { room } }: { settings: RoomSettings }) {
  const [showQr, setShowQr] = useState(false);
  return (
    <div className="relative rounded-slip bg-paper p-6 text-ink">
      <Holly className="absolute -top-4 right-3 w-16" />
      <p className="text-ink-soft">Send this to the family group chat</p>
      <p className="mt-1 font-condensed text-6xl leading-none font-extrabold tracking-wide text-ink-berry">{room.code}</p>
      <p className="mt-2 text-sm text-ink-soft">The link opens the room. The code works too, typed on the home page.</p>
      <div className="mt-4">
        <CopyButton path={`/r/${room.code}`} label="Share the link" share={`Join our Secret Santa, ${room.name}. Tap your name:`} variant="primary" fullWidth />
      </div>
      <button
        type="button"
        aria-expanded={showQr}
        onClick={() => setShowQr(!showQr)}
        className="mt-3 min-h-[var(--bunot-touch-min)] w-full cursor-pointer font-semibold text-ink underline underline-offset-4"
      >
        {showQr ? "Hide the QR code" : "Show a QR code"}
      </button>
      {showQr ? (
        <div className="mt-2">
          <QrCode path={`/r/${room.code}`} label={`QR code that opens ${room.name}`} />
          <p className="mt-2 text-center text-sm text-ink-soft">Point a phone camera at it to join.</p>
        </div>
      ) : null}
    </div>
  );
}

type SectionProps = {
  settings: RoomSettings;
  busy: boolean;
  change: (body: Change) => Promise<boolean>;
};

function DrawNames({ settings, busy, change, onDraw }: SectionProps & { onDraw: () => Promise<boolean> }) {
  const [asking, setAsking] = useState(false);
  const { players, room } = settings;
  const waiting = players.filter((p) => !p.hasJoined);
  return (
    <Section title="Draw names" intro={`${players.length - waiting.length} of ${players.length} have joined.`}>
      <Button size="lg" fullWidth variant={waiting.length === 0 ? "primary" : "secondary"} disabled={players.length < 3} onClick={() => setAsking(true)}>
        Lock the room and draw
      </Button>
      {players.length < 3 ? (
        <p className="mt-2 text-sm text-muted">You need at least 3 people.</p>
      ) : waiting.length > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Only one phone in the room? Draw now, then pass it around with Party Mode.
        </p>
      ) : null}
      <Modal
        open={asking}
        onClose={() => setAsking(false)}
        title="Draw names now?"
        description="This can't be undone. After this you can't add or remove people, or change the rules."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAsking(false)}>
              Not yet
            </Button>
            <Button
              loading={busy}
              onClick={async () => {
                const ready = room.status === "joining" || (await change({ status: "joining" }));
                if (ready) await onDraw();
                setAsking(false);
              }}
            >
              Draw names
            </Button>
          </>
        }
      >
        {waiting.length > 0 ? (
          <p className="leading-relaxed text-muted">
            Still not in: <strong className="text-warm">{waiting.map((p) => p.displayName).join(", ")}</strong>. They
            can join after the draw.
          </p>
        ) : (
          <p className="text-muted">Everyone is in.</p>
        )}
      </Modal>
    </Section>
  );
}

function StartReveal({ settings, busy, onStart }: { settings: RoomSettings; busy: boolean; onStart: () => Promise<boolean> }) {
  const [asking, setAsking] = useState(false);
  const { room } = settings;
  const hasWeek = room.hulaDays > 0;
  const canStart = room.status === "hula" || !hasWeek;
  return (
    <Section title="Reveal Night" intro="Open the TV screen on the TV's browser or a laptop plugged into it, and log in there. Then start the night here.">
      <div className="space-y-3">
        <CopyButton path={`/r/${room.code}/tv`} label="Copy the TV link" fullWidth />
        <Button size="lg" fullWidth disabled={!canStart} onClick={() => setAsking(true)}>
          Start Reveal Night
        </Button>
        {!canStart ? <p className="text-sm text-muted">You can start it once Guessing Week has begun.</p> : null}
      </div>
      <Modal
        open={asking}
        onClose={() => setAsking(false)}
        title="Start Reveal Night?"
        description={`${hasWeek ? "Hints, guesses and letters" : "Letters"} close for everyone. The exchange is on ${formatLocalDate(room.exchangeDate)}.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAsking(false)}>
              Not yet
            </Button>
            <Button loading={busy} onClick={() => void onStart().then(() => setAsking(false))}>
              Start the night
            </Button>
          </>
        }
      >
        {null}
      </Modal>
    </Section>
  );
}

function People({ settings, busy, change, isOpen }: SectionProps & { isOpen: boolean }) {
  const [editing, setEditing] = useState<Player | null>(null);
  const { players, room } = settings;
  const nameOf = (id: string) => players.find((p) => p.id === id)?.displayName ?? "";
  const describe = (p: Player) =>
    [
      p.isOrganizer && "Organizer",
      p.isKid && (p.managedBy ? `Kid, ${nameOf(p.managedBy)} plays for them` : "Kid"),
      p.pinLockedUntil ? "Locked after 5 wrong PINs" : !p.hasJoined && "Not joined yet",
      p.household !== null && `Household ${p.household}`,
      room.wishlists && p.hasJoined && !p.hasWishlist && "No wishes yet",
    ]
      .filter(Boolean)
      .join(". ");
  return (
    <Section title="People">
      <ul className="space-y-2">
        {players.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-control bg-card py-2 pr-2 pl-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold break-words">{p.displayName}</p>
              <p className="text-sm text-muted">{describe(p) || "Ready"}</p>
            </div>
            {isOpen || !p.isOrganizer ? (
              <Button variant="secondary" aria-label={`Edit ${p.displayName}`} onClick={() => setEditing(p)}>
                Edit
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {isOpen ? (
        <div className="mt-5">
          <AddNames
            taken={players.map((p) => p.displayName)}
            onAdd={(names) => void change({ addPlayers: names.map((displayName) => ({ displayName, isKid: false })) })}
          />
        </div>
      ) : null}
      {editing ? (
        <EditPerson
          player={editing}
          grownUps={players.filter((p) => !p.isKid && p.id !== editing.id)}
          isOpen={isOpen}
          busy={busy}
          onClose={() => setEditing(null)}
          onChange={async (body) => {
            await change(body);
            setEditing(null);
          }}
        />
      ) : null}
    </Section>
  );
}

function YourPin({ code }: { code: string }) {
  const [step, setStep] = useState<"idle" | "choosing" | "done">("idle");
  return (
    <Section
      title="Your PIN"
      intro="You can reset anyone's PIN but your own. If you're not sure of yours, choose a new one while you're logged in."
    >
      {step === "choosing" ? (
        <>
          <NewOrganizerPin code={code} onDone={() => setStep("done")} />
          <div className="mt-2 text-center">
            <Button variant="ghost" onClick={() => setStep("idle")}>
              Keep the old one
            </Button>
          </div>
        </>
      ) : (
        <Button variant="secondary" size="lg" fullWidth onClick={() => setStep("choosing")}>
          Choose a new PIN
        </Button>
      )}
      <p role="status" className={step === "done" ? "mt-3 text-sm text-muted" : "sr-only"}>
        {step === "done" ? "Your new PIN is set. Other phones and TVs where you were logged in ask for it now." : ""}
      </p>
    </Section>
  );
}

function EditPerson(props: {
  player: Player;
  grownUps: Player[];
  isOpen: boolean;
  busy: boolean;
  onClose: () => void;
  onChange: (body: Change) => Promise<void>;
}) {
  const { player, isOpen, busy, onChange } = props;
  const [role, setRole] = useState(player.isKid ? (player.managedBy ?? "self") : "adult");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const displayName = String(new FormData(event.currentTarget).get("name")).trim();
    const isKid = role !== "adult";
    void onChange({
      updatePlayers: [
        { id: player.id, displayName, isKid, managedBy: isKid && role !== "self" ? role : null },
      ],
    });
  }

  return (
    <Modal open onClose={props.onClose} title={player.displayName}>
      {isOpen ? (
        <form onSubmit={save} className="space-y-4">
          <TextField label="Name" name="name" required maxLength={40} defaultValue={player.displayName} />
          {!player.isOrganizer ? (
            <SelectField
              label="Who plays for them?"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              hint="A grown-up who plays for a kid switches to them on their own phone, and sees who they drew."
            >
              <option value="adult">Grown-up, plays for themselves</option>
              <option value="self">Kid with their own PIN</option>
              {props.grownUps.map((p) => (
                <option key={p.id} value={p.id}>
                  Kid, {p.displayName} plays for them
                </option>
              ))}
            </SelectField>
          ) : null}
          <Button type="submit" size="lg" fullWidth loading={busy}>
            Save
          </Button>
        </form>
      ) : null}
      {!player.isOrganizer ? (
        <div className="mt-6 space-y-3 border-t border-border-subtle pt-5">
          <p className="text-sm text-muted">
            Forgot their PIN? Reset it, then have them open the link and choose a new one right away.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" disabled={busy} onClick={() => void onChange({ resetPinPlayerIds: [player.id] })}>
              Reset PIN
            </Button>
            {isOpen ? (
              <Button variant="danger" disabled={busy} onClick={() => void onChange({ removePlayerIds: [player.id] })}>
                Remove from the room
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function EditHouseholds({ settings: { players }, busy, change }: SectionProps) {
  const [draft, setDraft] = useState<HouseholdMap | null>(null);
  const value =
    draft ?? Object.fromEntries(players.flatMap((p) => (p.household === null ? [] : [[p.id, p.household]])));
  return (
    <Section title="Households" intro="People who live together won't draw each other.">
      <Households people={players.map((p) => ({ id: p.id, name: p.displayName }))} value={value} onChange={setDraft} />
      {draft ? (
        <Button
          size="lg"
          fullWidth
          className="mt-4"
          loading={busy}
          onClick={async () => {
            const updatePlayers = players
              .filter((p) => p.household !== (draft[p.id] ?? null))
              .map((p) => ({ id: p.id, household: draft[p.id] ?? null }));
            if (updatePlayers.length === 0 || (await change({ updatePlayers }))) setDraft(null);
          }}
        >
          Save households
        </Button>
      ) : null}
    </Section>
  );
}

function EditDetails({ settings: { room }, busy, change }: SectionProps) {
  const [draft, setDraft] = useState<Details | null>(null);
  const value = draft ?? toDetails(room);
  return (
    <Section title="Date and house rules">
      <DetailsFields value={value} onChange={(update) => setDraft((old) => update(old ?? toDetails(room)))} />
      <Button
        size="lg"
        fullWidth
        variant="secondary"
        className="mt-5"
        loading={busy}
        disabled={!draft || !detailsReady(value)}
        onClick={async () => {
          if (await change(fromDetails(value))) setDraft(null);
        }}
      >
        Save details
      </Button>
    </Section>
  );
}

function Hints({ code, onError }: { code: string; onError: (message: string) => void }) {
  const [hints, setHints] = useState<ModeratedHint[] | null>(null);

  async function load() {
    try {
      setHints((await api.listHints(code)).hints);
    } catch (e) {
      onError(errorText(e));
    }
  }
  async function toggle(hint: ModeratedHint) {
    try {
      const next = await api.hideHint(code, hint.id, { hidden: !hint.hidden });
      setHints((old) => old?.map((h) => (h.id === next.id ? next : h)) ?? null);
    } catch (e) {
      onError(errorText(e));
    }
  }

  return (
    <Section title="Hints" intro="Hide one that gives too much away. You never see who wrote it or who it's for, but one of these may be meant for you.">
      {hints === null ? (
        <Button variant="secondary" fullWidth onClick={() => void load()}>
          Show the hints
        </Button>
      ) : hints.length === 0 ? (
        <p className="text-muted">No hints yet.</p>
      ) : (
        <ul className="space-y-2">
          {hints.map((hint) => (
            <li key={hint.id} className="flex items-center gap-3 rounded-control bg-card py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-muted">Day {hint.day}{hint.hidden ? ", hidden" : ""}</p>
                <p className={`break-words ${hint.hidden ? "text-muted line-through" : ""}`}>{hint.text}</p>
              </div>
              <Button variant="secondary" onClick={() => void toggle(hint)}>
                {hint.hidden ? "Show" : "Hide"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
