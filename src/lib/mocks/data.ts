import type { Prompt, RoomStatus, WishInput } from "../contract";

/**
 * The Dela Cruz family room: 12 made-up players, one consistent story across every status.
 * Antigravity may add cases here.
 */
export type MockPlayer = {
  id: string;
  displayName: string;
  isOrganizer: boolean;
  isKid: boolean;
  managedBy: string | null;
  household: number | null;
  wishes: WishInput[];
};
export type MockHint = {
  id: string;
  giverId: string;
  receiverId: string;
  day: number;
  text: string;
  hidden: boolean;
};
export type MockGuess = { guesserId: string; santaId: string; day: number };

const uuid = (group: number, n: number) =>
  `00000000-0000-4000-8${String(group).padStart(3, "0")}-${String(n).padStart(12, "0")}`;

const wish = (title: string, note: string | null = null, url: string | null = null) => ({
  title,
  note,
  url,
});

const roster: [name: string, wishes: WishInput[], isKid?: boolean][] = [
  ["Aunt Baby", [wish("Hand towels", "Any color but white"), wish("Coffee beans", "Strong roast, please")]],
  ["Grandma Nena", [wish("Warm slippers", "Size 6"), wish("Large-print crossword book")]],
  ["Grandpa Ben", [wish("Fishing hat")]],
  ["Uncle Boy", [wish("Barbecue tongs"), wish("Basketball socks", "Size 10"), wish("Car freshener")]],
  ["Joy", [wish("Tote bag", "Canvas, plain", "https://example.com/tote-bag")]],
  ["Mark", [wish("USB-C cable", "2 meters"), wish("Mechanical pencil")]],
  ["Aunt Luz", [wish("Potted plant", "Low light")]],
  ["Junior", [wish("Toy dinosaur", "The green one!"), wish("Stickers")], true],
  ["Bea", [wish("Watercolor set"), wish("Hair clips"), wish("Milk tea voucher")]],
  ["Uncle Rey", []],
  ["Maria Cristina Villanueva-Santos", [wish("Scented candle", "Vanilla or lavender")]],
  ["Paolo", [wish("Phone stand"), wish("Notebook", "Dotted, A5")]],
];

export const mockPlayers: MockPlayer[] = roster.map(([displayName, wishes, isKid = false], i) => ({
  id: uuid(1, i + 1),
  displayName,
  isOrganizer: i === 0,
  isKid,
  managedBy: displayName === "Junior" ? uuid(1, 5) : null,
  household: displayName.startsWith("Grand") ? 1 : null,
  wishes,
}));

const pid = (i: number) => mockPlayers[i]!.id;

/** Gift chain as roster positions: each gives to the next, and the last gives to the first. */
const chain = [0, 7, 3, 10, 5, 1, 8, 2, 11, 6, 4, 9];

/** giver id -> receiver id */
export const mockAssignments = new Map(
  chain.map((giver, i) => [pid(giver), pid(chain[(i + 1) % chain.length]!)]),
);

export const mockBlockedPairs = [
  { playerA: pid(1), playerB: pid(2) },
  { playerA: pid(3), playerB: pid(6) },
];

export const mockPrompts: Prompt[] = (
  [
    ["Share something you both like.", "Magbigay ng bagay na pareho n'yong gusto."],
    ["Describe yourself as a snack.", "Kung merienda ka, ano ka at bakit?"],
    ["Hint at your favorite song.", "Mag-hint tungkol sa paborito mong kanta."],
    ["Recall a moment you shared.", "Mag-share ng moment na magkasama kayo."],
    ["Give your biggest hint yet!", "Last na 'to, ibigay na ang pinakamalaking hint!"],
  ] as const
).map(([textEn, textTl], i) => ({ id: uuid(2, i + 1), textEn, textTl }));

const hintTexts = [
  "We both like our coffee strong.",
  "If I were a snack, I'd be sweet with a little crunch.",
  "My favorite song is always on at karaoke night.",
  "We sat next to each other at the last reunion.",
  "You once borrowed my umbrella, and I have not forgotten.",
  "I always get to the spring rolls first.",
  "I'm older than you think.",
];

export const MOCK_HULA_DAYS = 5;
const hulaDays = Array.from({ length: MOCK_HULA_DAYS }, (_, d) => d + 1);

export const mockHints: MockHint[] = mockPlayers.flatMap((p, i) =>
  hulaDays
    // Joy missed day 2, so not everyone is a Consistent Santa.
    .filter((day) => !(i === 4 && day === 2))
    .map((day) => ({
      id: uuid(3, i * 10 + day),
      giverId: p.id,
      receiverId: mockAssignments.get(p.id)!,
      day,
      text: hintTexts[(i * 3 + day) % hintTexts.length]!,
      // Hidden by the organizer: Mark sees his day 1 hint as hidden.
      hidden: i === 10 && day === 1,
    })),
);

/** First day each player guessed right, by roster position; 0 means never. */
const rightFrom = [3, 0, 5, 2, 0, 4, 1, 0, 3, 0, 5, 0];

const santaOf = (playerId: string) =>
  [...mockAssignments].find(([, receiver]) => receiver === playerId)![0];

export const mockGuesses: MockGuess[] = mockPlayers.flatMap((p, i) => {
  if (i === 9) return []; // Uncle Rey never guesses: the "no final guess" card.
  const santa = santaOf(p.id);
  const others = mockPlayers.filter((o) => o.id !== p.id && o.id !== santa);
  const from = rightFrom[i]!;
  return hulaDays.map((day) => ({
    guesserId: p.id,
    day,
    santaId: from > 0 && day >= from ? santa : others[(i * 5 + day * 3) % others.length]!.id,
  }));
});

/** By giver id. Uncle Rey wrote none: the "no Liham" card. */
export const mockLihams = new Map(
  mockPlayers
    .filter((_, i) => i !== 9)
    .map((p, i) => [
      p.id,
      i % 2 === 0
        ? "Thank you for everything you did for the family this year. You have no idea how much it meant to all of us. We love you!"
        : "Thank you for always making room at the table and for laughing at my jokes. Merry Christmas!",
    ]),
);

export const mockRoom = {
  code: "PASKX",
  name: "Dela Cruz Family Christmas",
  budgetPhp: 500,
  wishlists: true,
  exchangeDate: "2027-12-24",
  hulaDays: MOCK_HULA_DAYS,
  timezone: "Asia/Manila",
};

/** How many players, in roster order, have set a PIN at each status. */
export const mockJoinedCount: Record<RoomStatus, number> = {
  setup: 1,
  joining: 8,
  drawn: 12,
  hula: 12,
  reveal: 12,
  done: 12,
};

export const MOCK_FAMILY_KEY = uuid(4, 1);

/** Every mock player's PIN. */
export const MOCK_PIN = "1234";
export const MOCK_TODAY = 3;

export const mockPlayerId = (name: string) => {
  const player = mockPlayers.find((p) => p.displayName === name);
  if (!player) throw new Error(`No mock player named ${name}`);
  return player.id;
};

let created = 0;
export const newMockId = () => uuid(9, ++created);
