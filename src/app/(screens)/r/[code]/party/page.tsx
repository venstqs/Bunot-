import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PartyScreen } from "@/components/room/PartyScreen";
import { RoomCode } from "@/lib/contract";

export const metadata: Metadata = {
  title: "Party Mode",
  description: "One phone goes around the room, and everyone draws their own name.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const code = RoomCode.safeParse((await params).code);
  if (!code.success) notFound();
  return <PartyScreen code={code.data} />;
}
