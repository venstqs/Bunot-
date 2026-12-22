import { handle } from "@/server/handle";
import { getMe } from "@/server/me";

export const GET = handle("getMe", getMe);
