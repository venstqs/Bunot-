import { handle } from "@/server/handle";
import { getKeepsake } from "@/server/reveal";

export const GET = handle("getKeepsake", getKeepsake);
