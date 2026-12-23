"use client";

import Link from "next/link";
import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Button, buttonClasses, Chip, ErrorNote, Modal, ProgressBar } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { Me } from "@/lib/contract";
import { cn } from "../lib/cn";
import { addDays, formatLocalDate, roomLine, sleepsUntil } from "../lib/format";
import { CopyButton } from "./CopyButton";
import { FamilyTree } from "./FamilyTree";
import { JoinScreen } from "./JoinScreen";
import { MyPerson } from "./MyPerson";
import { organizerOn } from "./OrganizerPin";
import { AfterTheNight, RevealTonight } from "./RevealNight";
import { RoomNotReady } from "./RoomNotReady";
import { Today } from "./Today";
import { errorText, useRoom } from "./useRoom";
import { WishlistEditor } from "./WishlistEditor";

export function RoomScreen({ code }: { code: string }) {
  const { view, version, refresh, setMe } = useRoom(code);

  if (view.state === "loading" || view.state === "error") {
    return <RoomNotReady view={view} onRetry={() => void refresh()} />;
  }
  if (view.state === "out") {
    return (
      <PageShell size="phone">
        <JoinScreen room={view.room} onIn={setMe} />
      </PageShell>
    );
  }
  return (
    <PageShell size="phone">
      {/* Switching player rebuilds the screen, so nothing of the last person's stays up. */}
      <PlayerHome key={view.me.player.id} me={view.me} version={version} refresh={refresh} setMe={setMe} />
    </PageShell>
  );
}

type HomeProps = {
  me: Me;
  version: number;
  refresh: () => Promise<void>;
  setMe: (me: Me) => void;
};

function PlayerHome({ me, version, refresh, setMe }: HomeProps) {
  const { room, player } = me;
  const reload = () => void refresh();
  return (
    <>
      <PlayingAs me={me} setMe={setMe} />
      {room.status === "setup" || room.status === "joining" ? <BeforeTheDraw me={me} reload={reload} /> : null}
      {room.status === "drawn" || room.status === "hula" ? (
        <TheWeek me={me} version={version} reload={reload} />
      ) : null}
      {room.status === "reveal" ? <RevealTonight me={me} version={version} onChange={reload} /> : null}
      {room.status === "done" ? <AfterTheNight me={me} version={version} /> : null}

      <nav aria-label="Room" className="mt-14 flex flex-wrap gap-2 border-t border-border-subtle pt-6">
        {player.isOrganizer ? (
          <Link href={`/r/${room.code}/organize`} className={buttonClasses({ variant: "secondary" })}>
            Organize the room
          </Link>
        ) : null}
        {room.status !== "setup" && room.status !== "joining" ? (
          <Link href={`/r/${room.code}/tv`} className={buttonClasses({ variant: "secondary" })}>
            TV screen
          </Link>
        ) : null}
        <LogOut isOrganizer={organizerOn(me) !== undefined} refresh={refresh} />
      </nav>
    </>
  );
}

/** Asks the organizer first: a PIN they no longer know would lock them out for good. */
function LogOut({ isOrganizer, refresh }: { isOrganizer: boolean; refresh: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const logOut = () => void api.logout().then(refresh, refresh);
  return (
    <>
      <Button variant="ghost" onClick={() => (isOrganizer ? setAsking(true) : logOut())}>
        Log out
      </Button>
      <Modal
        open={asking}
        onClose={() => setAsking(false)}
        title="Do you know your PIN?"
        description="It's your only way back in, and nobody can reset the organizer's. If you're not sure, choose a new one first, under Organize the room."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAsking(false)}>
              Stay logged in
            </Button>
            <Button onClick={logOut}>Yes, log out</Button>
          </>
        }
      >
        {null}
      </Modal>
    </>
  );
}

