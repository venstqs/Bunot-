import "server-only";
import { createHmac } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";

/** One secret from the environment; every use derives its own key from it. */
function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value && value.length >= 32) return value;
  const isLocal =
    !process.env.VERCEL &&
    (process.env.NODE_ENV !== "production" || process.env.BUNOT_LOCAL_DB === "1");
  if (!isLocal) throw new Error("SESSION_SECRET must be set to at least 32 characters");
  return "local-development-only-secret-not-for-production";
}

export const keyedHash = (use: string, value: string) =>
  createHmac("sha256", secret()).update(`${use}\0${value}`).digest("hex");
export const signingKey = () => createHmac("sha256", secret()).update("session-key").digest();

// argon2id at OWASP's recommended minimum. A PIN has only 10,000 values, so the lockout is the
// real guard against guessing.
const cost = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };
export const hashPin = (pin: string) => hash(pin, cost);
export const checkPin = (pinHash: string, pin: string) => verify(pinHash, pin);
