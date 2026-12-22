import type { Metadata } from "next";
import { CreateRoom } from "@/components/room/CreateRoom";
import { Id } from "@/lib/contract";

export const metadata: Metadata = {
  title: "Create a room",
  description: "Set up your family's Secret Santa: names, budget and the exchange date.",
};

/** The coming Christmas Eve in Manila. */
function nextChristmasEve() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const year = Number(today.slice(0, 4));
  return today <= `${year}-12-24` ? `${year}-12-24` : `${year + 1}-12-24`;
}

export default async function NewRoomPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string | string[] }>;
}) {
  const family = Id.safeParse((await searchParams).family);
  return <CreateRoom defaultDate={nextChristmasEve()} familyKey={family.data} />;
}
