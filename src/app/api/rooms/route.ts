import { handle } from "@/server/handle";
import { createRoom } from "@/server/rooms";

export const POST = handle("createRoom", createRoom);
