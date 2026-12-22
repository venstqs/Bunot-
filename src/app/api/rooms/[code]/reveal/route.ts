import { handle } from "@/server/handle";
import { getReveal } from "@/server/reveal";

export const GET = handle("getReveal", getReveal);
