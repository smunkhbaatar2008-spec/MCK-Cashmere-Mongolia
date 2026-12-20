import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Нэвтрэх" };

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-svh place-items-center px-5 py-16">
      <div className="w-full max-w-sm">
        <p className="font-heading font-sharp text-2xl font-bold tracking-[-0.03em]">
          MCK<span className="text-ember">.</span>
        </p>
        <h1 className="mt-10 font-heading font-sharp text-display-md font-semibold">Админ нэвтрэх</h1>
        <p className="mt-3 mb-10 text-sm text-muted-foreground">
          Зөвхөн дэлгүүрийн удирдлагад зориулсан хэсэг.
        </p>
        {/* useSearchParams нь хүсэлтийн өгөгдөл тул Suspense дотор байна */}
        <Suspense fallback={<div className="h-[260px]" aria-hidden />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
