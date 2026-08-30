import type { Metadata } from "next";
import { LibraryGrid } from "@/components/LibraryGrid";

export const metadata: Metadata = { title: "Library" };

export default function LibraryPage() {
  return (
    <div className="pt-6">
      <LibraryGrid />
    </div>
  );
}
