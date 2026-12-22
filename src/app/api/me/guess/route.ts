import { handle } from "@/server/handle";
import { setGuess } from "@/server/hula";

export const POST = handle("setGuess", setGuess);
