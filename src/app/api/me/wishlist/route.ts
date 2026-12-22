import { handle } from "@/server/handle";
import { putWishlist } from "@/server/me";

export const PUT = handle("putWishlist", putWishlist);
