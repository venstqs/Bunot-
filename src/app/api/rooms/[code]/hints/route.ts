import { handle } from "@/server/handle";
import { listHints } from "@/server/hula";

export const GET = handle("listHints", listHints);
