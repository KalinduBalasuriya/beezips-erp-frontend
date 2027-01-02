import type { Metadata } from "next";
import GuestGuard from "../../../components/auth/GuestGuard";
import LoginForm from "../../../components/auth/LoginForm";
import { safeReturnUrl } from "../../../lib/routes";

export const metadata: Metadata = { title: "Beezips | Log in" };

/** `?returnUrl=/inventory` sends the user there after logging in. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { returnUrl } = await searchParams;
  return (
    <GuestGuard redirectTo={safeReturnUrl(returnUrl)}>
      <LoginForm />
    </GuestGuard>
  );
}
