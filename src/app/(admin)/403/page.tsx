"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";

export default function ForbiddenPage() {
  const router = useRouter();
  const { role } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-xl shadow-md px-8 py-12 w-full max-w-md text-center">
        {/* 403 indicator */}
        <span className="inline-block text-6xl mb-4" aria-hidden="true">
          🚫
        </span>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          403 — Forbidden
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          You don&apos;t have permission to access this page.
        </p>

        {/* Role badge */}
        {role && (
          <div className="inline-flex items-center gap-1.5 mb-6 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-xs font-medium text-indigo-700">
            <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block" />
            {role.replace(/_/g, " ")}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            ← Go back
          </button>
          <Link
            href="/"
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            Go to home
          </Link>
        </div>

        <p className="mt-8 text-xs text-gray-400">
          If you believe this is an error, contact your Super Admin.
        </p>
      </div>
    </div>
  );
}
