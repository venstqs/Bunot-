import { handle } from "@/server/handle";
import { switchPlayer } from "@/server/me";

export const POST = handle("switchPlayer", switchPlayer);
