"use client";

import { useFormStatus } from "react-dom";

import { cn } from "@/lib/utils";

/** Маягт илгээгдэж байх үед бүдгэрч, давхар дарахаас сэргийлнэ. */
export function PendingButton({
  className,
  children,
  ...props
}: React.ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return (
    <button
      {...props}
      disabled={pending || props.disabled}
      aria-busy={pending || undefined}
      className={cn(className, pending && "opacity-50")}
    >
      {children}
    </button>
  );
}
