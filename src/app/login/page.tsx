import { AuthSwitchLink } from "@/components/auth/AuthSwitchLink";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100vh-10rem)] items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="rounded-xl border border-stone-200 bg-white p-8 shadow-sm dark:border-stone-700 dark:bg-stone-900">
          <h1 className="text-center font-display text-2xl font-bold text-stone-900 dark:text-stone-100">
            Sign In
          </h1>
          <p className="mt-2 text-center text-sm text-stone-500 dark:text-stone-400">
            Sign in to manage your listings
          </p>

          <div className="mt-6">
            <Suspense fallback={null}>
              <LoginForm />
            </Suspense>
          </div>

          <p className="mt-6 text-center text-sm text-stone-500 dark:text-stone-400">
            Don&apos;t have an account?{" "}
            <Suspense fallback={null}>
              <AuthSwitchLink href="/register">Create one</AuthSwitchLink>
            </Suspense>
          </p>
        </div>
      </div>
    </div>
  );
}
