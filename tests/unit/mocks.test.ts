import { describe, expect, it } from "vitest";
import { RoomStatus, type RevealState } from "@/lib/contract";
import { createMockClient, mockPlayerId, mockRoom } from "@/lib/mocks";
import { mockAssignments, mockBlockedPairs, mockPlayers } from "@/lib/mocks/data";

const code = mockRoom.code;
const organizer = mockPlayerId("Aunt Baby");

describe("mock family", () => {
  it("is 12 players in one gift cycle that respects the blocked pairs", () => {
    const seen = new Set<string>();
    let at = organizer;
    while (!seen.has(at)) {
      seen.add(at);
      at = mockAssignments.get(at)!;
    }
    expect(seen.size).toBe(12);
    expect(at).toBe(organizer);
    for (const { playerA, playerB } of mockBlockedPairs) {
      expect(mockAssignments.get(playerA)).not.toBe(playerB);
      expect(mockAssignments.get(playerB)).not.toBe(playerA);
    }
  });
});

describe.each(RoomStatus.options)("mock room in status %s", (status) => {
  // Every reply is parsed by the strict contract inside the client, so resolving means valid.
  it("answers every route the status allows and refuses the rest", async () => {
    const drawn = !["setup", "joining"].includes(status);
    for (const { id } of mockPlayers) {
      const client = createMockClient({ status, as: id });
      expect((await client.getRoom(code)).status).toBe(status);
      expect((await client.getMe()).player.id).toBe(id);
      await client.getReveal(code);

      const monito = client.revealMonito();
      if (drawn) expect((await monito).monito.id).toBe(mockAssignments.get(id));
      else await expect(monito).rejects.toMatchObject({ code: "wrong_status" });

      const hula = client.getHula();
      if (status === "hula") expect((await hula).guessCandidates).toHaveLength(11);
      else await expect(hula).rejects.toMatchObject({ code: "wrong_status" });

      const board = client.getLeaderboard(code);
      if (["reveal", "done"].includes(status)) {
        expect((await board).isFinal).toBe(status === "done");
      } else await expect(board).rejects.toMatchObject({ code: "wrong_status" });
    }
    const asOrganizer = createMockClient({ status, as: organizer });
    expect((await asOrganizer.getSettings(code)).players).toHaveLength(12);
    await asOrganizer.listHints(code);
  });

  it("shows a visitor the room and nothing else", async () => {
    const visitor = createMockClient({ status, as: null });
    await expect(visitor.getRoom(code)).resolves.toMatchObject({ code });
    const calls = [
      () => visitor.getMe(),
      () => visitor.revealMonito(),
      () => visitor.getReveal(code),
      () => visitor.getLeaderboard(code),
      () => visitor.getSettings(code),
    ];
    for (const call of calls) await expect(call()).rejects.toMatchObject({ code: "unauthorized" });
  });
});

