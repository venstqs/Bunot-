"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ApiRequestError } from "@/lib/api-client";
import {
  LIMITS,
  type HulaView,
  type Leaderboard,
  type Me,
  type PlayerSummary,
  type RevealState,
  type RoomStatus,
  type RoomSummary,
  type Wish,
} from "@/lib/contract";
import { createMockClient, MOCK_PIN, mockPlayerId, mockRoom } from "@/lib/mocks";
import { PageShell } from "@/components/layout/PageShell";
import { ROOM_STATUS_LABEL, formatLocalDate, formatPhp } from "@/components/lib/format";
import { useElderMode } from "@/components/providers/ElderModeProvider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Chip,
  Modal,
  NameGrid,
  PinPad,
  ProgressBar,
  WishlistEmpty,
  WishlistItem,
} from "@/components/ui";

const ROOM_STATUSES: RoomStatus[] = ["setup", "joining", "drawn", "hula", "reveal", "done"];

const SWATCHES = [
  { name: "Evergreen ground", hex: "#0E2619", className: "bg-ground border border-border-strong" },
  { name: "Evergreen panel", hex: "#163625", className: "bg-card border border-border-strong" },
  { name: "Raised green", hex: "#1F4732", className: "bg-elevated border border-border-strong" },
  { name: "Cranberry", hex: "#D42F3F", className: "bg-berry border border-berry" },
  { name: "Star gold", hex: "#F2C14E", className: "bg-gold border border-gold" },
  { name: "Snow", hex: "#FBF7EF", className: "bg-warm border border-border-subtle" },
  { name: "Sage text", hex: "#B8CCBE", className: "bg-muted border border-border-subtle" },
] as const;

const SAMPLE_GUESS_CANDIDATES = [
  "Aunt Baby",
  "Grandpa Ben",
  "Joy",
  "Aunt Luz",
  "Paolo",
] as const;

const SAMPLE_WISHES: Wish[] = [
  {
    position: 1,
    title: "Tote bag",
    note: "Canvas, plain",
    url: "https://example.com/tote-bag",
  },
  {
    position: 2,
    title: "Coffee beans",
    note: "Strong roast, please",
    url: null,
  },
];

type RoomSnapshot = {
  status: RoomStatus;
  room: RoomSummary;
  me: Me;
  hula: HulaView | null;
  reveal: RevealState | null;
  leaderboard: Leaderboard | null;
};

type HealthStatus =
  | { state: "loading" }
  | { state: "ok"; version: string }
  | { state: "error"; message: string };

