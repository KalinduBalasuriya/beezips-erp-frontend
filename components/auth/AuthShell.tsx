import type { ReactNode } from "react";
import Image from "next/image";
import { C, FONT_BODY, FONT_HEAD } from "../../lib/theme";

/** Honeycomb outline filling its parent; purely decorative. */
function Honeycomb() {
  return (
    <svg className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <pattern id="auth-honeycomb" width="69.28" height="120" patternUnits="userSpaceOnUse">
          <path
            d="M34.64 0 L69.28 20 V60 L34.64 80 L0 60 V20 Z M34.64 80 V120"
            fill="none"
            stroke={C.brand}
            strokeOpacity={0.12}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#auth-honeycomb)" />
    </svg>
  );
}

/**
 * Frame around every signed-out page. Phones and tablets get the logo above
 * the form; from `lg` up the branding moves to a panel beside it.
 */
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh" style={{ background: C.surface, fontFamily: FONT_BODY }}>
      <aside
        className="relative hidden overflow-hidden lg:flex lg:w-[45%] lg:flex-col lg:items-center lg:justify-center lg:px-14"
        style={{ background: C.ink900 }}
      >
        <Honeycomb />
        <div className="relative flex flex-col items-center text-center">
          <Image src="/logo.png" alt="" width={88} height={88} unoptimized />
          <p className="mt-7 text-4xl font-bold" style={{ fontFamily: FONT_HEAD, color: C.card }}>
            Beezips
          </p>
          <p className="mt-3 max-w-sm text-base leading-relaxed" style={{ color: C.ink200 }}>
            Purchasing, production, sales and distribution in one place.
          </p>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Image src="/logo.png" alt="" width={44} height={44} unoptimized className="shrink-0" />
            <p className="text-lg font-bold" style={{ fontFamily: FONT_HEAD, color: C.ink900 }}>
              Beezips
            </p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
