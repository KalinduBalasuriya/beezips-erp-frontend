"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { FORBIDDEN_MESSAGE } from "../../lib/api/errors";
import { usePermissions, type Permission } from "../../lib/auth/permissions";
import { ROUTES } from "../../lib/routes";
import { C, FONT_BODY } from "../../lib/theme";

interface RequirePermissionProps {
  permission: Permission;
  children: ReactNode;
}

/**
 * Shows a page only to a user with `permission`; anyone else gets a short
 * message. The page is never mounted for them, so it makes no API calls.
 */
export default function RequirePermission({ permission, children }: RequirePermissionProps) {
  const permissions = usePermissions();
  if (permissions[permission]) return children;

  return (
    <div className="px-3 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-7">
      <div
        className="rounded-xl px-4 py-8 text-center sm:rounded-2xl sm:py-12"
        style={{ background: C.card, border: `1px solid ${C.line}`, fontFamily: FONT_BODY }}
      >
        <Lock size={22} color={C.ink400} className="mx-auto mb-3" aria-hidden />
        <h1 className="text-sm font-semibold sm:text-base" style={{ color: C.ink900 }}>
          {FORBIDDEN_MESSAGE}
        </h1>
        <Link
          href={ROUTES.dashboard}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg px-4 py-1 min-h-8 text-[13px] font-semibold transition-colors hover:bg-black/5 sm:py-2 sm:min-h-11 sm:text-sm"
          style={{ color: C.ink900, border: `1px solid ${C.line}` }}
        >
          <ArrowLeft size={14} aria-hidden /> Back to dashboard
        </Link>
      </div>
    </div>
  );
}
