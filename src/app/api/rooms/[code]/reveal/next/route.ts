import { handle } from "@/server/handle";
import { nextReveal } from "@/server/reveal";

export const POST = handle("nextReveal", nextReveal);
