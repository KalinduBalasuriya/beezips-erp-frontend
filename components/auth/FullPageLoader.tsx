import Image from "next/image";
import { LoaderCircle } from "lucide-react";
import { C, FONT_BODY } from "../../lib/theme";

/** Covers the whole screen while the app works out who is signed in. */
export default function FullPageLoader() {
  return (
    <div
      role="status"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4"
      style={{ background: C.surface, color: C.ink600, fontFamily: FONT_BODY }}
    >
      <Image src="/logo.png" alt="" width={56} height={56} unoptimized loading="eager" />
      <span className="flex items-center gap-2 text-[13px] sm:text-sm">
        <LoaderCircle size={16} className="animate-spin" aria-hidden /> Loading…
      </span>
    </div>
  );
}
