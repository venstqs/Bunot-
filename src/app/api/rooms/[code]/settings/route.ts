import { handle } from "@/server/handle";
import { getSettings } from "@/server/rooms";

export const GET = handle("getSettings", getSettings);
