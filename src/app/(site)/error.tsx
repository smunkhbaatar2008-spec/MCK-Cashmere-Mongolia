"use client";

import Link from "next/link";
import { useEffect } from "react";

import { EmptyState } from "@/components/site/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";

/** Хуудас ачаалахад гэнэтийн алдаа гарвал. Толгой, хөл хэвээр үлдэнэ. */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // 5-р үе шатанд алдааны мэдээллийг хянах үйлчилгээ рүү илгээнэ.
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <EmptyState
      eyebrow="Алдаа"
      title="Уучлаарай, ямар нэг зүйл буруудлаа."
      actions={
        <>
          <Button onClick={() => retry()}>Дахин оролдох</Button>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Нүүр хуудас
          </Link>
        </>
      }
    >
      Түр зуурын саатал байж магадгүй. Дахин оролдоно уу.
      {digest && <span className="mt-3 block text-xs text-cloud/45">Алдааны код: {digest}</span>}
    </EmptyState>
  );
}