export function GalleryShowcase() {
  const { isElder, toggleElder } = useElderMode();

  // Live /api/health status
  const [health, setHealth] = useState<HealthStatus>({ state: "loading" });

  // Section 1: Mock room across all 6 statuses
  const [roomStatus, setRoomStatus] = useState<RoomStatus>("joining");
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  // Section 4: Guess chip demo
  const [selectedGuess, setSelectedGuess] = useState<string>("Aunt Baby");
  const [guessLocked, setGuessLocked] = useState(false);

  // Section 6: Live mock PIN pad demo
  const pinClientRef = useRef(createMockClient({ status: "joining", as: null }));
  const [pinValue, setPinValue] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);
  const organizerId = useMemo(() => mockPlayerId("Aunt Baby"), []);

  // Section 8: Editable wishlist feedback
  const [wishActionMessage, setWishActionMessage] = useState<string | null>(null);

  // Section 10: Modal demo
  const [modalOpen, setModalOpen] = useState(false);
  const [modalResult, setModalResult] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as {
          ok?: boolean;
          data?: { contractVersion?: string };
        };
        if (json.ok && json.data?.contractVersion) {
          if (active) setHealth({ state: "ok", version: json.data.contractVersion });
        } else {
          throw new Error("Unexpected payload");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setHealth({
            state: "error",
            message: err instanceof Error ? err.message : "Health check failed",
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const asPlayer =
      roomStatus === "hula" ? mockPlayerId("Mark") : mockPlayerId("Aunt Baby");
    const client = createMockClient({ status: roomStatus, as: asPlayer });

    Promise.all([
      client.getRoom(mockRoom.code),
      client.getMe(),
      roomStatus === "hula" ? client.getHula() : Promise.resolve(null),
      roomStatus === "reveal" ? client.getReveal(mockRoom.code) : Promise.resolve(null),
      roomStatus === "done" ? client.getLeaderboard(mockRoom.code) : Promise.resolve(null),
    ])
      .then(([room, me, hula, reveal, leaderboard]) => {
        if (!active) return;
        setSnapshot({ status: roomStatus, room, me, hula, reveal, leaderboard });
        setSnapshotError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setSnapshotError(err instanceof Error ? err.message : "Could not load mock room.");
      });

    return () => {
      active = false;
    };
  }, [roomStatus]);

  const handlePinComplete = async (pin: string) => {
    setPinBusy(true);
    setPinError(null);
    setPinSuccess(null);
    try {
      const me = await pinClientRef.current.login(mockRoom.code, {
        playerId: organizerId,
        pin,
      });
      setPinSuccess(`PIN accepted! Signed in as ${me.player.displayName}.`);
      setPinValue("");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.code === "wrong_pin" && err.detail.attemptsLeft !== undefined) {
          setPinError(
            `Wrong PIN. ${err.detail.attemptsLeft} ${
              err.detail.attemptsLeft === 1 ? "attempt" : "attempts"
            } left.`,
          );
        } else {
          setPinError(err.message);
        }
      } else {
        setPinError("Could not check PIN.");
      }
      setPinValue("");
    } finally {
      setPinBusy(false);
    }
  };

  const resetPinDemo = () => {
    pinClientRef.current = createMockClient({ status: "joining", as: null });
    setPinValue("");
    setPinError(null);
    setPinSuccess(null);
  };

  const joinedCount = snapshot
    ? snapshot.room.players.filter((p) => p.hasJoined).length
    : 0;
  const totalCount = snapshot ? snapshot.room.players.length : 12;
  const selectedPlayer: PlayerSummary | null =
    snapshot?.room.players.find((p) => p.id === selectedPlayerId) ?? null;

  return (
    <PageShell size="standard" className="space-y-8">
      {/* Header */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="gold">Phase 0 Foundation</Badge>
          {health.state === "loading" ? (
            <Badge tone="navy">Checking API health…</Badge>
          ) : health.state === "ok" ? (
            <Badge tone="success">API Health: Contract v{health.version}</Badge>
          ) : (
            <Badge tone="danger">API Health error: {health.message}</Badge>
          )}
        </div>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-warm sm:text-4xl">
          Component Gallery
        </h1>
        <p className="text-base leading-relaxed text-muted">
          Every Bunot! design token, UI component, and Dela Cruz family mock room status —
          built phones-first at 360px with 44px+ touch targets and accessible contrast.
        </p>

        {isElder ? (
          <Card variant="highlight" padding="sm">
            <p className="text-sm font-semibold text-[var(--bunot-gold-soft-text)]">
              Elder Mode is active — larger typography, 52px+ minimum touch targets, and a
              1-column NameGrid.
            </p>
          </Card>
        ) : null}
      </section>

      {/* Section 1: Mock Room Across All 6 Statuses */}
      <section aria-labelledby="section-mock-room" className="space-y-4">
        <div>
          <h2 id="section-mock-room" className="font-display text-xl font-bold text-warm">
            1. Live mock room (all 6 statuses)
          </h2>
          <p className="mt-1 text-sm text-muted">
            Powered by <code>createMockClient</code> in a Client Component. No secret giftee,
            hint giver, or letter text is displayed.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Room status switcher">
          {ROOM_STATUSES.map((status) => (
            <Chip
              key={status}
              selected={roomStatus === status}
              onClick={() => setRoomStatus(status)}
            >
              {ROOM_STATUS_LABEL[status]} ({status})
            </Chip>
          ))}
        </div>

        {snapshotError ? (
          <Card variant="inset" padding="md">
            <p role="alert" className="text-sm font-medium text-[var(--bunot-danger-text)]">
              {snapshotError}
            </p>
          </Card>
        ) : snapshot ? (
          <Card variant="default" padding="md" className="space-y-5">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{snapshot.room.name}</CardTitle>
                <Badge tone="gold">{ROOM_STATUS_LABEL[snapshot.status]}</Badge>
              </div>
              <CardDescription>
                Room code <strong className="text-warm">{snapshot.room.code}</strong> · Budget{" "}
                <strong className="text-warm">{snapshot.room.budgetPhp === null ? "None" : formatPhp(snapshot.room.budgetPhp)}</strong> ·
                Exchange{" "}
                <strong className="text-warm">
                  {formatLocalDate(snapshot.room.exchangeDate)}
                </strong>
              </CardDescription>
            </CardHeader>

            <ProgressBar
              value={joinedCount}
              max={totalCount}
              label="Players joined"
              valueLabel={`${joinedCount} of ${totalCount}`}
            />

            {/* Status-specific safe preview */}
            {snapshot.status === "hula" && snapshot.hula ? (
              <Card variant="inset" padding="sm" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-warm">
                    Guessing Week preview ({snapshot.me.player.displayName})
                  </span>
                  <Badge tone="info">
                    Day {snapshot.hula.day} of {snapshot.hula.totalDays}
                  </Badge>
                </div>
                <ProgressBar
                  variant="steps"
                  value={snapshot.hula.day}
                  max={snapshot.hula.totalDays}
                  label="Guessing Week progress"
                  valueLabel={`Day ${snapshot.hula.day}/${snapshot.hula.totalDays}`}
                />
                <p className="text-sm text-warm">{snapshot.hula.prompt.textEn}</p>
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Anonymous hints received (no giver shown)
                  </p>
                  {snapshot.hula.hintsReceived.map((hint) => (
                    <div
                      key={hint.day}
                      className="rounded-lg border border-border-subtle bg-card px-3 py-2 text-sm"
                    >
                      <span className="font-semibold text-gold">Day {hint.day}: </span>
                      {hint.hidden ? (
                        <span className="italic text-muted">Hidden by organizer</span>
                      ) : (
                        <span className="text-warm">{hint.text}</span>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}

            {snapshot.status === "reveal" && snapshot.reveal?.phase === "in_progress" ? (
              <Card variant="inset" padding="sm" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-warm">
                    Reveal Night — Step: {snapshot.reveal.card.step}
                  </span>
                  <Badge tone="gold">
                    Card {snapshot.reveal.card.index + 1} of {snapshot.reveal.total}
                  </Badge>
                </div>
                <p className="text-sm text-warm">
                  Player: <strong>{snapshot.reveal.card.player.displayName}</strong>
                </p>
                <p className="text-sm text-muted">
                  Final guess:{" "}
                  <strong className="text-warm">
                    {snapshot.reveal.card.finalGuess?.displayName ?? "No guess submitted"}
                  </strong>
                </p>
                <p className="text-xs text-muted">
                  Santa and letter fields are absent from this step payload so they cannot leak.
                </p>
              </Card>
            ) : null}

            {snapshot.status === "done" && snapshot.leaderboard ? (
              <Card variant="inset" padding="sm" className="space-y-3">
                <p className="font-display text-sm font-bold text-warm">
                  Final leaderboard &amp; awards
                </p>
                <div className="space-y-1.5">
                  {snapshot.leaderboard.entries.slice(0, 3).map((entry, idx) => (
                    <div
                      key={entry.player.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-card px-3 py-2 text-sm"
                    >
                      <span className="min-w-0 truncate text-warm">
                        <strong className="text-gold">#{idx + 1}</strong>{" "}
                        {entry.player.displayName}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-gold">
                        {entry.total} pts
                      </span>
                    </div>
                  ))}
                </div>
                {snapshot.leaderboard.awards ? (
                  <div className="space-y-2 pt-1">
                    <div className="rounded-lg border border-[var(--bunot-border-gold)] bg-[var(--bunot-gold-soft)] px-3 py-2 text-xs">
                      <span className="font-semibold text-[var(--bunot-gold-soft-text)]">
                        Best Detective:{" "}
                      </span>
                      <span className="text-warm break-words">
                        {snapshot.leaderboard.awards.bestDetective
                          .map((p) => p.displayName)
                          .join(", ") || "—"}
                      </span>
                    </div>
                    <div className="rounded-lg border border-[var(--bunot-info-border)] bg-[var(--bunot-info-bg)] px-3 py-2 text-xs">
                      <span className="font-semibold text-[var(--bunot-info-text)]">
                        Ninja Santa:{" "}
                      </span>
                      <span className="text-warm break-words">
                        {snapshot.leaderboard.awards.ninjaSanta
                          .map((p) => p.displayName)
                          .join(", ") || "—"}
                      </span>
                    </div>
                    <div className="rounded-lg border border-[var(--bunot-success-border)] bg-[var(--bunot-success-bg)] px-3 py-2 text-xs">
                      <span className="font-semibold text-[var(--bunot-success-text)]">
                        Consistent Santa:{" "}
                      </span>
                      <span className="text-warm break-words">
                        {snapshot.leaderboard.awards.consistentSanta
                          .map((p) => p.displayName)
                          .join(", ") || "—"}
                      </span>
                    </div>
                  </div>
                ) : null}
              </Card>
            ) : null}

            {/* Full 12-player NameGrid */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-display text-sm font-bold text-warm">
                  12-player NameGrid (tap any name)
                </p>
                {selectedPlayer ? (
                  <Badge tone="gold" size="sm">
                    Selected: {selectedPlayer.displayName}
                  </Badge>
                ) : null}
              </div>
              <NameGrid
                players={snapshot.room.players}
                selectedId={selectedPlayerId}
                onSelect={(player) => setSelectedPlayerId(player.id)}
              />
            </div>
          </Card>
        ) : (
          <Card variant="inset" padding="md">
            <p className="text-sm text-muted">Loading mock room…</p>
          </Card>
        )}
      </section>

      {/* Section 2: Design Tokens & Typography */}
      <section aria-labelledby="section-tokens" className="space-y-4">
        <h2 id="section-tokens" className="font-display text-xl font-bold text-warm">
          2. Design tokens &amp; typography
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SWATCHES.map((swatch) => (
            <div
              key={swatch.hex}
              className="rounded-xl border border-border-subtle bg-card p-3"
            >
              <div className={`h-12 w-full rounded-lg ${swatch.className}`} />
              <p className="mt-2 text-sm font-semibold text-warm">{swatch.name}</p>
              <p className="text-xs font-mono text-muted">{swatch.hex}</p>
            </div>
          ))}
        </div>

        <Card variant="default" padding="md" className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Heading font — Bricolage Grotesque
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-warm">
              Sino kaya ang Santa mo?
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Body font — Inter
            </p>
            <p className="mt-1 text-base leading-relaxed text-muted">
              Warm, high-contrast copy designed to read clearly on small Android phones and
              across the living room TV during Reveal Night.
            </p>
          </div>
          <div className="pt-1">
            <Button variant="secondary" onClick={toggleElder}>
              {isElder ? "Turn off Elder Mode (Big text)" : "Preview Elder Mode (Big text)"}
            </Button>
          </div>
        </Card>
      </section>

      {/* Section 3: Buttons */}
      <section aria-labelledby="section-buttons" className="space-y-4">
        <h2 id="section-buttons" className="font-display text-xl font-bold text-warm">
          3. Buttons
        </h2>

        <Card variant="default" padding="md" className="space-y-4">
          <div className="flex flex-wrap gap-2.5">
            <Button variant="primary">Primary gold</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="primary" size="lg">
              Large CTA
            </Button>
            <Button variant="secondary" loading>
              Loading…
            </Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>
          <Button variant="primary" fullWidth>
            Full-width mobile action
          </Button>
        </Card>
      </section>

      {/* Section 4: Chips & Badges */}
      <section aria-labelledby="section-chips" className="space-y-4">
        <h2 id="section-chips" className="font-display text-xl font-bold text-warm">
          4. Chips &amp; badges
        </h2>

        <Card variant="default" padding="md" className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-semibold text-warm">
              Guess chips {guessLocked ? "(Locked in)" : "(Tap a name)"}
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_GUESS_CANDIDATES.map((name) => (
                <Chip
                  key={name}
                  selected={selectedGuess === name}
                  locked={guessLocked && selectedGuess === name}
                  disabled={guessLocked && selectedGuess !== name}
                  onClick={() => setSelectedGuess(name)}
                >
                  {name}
                </Chip>
              ))}
            </div>
            <div className="mt-3">
              <Button
                variant={guessLocked ? "secondary" : "primary"}
                onClick={() => setGuessLocked((prev) => !prev)}
              >
                {guessLocked ? "Unlock demo guess" : `Lock in ${selectedGuess}`}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-4">
            <Badge tone="gold">Gold highlight</Badge>
            <Badge tone="navy">Neutral navy</Badge>
            <Badge tone="success">Joined / Sent</Badge>
            <Badge tone="danger">Locked / Error</Badge>
            <Badge tone="info">Kid / Info</Badge>
          </div>
        </Card>
      </section>

      {/* Section 5: Cards */}
      <section aria-labelledby="section-cards" className="space-y-4">
        <h2 id="section-cards" className="font-display text-xl font-bold text-warm">
          5. Cards
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Card variant="default" padding="md">
            <CardTitle>Default card</CardTitle>
            <CardDescription className="mt-1">
              The room&apos;s panel: evergreen (#163625), no border.
            </CardDescription>
          </Card>

          <Card variant="elevated" padding="md">
            <CardTitle>Elevated card</CardTitle>
            <CardDescription className="mt-1">
              Higher surface (#1F4732) for active selections and panels.
            </CardDescription>
          </Card>

          <Card variant="highlight" padding="md">
            <CardTitle>Highlight card</CardTitle>
            <CardDescription className="mt-1">
              A panel with a thin gold edge, for the step that matters now.
            </CardDescription>
          </Card>

          <Card variant="paper" padding="md" className="sm:col-span-2">
            <CardTitle>Paper card</CardTitle>
            <CardDescription className="mt-1">
              Snow paper (#FBF7EF) with evergreen ink, for what a player keeps: their giftee, a letter.
            </CardDescription>
          </Card>

          <Card variant="inset" padding="md">
            <CardTitle>Inset card</CardTitle>
            <CardDescription className="mt-1">
              A quieter area inside a panel (#12301F).
            </CardDescription>
          </Card>
        </div>
      </section>

      {/* Section 6: PIN Pad */}
      <section aria-labelledby="section-pin" className="space-y-4">
        <h2 id="section-pin" className="font-display text-xl font-bold text-warm">
          6. PIN pad (live mock verification)
        </h2>

        <Card variant="default" padding="md" className="space-y-4">
          <PinPad
            value={pinValue}
            onChange={(next) => {
              setPinValue(next);
              if (pinError) setPinError(null);
            }}
            onComplete={handlePinComplete}
            loading={pinBusy}
            error={pinError}
            label="Test Aunt Baby's PIN"
            helperText={`Hint: mock PIN is ${MOCK_PIN}. Try a wrong PIN to see attempts left (locks after ${LIMITS.pinAttempts}).`}
          />

          {pinSuccess ? (
            <div className="rounded-xl border border-[var(--bunot-success-border)] bg-[var(--bunot-success-bg)] px-4 py-3 text-center text-sm font-semibold text-[var(--bunot-success-text)]">
              {pinSuccess}
            </div>
          ) : null}

          <div className="flex justify-center">
            <Button variant="ghost" onClick={resetPinDemo}>
              Reset PIN demo
            </Button>
          </div>
        </Card>
      </section>

      {/* Section 7: Wishlist Items */}
      <section aria-labelledby="section-wishlist" className="space-y-4">
        <h2 id="section-wishlist" className="font-display text-xl font-bold text-warm">
          7. Wishlist items
        </h2>

        <Card variant="default" padding="md" className="space-y-3">
          {SAMPLE_WISHES.map((wish, idx) => (
            <WishlistItem
              key={wish.position}
              wish={wish}
              editable={idx === 1}
              onEdit={(w) => setWishActionMessage(`Edit tapped for "${w.title}"`)}
              onRemove={(w) => setWishActionMessage(`Remove tapped for "${w.title}"`)}
            />
          ))}
          {wishActionMessage ? (
            <p className="text-xs font-semibold text-[var(--bunot-gold-soft-text)]">
              {wishActionMessage}
            </p>
          ) : null}
          <WishlistEmpty playerName="Uncle Rey" />
        </Card>
      </section>

      {/* Section 8: Progress Bars */}
      <section aria-labelledby="section-progress" className="space-y-4">
        <h2 id="section-progress" className="font-display text-xl font-bold text-warm">
          8. Progress bars
        </h2>

        <Card variant="default" padding="md" className="space-y-5">
          <ProgressBar
            value={8}
            max={12}
            label="Family joined"
            valueLabel="8 of 12 joined"
          />
          <ProgressBar
            variant="steps"
            value={3}
            max={5}
            label="Guessing Week"
            valueLabel="Day 3 of 5"
          />
        </Card>
      </section>

      {/* Section 9: Modal */}
      <section aria-labelledby="section-modal" className="space-y-4">
        <h2 id="section-modal" className="font-display text-xl font-bold text-warm">
          9. Modal
        </h2>

        <Card variant="default" padding="md">
          <CardContent className="mt-0">
            <CardDescription>
              Bottom sheet on phones, centered dialog on larger screens. Supports Escape key,
              backdrop click, and focus restoration.
            </CardDescription>
          </CardContent>
          <CardFooter>
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              Open sample modal
            </Button>
            {modalResult ? <Badge tone="success">{modalResult}</Badge> : null}
          </CardFooter>
        </Card>

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Lock Dela Cruz Family Christmas?"
          description="Once locked, the server draws one secret gift cycle and no new players can be added."
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setModalResult("Confirmed in demo");
                  setModalOpen(false);
                }}
              >
                Lock &amp; draw
              </Button>
            </>
          }
        >
          <Card variant="inset" padding="sm">
            <p className="text-sm text-muted">
              12 players ready · 2 blocked pairs active · Room code{" "}
              <strong className="text-warm">PASKX</strong>.
            </p>
          </Card>
        </Modal>
      </section>
    </PageShell>
  );
}
