"use server";

import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { authLimiter } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { createAuthToken } from "@/lib/tokens";
import { sendVerificationEmail, getBaseUrl } from "@/lib/email";

type ChangePasswordResult = { success: boolean; message: string };

export async function changePassword(
  _prev: ChangePasswordResult | null,
  formData: FormData
): Promise<ChangePasswordResult> {
  const session = await auth();
  if (!session) {
    return { success: false, message: "You must be logged in." };
  }

  const headersList = await headers();
  const ip = getClientIp(headersList);
  const { success: allowed } = authLimiter.check(ip);
  if (!allowed) {
    return { success: false, message: "Too many attempts. Please try again in a minute." };
  }

  const currentPassword = (formData.get("currentPassword") as string | null)?.trim();
  const newPassword = (formData.get("newPassword") as string | null)?.trim();
  const confirmPassword = (formData.get("confirmPassword") as string | null)?.trim();

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { success: false, message: "Please fill in all fields." };
  }

  if (newPassword.length < 8) {
    return { success: false, message: "New password must be at least 8 characters." };
  }

  if (newPassword !== confirmPassword) {
    return { success: false, message: "New passwords do not match." };
  }

  const user = await prisma.user.findUnique({
    where: { id: parseInt(session.user.id, 10) },
    select: { passwordHash: true },
  });

  if (!user) {
    return { success: false, message: "User not found." };
  }

  const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isValid) {
    return { success: false, message: "Current password is incorrect." };
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: parseInt(session.user.id, 10) },
    data: { passwordHash: newHash },
  });

  return { success: true, message: "Password changed successfully." };
}

export async function resendVerification(): Promise<{ success: boolean; message: string }> {
  const session = await auth();
  if (!session) return { success: false, message: "You must be logged in." };

  if (!authLimiter.check(`verify:${session.user.id}`).success) {
    return { success: false, message: "Please wait a minute before asking for another link." };
  }

  const user = await prisma.user.findUnique({
    where: { id: parseInt(session.user.id, 10) },
    select: { id: true, name: true, email: true, emailVerifiedAt: true },
  });
  if (!user) return { success: false, message: "User not found." };
  if (user.emailVerifiedAt) return { success: true, message: "Your email is already confirmed." };

  const token = await createAuthToken(user.id, "email_verify");
  const { success } = await sendVerificationEmail({
    userEmail: user.email,
    userName: user.name,
    verifyUrl: `${getBaseUrl()}/verify-email?token=${token}`,
  });
  return success
    ? { success: true, message: `Sent to ${user.email}. Check your spam folder too.` }
    : { success: false, message: "We couldn't send the email. Please try again later." };
}
