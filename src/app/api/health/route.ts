import { CONTRACT_VERSION } from "@/lib/contract";
import { sendOk } from "@/server/reply";

export function GET() {
  return sendOk("health", { contractVersion: CONTRACT_VERSION });
}
