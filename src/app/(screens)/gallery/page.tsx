import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GalleryShowcase } from "@/components/gallery/GalleryShowcase";

export const metadata: Metadata = {
  title: "Component Gallery",
  description: "Design tokens, core UI components, and mock room states for Bunot!.",
};

export default function GalleryPage() {
  // A workbench for building screens, not part of the live site.
  if (process.env.VERCEL_ENV === "production") notFound();
  return <GalleryShowcase />;
}
