"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function PartnerForbiddenPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-4 rounded-2xl border border-amber-200 bg-white p-8 shadow-sm dark:border-amber-900/50 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Venue Access Restricted</h1>
        <p className="text-sm text-slate-500">
          Your account role does not have permission to view or manage this partner area. Venue Owner authorization is required.
        </p>
        <div className="pt-2">
          <Link href="/partner">
            <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Return to Partner Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
