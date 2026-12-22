import { handle } from "@/server/handle";
import { putLiham } from "@/server/me";

export const PUT = handle("putLiham", putLiham);
