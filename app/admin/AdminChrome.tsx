"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  School,
  Settings2,
  ClipboardCheck,
  HeartPulse,
  Users,
  X,
} from "lucide-react";
import AdminBackButton from "./AdminBackButton";

const navigation = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Results", href: "/admin/results", icon: ClipboardCheck },
  { label: "Schedules", href: "/admin/schedules", icon: CalendarDays },
  { label: "Staff & Faculty", href: "/admin/faculty", icon: Users },
  { label: "Gallery", href: "/admin/gallery", icon: Images },
  { label: "More", href: "/admin/departments", icon: Settings2 },
];

export default function AdminChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  if (pathname === "/admin/login" || pathname === "/admin/login/") return <>{children}</>;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <aside id="admin-navigation" className={`fixed inset-y-0 left-0 z-40 flex w-[min(16rem,calc(100vw-1rem))] flex-col overflow-y-auto bg-slate-900 text-white shadow-2xl transition-transform duration-300 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-20 items-center gap-3 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-sm font-black">CD</div>
          <div><p className="text-xs font-bold tracking-wide">CHAMPI DEVI</p><p className="text-[10px] uppercase text-slate-400">Admin</p></div>
          <button type="button" onClick={() => setOpen(false)} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-4 py-4"><nav className="space-y-1">{navigation.map(({ label, href, icon: Icon }) => { const active = pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(href)); return <Link key={href} href={href} onClick={() => setOpen(false)} className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${active ? "bg-red-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"}`}><Icon className="h-4 w-4" /><span>{label}</span></Link>; })}</nav></div>
        <div className="mt-auto border-t border-slate-800 p-4"><Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white">View website</Link><button type="button" onClick={() => void logout()} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-red-300 hover:text-white"><LogOut className="h-4 w-4" /> Sign out</button></div>
      </aside>
      {open ? <button aria-label="Close navigation" type="button" onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" /> : null}
      <div className="min-w-0 lg:pl-72"><header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-3 py-3 shadow-sm backdrop-blur sm:px-4 md:min-h-20 md:px-8"><div className="flex min-w-0 items-center gap-3"><button type="button" onClick={() => setOpen(true)} aria-controls="admin-navigation" aria-expanded={open} aria-label="Open admin navigation" className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"><Menu className="h-5 w-5" /></button><div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#c91520] sm:text-[10px] sm:tracking-[0.2em]">School control center</p><h1 className="truncate text-base font-black text-slate-900 sm:text-lg md:text-xl">Admin workspace</h1></div></div><div className="hidden shrink-0 items-center gap-3 sm:flex"><div className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500" />System online</div><div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-sm font-black text-[#c91520]">SA</div></div></header><AdminBackButton /><main className="min-w-0">{children}</main></div>
    </div>
  );
}
