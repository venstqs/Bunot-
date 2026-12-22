import { handle } from "@/server/handle";
import { login } from "@/server/rooms";

export const POST = handle("login", login);
