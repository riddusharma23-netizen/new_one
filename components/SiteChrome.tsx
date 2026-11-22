"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isTimetableRoute =
    pathname === "/schedules" || pathname.startsWith("/schedules/");
  const showPublicChrome = !isAdminRoute && !isTimetableRoute;

  return (
    <>
      {showPublicChrome ? <Navbar /> : null}
      {children}
      {showPublicChrome ? <Footer /> : null}
    </>
  );
}
