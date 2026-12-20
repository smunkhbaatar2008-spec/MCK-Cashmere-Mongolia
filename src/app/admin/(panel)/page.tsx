import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageSkeleton } from "@/components/admin/admin-page-skeleton";
import { Dashboard } from "@/components/admin/dashboard/dashboard";
import { getDashboardData } from "@/lib/admin/dashboard-data";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Тойм" };

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

/** Эрх шалгалт (cookie) энд — хуудасны Suspense дотор. */
async function DashboardContent() {
  const admin = await requireAdmin();
  // Тойм хүсэлт бүрт шинэ цагаар тооцогдоно (Cache Components: io() → статик бүрхүүлд орохгүй)
  await io();
  const data = await getDashboardData(new Date());

  return (
    <>
      <AdminPageHeader title="Удирдлагын төв" description={`Нэвтэрсэн: ${admin.email}`} />
      <Dashboard data={data} />
    </>
  );
}
