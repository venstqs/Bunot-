import { handle } from "@/server/handle";
import { revealMonito } from "@/server/me";

export const POST = handle("revealMonito", revealMonito);
