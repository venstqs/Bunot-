import { handle } from "@/server/handle";
import { cronHula } from "@/server/hula";

export const GET = handle("cronHula", cronHula);
