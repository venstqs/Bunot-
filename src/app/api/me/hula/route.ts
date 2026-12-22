import { handle } from "@/server/handle";
import { getHula } from "@/server/hula";

export const GET = handle("getHula", getHula);
