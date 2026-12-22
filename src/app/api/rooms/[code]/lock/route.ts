import { handle } from "@/server/handle";
import { lockRoom } from "@/server/rooms";

export const POST = handle("lockRoom", lockRoom);