function PlayingAs({ me, setMe }: { me: Me; setMe: (me: Me) => void }) {
  const [error, setError] = useState<string | null>(null);
  const { room } = me;
  const sleeps = sleepsUntil(room.exchangeDate, room.timezone);
  return (
    <div className="mb-8">
      <p className="text-sm text-muted">
        {me.room.name}. Playing as <strong className="text-warm">{me.player.displayName}</strong>
      </p>
      {sleeps >= 0 && room.status !== "reveal" && room.status !== "done" ? (
        <p className="mt-1 font-display font-bold text-gold">
          {sleeps === 0 ? "Gifts are today!" : `${sleeps} more ${sleeps === 1 ? "sleep" : "sleeps"} until gifts`}
        </p>
      ) : null}
      {me.canPlayAs.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {me.canPlayAs.map((p) => (
            <Chip
              key={p.id}
              onClick={() =>
                void api.switchPlayer({ playerId: p.id }).then(setMe, (e: unknown) => setError(errorText(e)))
              }
            >
              Switch to {p.displayName}
            </Chip>
          ))}
        </div>
      ) : null}
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

function BeforeTheDraw({ me, reload }: { me: Me; reload: () => void }) {
  const { room, player } = me;
  const joined = room.players.filter((p) => p.hasJoined).length;
  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-condensed text-6xl leading-[0.9] font-extrabold">You&apos;re in.</h1>
        <p className="mt-3 leading-relaxed text-muted">
          {roomLine(room)}.{" "}
          {player.isOrganizer
            ? "Draw names once everyone has joined."
            : "You'll draw a name once the organizer locks the room."}
        </p>
      </header>
      {player.isOrganizer ? (
        <CopyButton
          path={`/r/${room.code}`}
          label="Share the link"
          share={`Join our Secret Santa, ${room.name}. Tap your name:`}
          variant="primary"
          fullWidth
        />
      ) : null}
      {room.wishlists ? <WishlistEditor wishes={me.wishlist} onSaved={reload} /> : null}
      <section>
        <h2 className="text-2xl font-bold">The family tree</h2>
        <p className="mt-1 mb-4 text-muted">
          {joined === room.players.length
            ? "Everyone's here, and the star is lit."
            : "Everyone who joins lights up. The star waits for the last one."}
        </p>
        <FamilyTree players={room.players} meId={player.id} />
        <div className="mt-6">
          <ProgressBar label="Joined so far" value={joined} max={room.players.length} />
        </div>
        <ul className="mt-4 flex flex-wrap gap-2">
          {room.players.map((p) => (
            <li
              key={p.id}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm break-words",
                p.hasJoined ? "bg-elevated" : "border border-dashed border-border-strong text-muted",
              )}
            >
              {p.displayName}
              <span className="sr-only">{p.hasJoined ? ", joined" : ", not yet"}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function TheWeek({ me, version, reload }: { me: Me; version: number; reload: () => void }) {
  const { room } = me;
  const inWeek = room.status === "hula";
  // Stays until they choose to go on, so a refresh never snatches the slip away.
  const [firstLook, setFirstLook] = useState(!me.hasSeenDraw);
  const [tab, setTab] = useState<"today" | "person" | "list">(inWeek && me.hasSeenDraw ? "today" : "person");

  // First things first: nothing else competes with opening your slip.
  if (firstLook) {
    return (
      <div>
        <h1 className="text-center font-condensed text-6xl leading-[0.9] font-extrabold">Names are drawn.</h1>
        <p className="mt-3 mb-8 text-center text-muted">One of these slips is yours. Only you will see it.</p>
        <MyPerson me={me} onSeen={reload} />
        {me.hasSeenDraw ? (
          <Button
            size="lg"
            fullWidth
            className="mt-10"
            onClick={() => {
              setTab(inWeek ? "today" : "person");
              setFirstLook(false);
            }}
          >
            {inWeek ? "Go to today's hint" : "Done"}
          </Button>
        ) : null}
      </div>
    );
  }

  const tabs = [
    ...(inWeek ? [["today", "Today"] as const] : []),
    ["person", "My person"] as const,
    ...(room.wishlists ? [["list", "My wishes"] as const] : []),
  ];
  return (
    <div>
      {/* With only one section there is nothing to switch between. */}
      <div hidden={tabs.length === 1} role="tablist" aria-label="Room sections" className={cn("mb-8 gap-1 rounded-full bg-inset p-1", tabs.length === 1 ? "hidden" : "flex")}>
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls="tab-panel"
            onClick={() => setTab(key)}
            className={cn(
              "min-h-[var(--bunot-touch-min)] flex-1 cursor-pointer rounded-full px-3 text-sm font-semibold",
              tab === key ? "bg-paper text-ink" : "text-muted hover:text-warm",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
        {!inWeek && tab === "person" ? (
          <p className="mb-8 rounded-panel bg-card p-5 leading-relaxed text-muted">
            {room.hulaDays > 0 ? "Guessing Week opens on" : "Gifts and Reveal Night are on"}{" "}
            <strong className="text-warm">{formatLocalDate(addDays(room.exchangeDate, -room.hulaDays))}</strong>.
            Until then, find a gift and write your letter.
          </p>
        ) : null}
        {tab === "today" ? <Today version={version} /> : null}
        {tab === "person" ? <MyPerson me={me} onSeen={reload} /> : null}
        {tab === "list" ? <WishlistEditor wishes={me.wishlist} onSaved={reload} /> : null}
      </div>
    </div>
  );
}
