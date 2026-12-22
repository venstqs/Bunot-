import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrganizeScreen } from "@/components/room/OrganizeScreen";
import { RoomCode } from "@/lib/contract";

export const metadata: Metadata = {
  title: "Organize",
  description: "Open the link, tap your name and join the family's Secret Santa.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const code = RoomCode.safeParse((await params).code);
  if (!code.success) notFound();
  return <OrganizeScreen code={code.data} />;
}
