"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, Settings, X, PackageSearch, Boxes, LayoutDashboard, Network, ArrowLeftRight, UserRound, Headphones, MessageCircle, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";
import "./admin-header.css";
import "./inbox.css";
import { useInboxIndicator } from "./use-inbox-indicator";
import { AdminReportNotifications } from "./admin-report-notifications";
import { SHIPMENT_MENUS, inShipment } from "@/lib/shipment-navigation";
import { SidebarMenuGroup } from "./sidebar-menu-group";
import { ADMIN_MENUS, inAdministrator } from "@/lib/admin-navigation";
import "./administrator.css";

const navGroups = [
  {
    label: "MODUL OPERASIONAL",
    items: [
      { href: "/dashboard/ops-desk", label: "Ringkasan", icon: LayoutDashboard },
      { href: "/master/structure", label: "Struktur Tim", icon: Network },
      { href: "/master/couriers", label: "Master Kurir", icon: Boxes },
      { href: "shipment-group", label: "ALL CASE Shipment", icon: PackageSearch },
      { href: "/dashboard/ops-desk/courier-carry", label: "Bawaan Kurir", icon: Boxes },
      { href: "/dashboard/ops-desk/kurir-perbantuan", label: "Frelance", icon: ClipboardList },
      { href: "/dashboard/ops-desk/problem-solving-daily", label: "Problem Solving Daily", icon: ClipboardList },
      { href: "/dashboard/ops-desk/employee-sanctions", label: "Sanksi & Coaching", icon: ClipboardList },
      { href: "/dashboard/ops-desk/requests", label: "Request Helpdesk", icon: Headphones },
      { href: "/dashboard/ops-desk/inbox", label: "Inbox", icon: MessageCircle },
    ],
  },
  { label: "PENGATURAN", items: [{ href: "/settings/ops-access", label: "Administrator", icon: Settings }] },
];

export function AppShell({ title, children }: { title: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<{ email?: string; display_name?: string; role?: string }>({});
  const inbox = useInboxIndicator(true);
  const displayTitle = title;
  useEffect(() => { fetch("/api/ops-desk?type=profile").then(r => r.json()).then(x => setProfile(x.profile || {})).catch(() => {}); }, []);
  const accountName = profile.display_name || profile.email?.split("@")[0] || "Pengguna";
  const accountRole = ({super_admin:"Super Admin",admin:"Admin Pengelola",spv:"SPV",jr_spv:"Jr SPV",coordinator:"Koordinator",viewer:"Staf"} as Record<string,string>)[profile.role || ""] || "Internal";

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="app-shell">
      <div className={cn("overlay", open && "open")} onClick={() => setOpen(false)} />
      <aside className={cn("sidebar", open && "open")}>
        <div className="brand">
          <img src="/branding/app-icon-192.png" alt="Monogram OPS LEGUTI" className="brand-mark ops-brand-icon" />
          <div>
            <div className="brand-title">OPS LEGUTI</div>
            <div className="brand-sub">OPS DESK</div>
          </div>
          <button className="mobile-toggle" style={{ color: "white", marginLeft: "auto" }} onClick={() => setOpen(false)} aria-label="Tutup menu"><X size={18} /></button>
        </div>

        <nav className="nav">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map((item) => {
                if(item.href==="shipment-group")return <SidebarMenuGroup key={item.href} label={item.label} icon={item.icon} items={SHIPMENT_MENUS} active={inShipment(pathname)} onNavigate={()=>setOpen(false)}/>;
                if(item.href==="/settings/ops-access")return <SidebarMenuGroup key={item.href} label={item.label} icon={item.icon} items={ADMIN_MENUS} active={inAdministrator(pathname)} onNavigate={()=>setOpen(false)}/>;
                const active = item.href === "/settings/ops-access" ? inAdministrator(pathname) : item.href === "/dashboard/ops-desk" ? pathname === item.href : (item.href === "/master/couriers" ? pathname === item.href : pathname.startsWith(item.href));
                return (
                  <div key={item.href}><Link className={cn("nav-item", active && "active")} href={item.href} onClick={() => setOpen(false)}>
                    <item.icon size={16} strokeWidth={active ? 2.4 : 1.8} />
                    <span>{item.label}</span>
                  </Link></div>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">AP</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="user-name">{accountName}</div>
            <div className="user-role">{accountRole}</div>
          </div>
          <button onClick={logout} title="Keluar" aria-label="Keluar" style={{ border: 0, background: "transparent", color: "#9ea9cc", cursor: "pointer", padding: 4 }}><LogOut size={15} /></button>
        </div>
        <div className="sidebar-credit">© 2026 OPS LEGUTI<br /><span>Developed by Movetra.id</span></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="top-left">
            <button className="mobile-toggle icon-btn" onClick={() => setOpen(true)} aria-label="Buka menu"><Menu size={18} /></button>
            <div>
              <div className="breadcrumb">JNE Ops Leguti / Modul Aktif</div>
              <div className="page-title">{displayTitle}</div>
            </div>
          </div>
          <div className="top-actions">
            <AdminReportNotifications/>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
      <Link className="admin-inbox-float" href="/dashboard/ops-desk/inbox" aria-label={`Buka Inbox${inbox.unread?`, ${inbox.unread} pesan belum dibaca`:""}`} title="Inbox"><span className="admin-inbox-portrait"><img src="/default-employee.jpg" alt="Petugas JNE"/></span><span className="admin-inbox-cs">Inbox</span>{inbox.unread>0&&<span className="admin-inbox-badge">{inbox.unread>99?"99+":inbox.unread}</span>}</Link>
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow: string; title: string; subtitle: string; actions?: React.ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="headline">{title}</h1>
        <div className="subtitle">{subtitle}</div>
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}
