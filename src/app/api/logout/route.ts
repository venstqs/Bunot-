import { handle } from "@/server/handle";
import { clearedCookie } from "@/server/session";

export const POST = handle("logout", async ({ setCookie }) => {
  setCookie(clearedCookie());
  return {};
});
