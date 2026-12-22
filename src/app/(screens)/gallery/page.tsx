import type { Metadata } from "next";
import { GalleryShowcase } from "@/components/gallery/GalleryShowcase";

export const metadata: Metadata = {
  title: "Component Gallery",
  description: "Design tokens, core UI components, and mock room states for Bunot!.",
};

export default function GalleryPage() {
  return <GalleryShowcase />;
}
