import { handle } from "@/server/handle";
import { hideHint } from "@/server/hula";

export const PATCH = handle("hideHint", hideHint);
