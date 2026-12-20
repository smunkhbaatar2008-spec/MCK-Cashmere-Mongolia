"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <div role="alert" className="border border-destructive/30 bg-card p-8">
      <h1 className="font-heading font-sharp text-2xl font-semibold">Алдаа гарлаа</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Хуудсыг ачаалж чадсангүй. Дахин оролдоно уу.
        {digest && <span className="mt-2 block text-xs">Алдааны код: {digest}</span>}
      </p>
      <Button className="mt-6" onClick={() => retry()}>
        Дахин оролдох
      </Button>
    </div>
  );
}
