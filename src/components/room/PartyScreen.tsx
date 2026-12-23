"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Button, buttonClasses, Confetti, ErrorNote, NameGrid } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { Me, PlayerSummary, RoomSummary } from "@/lib/contract";
import { cn } from "../lib/cn";
import { pause, prefersLessMotion } from "../lib/motion";
import { playPick, playTick } from "../lib/sound";
import { useStored } from "../lib/useStored";
import { FamilyTree } from "./FamilyTree";
import { PinEntry } from "./JoinScreen";
import { MyPerson } from "./MyPerson";
import { organizerOn, ProveOrganizerPin } from "./OrganizerPin";
import { RoomNotReady } from "./RoomNotReady";
import { errorText, useRoom } from "./useRoom";

const TITLE = "font-condensed text-6xl leading-[0.9] font-extrabold break-words";

/**
 * Party Mode: one phone goes around the room. Every turn starts with that person's own PIN and ends
 * with them signed out, so it keeps the same secrets as a phone each.
 */
export function PartyScreen({ code }: { code: string }) {
  const { view, refresh, setMe } = useRoom(code);
  /** Who drew on this phone. Kept here, because the room never says who has looked. */
  const [stored, store] = useStored(`bunot:party:${code}`);
  const drawn = stored?.split(" ") ?? [];
  // Only a PIN typed here starts a turn, not whoever was signed in before the party.
  const [turn, setTurn] = useState<string | null>(null);
  /** The organizer is typing their PIN, before this phone signs them out. */
  const [proving, setProving] = useState(false);
  /** The kids this grown-up still has to draw for. */
  const [kids, setKids] = useState<Me["canPlayAs"]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (view.state === "loading" || view.state === "error") {
    return <RoomNotReady view={view} onRetry={() => void refresh()} />;
  }

  function startTurn(me: Me, kidsAfter: Me["canPlayAs"]) {
    setTurn(me.player.id);
    setKids(kidsAfter);
    setMe(me);
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const signOut = () =>
    run(async () => {
      await api.logout();
      await refresh();
      setTurn(null);
      setProving(false);
    });
  function endTurn(playerId: string) {
    store([...new Set([...drawn, playerId])].join(" "));
    const [kid, ...rest] = kids;
    if (kid) void run(async () => startTurn(await api.switchPlayer({ playerId: kid.id }), rest));
    else void signOut();
  }

  const room = view.state === "in" ? view.me.room : view.room;
  let content: ReactNode;
  if (room.status !== "drawn" && room.status !== "hula") {
    const isEarly = room.status === "setup" || room.status === "joining";
    content = (
      <>
        <h1 className={TITLE}>{isEarly ? "Draw names first" : "The slips are put away"}</h1>
        <p className="mt-4 mb-8 text-lg leading-relaxed text-muted">
          {isEarly
            ? "Party Mode is for opening your slips on one phone. The organizer locks the room and draws, then it can go around."
            : "Reveal Night has started, so there is nothing left to draw."}
        </p>
        <Link href={`/r/${code}`} className={buttonClasses({ size: "lg" })}>
          Go to the room
        </Link>
      </>
    );
  } else if (view.state === "out") {
    content = (
      <WhosNext
        room={room}
        drawn={drawn}
        onIn={(me) => startTurn(me, me.canPlayAs.filter((p) => !drawn.includes(p.id)))}
      />
    );
  } else if (view.me.player.id !== turn) {
    const organizer = organizerOn(view.me);
    content = proving && organizer ? (
      <ProveOrganizerPin
        code={code}
        organizerId={organizer.id}
        onReady={signOut}
        onBack={() => setProving(false)}
      />
    ) : (
      <>
        <h1 className={TITLE}>One phone, everyone draws</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">
          Pass this phone around. Each person taps their name, sets a PIN, opens their slip, hides it and
          hands the phone on.
        </p>
        <p className="mt-4 mb-8 leading-relaxed text-muted">
          Starting signs {view.me.player.displayName} out of this phone. The same PIN gets back in.
        </p>
        <Button size="lg" fullWidth loading={busy} onClick={() => (organizer ? setProving(true) : void signOut())}>
          Start Party Mode
        </Button>
      </>
    );
  } else {
    const { me } = view;
    content = (
      <>
        <h1 className={cn(TITLE, "text-center")}>{me.player.displayName}</h1>
        <p className="mt-3 mb-8 text-center text-muted">
          {me.hasSeenDraw
            ? "Look as long as you like, then hide it before you hand it over."
            : "One of these slips is yours. Only you should see it."}
        </p>
        <MyPerson
          key={me.player.id}
          me={me}
          onSeen={() => void refresh()}
          handOver={{
            label: kids[0] ? `Hide it, then draw for ${kids[0].displayName}` : "Hide it and pass it on",
            busy,
            go: () => endTurn(me.player.id),
          }}
        />
      </>
    );
  }
  return (
    <PageShell size="phone">
      {content}
      <div className="mt-4">
        <ErrorNote>{error}</ErrorNote>
      </div>
    </PageShell>
  );
}

/** How many names flick past before one is picked. */
const HOPS = 20;

function WhosNext({ room, drawn, onIn }: { room: RoomSummary; drawn: string[]; onIn: (me: Me) => void }) {
  const [player, setPlayer] = useState<PlayerSummary | null>(null);
  const [roll, setRoll] = useState<{ name: string; landed: boolean } | null>(null);
  const left = room.players.filter((p) => !drawn.includes(p.id));
  const done = room.players.filter((p) => drawn.includes(p.id));

  async function pick() {
    // Grown-ups first: a kid someone plays for comes right after them anyway.
    const grownUps = left.filter((p) => !p.isKid);
    const pool = grownUps.length > 0 ? grownUps : left;
    const winner = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && !prefersLessMotion()) {
      for (let hop = HOPS; hop > 0; hop--) {
        setRoll({ name: pool[(winner + hop) % pool.length]!.displayName, landed: false });
        playTick();
        await pause(60 + 260 * (1 - hop / HOPS) ** 3); // Slows down like a wheel.
      }
    }
    setRoll({ name: pool[winner]!.displayName, landed: true });
    playPick();
    await pause(1_200);
    setPlayer(pool[winner]!);
    setRoll(null);
  }

  if (player) {
    return (
      <PinEntry
        key={player.id}
        code={room.code}
        player={player}
        onIn={onIn}
        onBack={() => setPlayer(null)}
        kidNote={`Go back and tap the grown-up. ${player.displayName} draws right after them.`}
      />
    );
  }

  if (roll) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-lg text-muted">And next is…</p>
        <p
          key={roll.landed ? "landed" : "rolling"}
          aria-hidden={!roll.landed}
          role={roll.landed ? "status" : undefined}
          className={cn(
            "mt-3 w-full font-condensed text-7xl leading-[0.9] font-extrabold break-words",
            roll.landed && "text-gold motion-safe:animate-[bunot-stamp_0.35s_cubic-bezier(.2,1.4,.4,1)]",
          )}
        >
          {roll.name}
        </p>
      </div>
    );
  }

  const tree = (
    <FamilyTree players={room.players.map((p) => ({ ...p, hasJoined: drawn.includes(p.id) }))} meId="" />
  );
  const lookAgain = (
    <section className="mt-12">
      <h2 className="text-2xl font-bold">Already drew here</h2>
      <p className="mt-1 mb-4 text-muted">Tap a name to look again. It takes that person&apos;s PIN.</p>
      <NameGrid ariaLabel="Already drew here" showJoinStatus={false} players={done} onSelect={setPlayer} />
    </section>
  );

  if (left.length === 0) {
    return (
      <div>
        <h1 className={TITLE}>Everyone has drawn.</h1>
        <p className="mt-3 mb-6 text-muted">
          The star is lit. From here, each person opens the family link on their own phone and types the PIN
          they just made.
        </p>
        <div className="relative">
          {tree}
          <Confetti />
        </div>
        <Link href={`/r/${room.code}`} className={buttonClasses({ size: "lg", fullWidth: true, className: "mt-8" })}>
          Go to the room
        </Link>
        {lookAgain}
      </div>
    );
  }
  return (
    <div>
      <p className="text-muted">
        {room.name}. {done.length} of {room.players.length} drew on this phone.
      </p>
      <h1 className={cn(TITLE, "mt-2")}>Who&apos;s next?</h1>
      <p className="mt-3 text-muted">Tap your name. If you already drew on your own phone, sit this one out.</p>
      <Button variant="secondary" size="lg" fullWidth className="mt-6" onClick={() => void pick()}>
        Let the phone pick
      </Button>
      <NameGrid className="mt-4" showJoinStatus={false} players={left} onSelect={setPlayer} />
      {done.length > 0 ? (
        <>
          {lookAgain}
          <div className="mt-10">{tree}</div>
        </>
      ) : null}
    </div>
  );
}
