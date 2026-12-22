import { handle } from "@/server/handle";
import { getLeaderboard } from "@/server/reveal";

export const GET = handle("getLeaderboard", getLeaderboard);
