"use client";

import { useState } from "react";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/**
 * Утсан дээрх шүүлтүүрийн цонх. Доторх холбоос дарах эсвэл хайлт илгээхэд автоматаар хаагдана.
 */
export function MobileFilters({ activeCount, children }: { activeCount: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const closeOnNavigate = (e: React.SyntheticEvent) => {
    if ((e.target as HTMLElement).closest("a")) setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="flex h-11 items-center gap-2 border border-border px-4 text-sm text-snow lg:hidden">
        Шүүлтүүр
        {activeCount > 0 && (
          <span className="flex size-5 items-center justify-center bg-ember text-[11px] font-semibold text-night">
            {activeCount}
          </span>
        )}
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85svh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Шүүлтүүр</SheetTitle>
        </SheetHeader>
        <div className="px-5 pb-10" onClickCapture={closeOnNavigate} onSubmitCapture={() => setOpen(false)}>
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
