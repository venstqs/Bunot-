import { handle } from "@/server/handle";
import { getRoom, updateRoom } from "@/server/rooms";

export const GET = handle("getRoom", getRoom);
export const PATCH = handle("updateRoom", updateRoom);
