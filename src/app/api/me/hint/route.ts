import { handle } from "@/server/handle";
import { sendHint } from "@/server/hula";

export const POST = handle("sendHint", sendHint);