describe("mock behavior", () => {
  it("allows one hint and one guess per day", async () => {
    const client = createMockClient({ status: "hula" });
    await client.sendHint({ text: "Hello" });
    await client.setGuess({ playerId: organizer });
    expect(await client.getHula()).toMatchObject({
      myHintToday: "Hello",
      myGuessToday: { id: organizer },
    });
    await expect(client.sendHint({ text: "Again" })).rejects.toMatchObject({
      code: "already_done",
    });
    await expect(client.setGuess({ playerId: organizer })).rejects.toMatchObject({
      code: "already_done",
    });
  });

  it("locks a player after five wrong PINs until the organizer resets it", async () => {
    const client = createMockClient({ status: "joining", as: organizer });
    const playerId = mockPlayerId("Grandpa Ben");
    for (const attemptsLeft of [4, 3, 2, 1, 0]) {
      await expect(client.login(code, { playerId, pin: "0000" })).rejects.toMatchObject({
        detail: { attemptsLeft },
      });
    }
    await expect(client.login(code, { playerId, pin: "1234" })).rejects.toMatchObject({
      code: "pin_locked",
    });
    await client.updateRoom(code, { resetPinPlayerIds: [playerId] });
    expect((await client.login(code, { playerId, pin: "9999" })).player.id).toBe(playerId);
  });

  it("goes from creating a room to a finished draw", async () => {
    const client = createMockClient({ as: null });
    await client.createRoom({
      name: "Barkada",
      budgetPhp: 300,
      exchangeDate: "2027-12-20",
      organizer: { displayName: "Ana", pin: "1111" },
      players: [{ displayName: "Ben" }, { displayName: "Carla" }],
    });
    await expect(client.lockRoom(code)).rejects.toMatchObject({ code: "wrong_status" });
    await client.updateRoom(code, { status: "joining" });
    expect((await client.lockRoom(code)).status).toBe("drawn");
    expect((await client.revealMonito()).monito.displayName).toBe("Ben");
  });

  it("lets the organizer choose a new PIN", async () => {
    const organizer = mockPlayerId("Aunt Baby");
    const client = createMockClient({ status: "hula", as: organizer });
    await client.updateRoom(mockRoom.code, { myPin: "7777" });
    await client.logout();
    await expect(client.login(mockRoom.code, { playerId: organizer, pin: "1234" })).rejects.toMatchObject({
      code: "wrong_pin",
    });
    expect((await client.login(mockRoom.code, { playerId: organizer, pin: "7777" })).player.id).toBe(organizer);
  });

  it("keeps organizer routes from other players", async () => {
    const client = createMockClient({ status: "hula" });
    const calls = [
      () => client.getSettings(code),
      () => client.listHints(code),
      () => client.nextReveal(code, { from: null }),
    ];
    for (const call of calls) await expect(call()).rejects.toMatchObject({ code: "forbidden" });
  });

  it("walks all 12 reveals, refuses a double tap, and ends with awards", async () => {
    // Day 5, so the week is complete except the organizer's own last hint and guess.
    const client = createMockClient({ status: "hula", day: 5, as: organizer });
    let state: RevealState = await client.nextReveal(code, { from: null });
    await expect(client.nextReveal(code, { from: null })).rejects.toMatchObject({ code: "stale" });
    const players = new Set<string>();
    let cards = 0;
    while (state.phase === "in_progress") {
      const { card } = state;
      cards += 1;
      players.add(card.player.id);
      if (card.step !== "guess") expect(mockAssignments.get(card.santa.id)).toBe(card.player.id);
      const board = await client.getLeaderboard(code);
      expect(board.awards).toBeNull();
      if (cards === 1) expect(board.entries.every((e) => e.total === 0)).toBe(true);
      state = await client.nextReveal(code, { from: { index: card.index, step: card.step } });
    }
    expect([cards, players.size, state.phase]).toEqual([36, 12, "finished"]);

    const board = await client.getLeaderboard(code);
    // Aunt Luz was right from day 1: 10 + 4 earlier days x 2.
    expect(board.entries.find((e) => e.player.displayName === "Aunt Luz")?.detective).toBe(18);
    expect(board.awards?.bestDetective.map((p) => p.displayName)).toEqual(["Aunt Luz"]);
    // Everyone but Joy, who missed day 2, and the organizer, whose day 5 was still open.
    expect(board.awards?.consistentSanta).toHaveLength(10);
  });
});

describe("special cases listed in docs/CONTRACT.md", () => {
  it("has a hidden hint, an empty wishlist, a missing guess and a missing Liham", async () => {
    const hula = await createMockClient({ status: "hula" }).getHula();
    expect(hula.hintsReceived[0]).toEqual({ day: 1, hidden: true });

    const joy = createMockClient({ status: "drawn", as: mockPlayerId("Joy") });
    expect((await joy.revealMonito()).wishlist).toEqual([]);

    const noGuess = createMockClient({ status: "reveal", revealAt: { index: 1, step: "guess" } });
    expect(await noGuess.getReveal(code)).toMatchObject({ card: { finalGuess: null } });

    const noLiham = createMockClient({ status: "reveal", revealAt: { index: 0, step: "liham" } });
    expect(await noLiham.getReveal(code)).toMatchObject({ card: { liham: null } });
  });
});
