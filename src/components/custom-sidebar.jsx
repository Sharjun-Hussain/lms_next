"use client";

import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  ExternalLink,
  FileCheck2,
  FileText,
  FolderOpen,
  GraduationCap,
  HeartHandshake,
  History,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  Menu,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  Receipt,
  Settings,
  Share2,
  Shield,
  Smartphone,
  Store,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import css from "@/components/navigation/sidebar.module.css";
import {
  AccountFace,
  AccountMenuContent,
} from "@/components/navigation/UserWorkspaceMenu";
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { BRAND } from "@/config/brand";
import { useModule } from "@/hooks/use-module";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import { usePageListStore } from "@/store/usePageListStore";

// Signature CoDesk accent matching the profile dropdown.
const HERE = "bg-[#6a2ff0] text-white shadow-sm shadow-[#6a2ff0]/25";
const HERE_SOFT =
  "bg-[#6a2ff0]/10 text-[#6a2ff0] dark:bg-[#a47bff]/15 dark:text-[#c3a6ff]";

/** "OPERATIONS" reads better as "Operations". */
const groupName = (name) =>
  name === name.toUpperCase()
    ? name.charAt(0) + name.slice(1).toLowerCase()
    : name;

export function CustomSidebar() {
  const asideId = useId();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session } = useSession();
  const { hasPermission, hasAnyPermission, isSuperAdmin } = usePermission();
  const { isModuleEnabled, isSchool } = useModule();

  const [activeCategory, setActiveCategory] = useState(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const sidebarRef = useRef(null);
  const prefetchedRoutes = useRef(new Set());

  const prefetchRoute = useCallback(
    (url) => {
      if (!url) return;
      const base = url.split("?")[0];
      if (!base || prefetchedRoutes.current.has(base)) return;
      prefetchedRoutes.current.add(base);
      router.prefetch(base);
    },
    [router],
  );

  const prefetchItem = useCallback(
    (item) => {
      if (item.url) prefetchRoute(item.url);
      for (const sub of item.items || []) {
        if (!sub.newTab) prefetchRoute(sub.url);
      }
    },
    [prefetchRoute],
  );

  const user = {
    name: session?.user?.name || "User",
    email: session?.user?.email || "user@example.com",
    avatar: session?.user?.image,
    organizationName:
      session?.user?.active_institute?.name ||
      session?.user?.organization?.name ||
      BRAND.name,
    branchName: session?.user?.roles?.[0] || "",
  };

  const sidebarData = {
    primary: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: LayoutDashboard,
        requiredPermission: null,
      },
      {
        title: "Academics",
        url: "/school/classes",
        icon: BookOpen,
        module: "school_classes",
        requiredPermission: "school:view",
        items: [
          {
            title: "Years & Classes",
            url: "/school/classes",
            icon: CalendarDays,
            group: "SCHOOL SETUP",
            requiredPermission: "school:view",
          },
          {
            title: "Subjects",
            url: "/school/subjects",
            icon: BookOpen,
            group: "SCHOOL SETUP",
            requiredPermission: "school:view",
          },
          {
            title: "Timetable",
            url: "/school/timetable",
            icon: CalendarDays,
            group: "SCHOOL SETUP",
            requiredPermission: "school:view",
          },
        ],
      },
      {
        title: "Students",
        url: "/school/enrollments",
        icon: GraduationCap,
        module: "school_classes",
        requiredPermission: "school:view",
        items: [
          {
            title: "Enrollments",
            url: "/school/enrollments",
            icon: Users,
            group: "STUDENTS",
            requiredPermission: "school:view",
          },
          {
            title: "Student Directory",
            url: "/students",
            icon: GraduationCap,
            group: "STUDENTS",
            requiredPermission: "students:view",
          },
          {
            title: "Alumni & Promotion",
            url: "/school/alumni",
            icon: Award,
            group: "PROGRESSION",
            requiredPermission: "school:view",
          },
        ],
      },
      {
        title: "Teachers",
        url: "/school/teachers",
        icon: UserCheck,
        module: "school_classes",
        requiredPermission: "school:view",
      },
      {
        title: "Exams",
        url: "/school/exams",
        icon: Award,
        module: "school_classes",
        requiredPermission: "school:view",
        items: [
          {
            title: "Exam Schedules",
            url: "/school/exams",
            icon: CalendarDays,
            group: "ASSESSMENTS",
            requiredPermission: "school:view",
          },
          {
            title: "Marks & Reports",
            url: "/school/marks",
            icon: Award,
            group: "ASSESSMENTS",
            requiredPermission: "school:view",
          },
        ],
      },
      {
        title: "Documents",
        url: "/school/documents",
        icon: FolderOpen,
        module: "school_classes",
        requiredPermission: "school:view",
        items: [
          {
            title: "Document Center",
            url: "/school/documents",
            icon: FolderOpen,
            group: "RECORDS",
            requiredPermission: "school:view",
          },
          {
            title: "Doc Requests",
            url: "/school/requests",
            icon: FileCheck2,
            group: "RECORDS",
            requiredPermission: "school:view",
          },
        ],
      },
      {
        title: "School",
        url: "/school/rooms",
        icon: Building2,
        module: "school_classes",
        requiredPermission: "school:view",
        items: [
          {
            title: "Rooms & Halls",
            url: "/school/rooms",
            icon: Building2,
            group: "FACILITIES & LIFE",
            requiredPermission: "school:view",
          },
          {
            title: "Events & Calendar",
            url: "/school/events",
            icon: CalendarDays,
            group: "FACILITIES & LIFE",
            requiredPermission: "school:view",
          },
          {
            title: "Funding & Donations",
            url: "/school/funding",
            icon: HeartHandshake,
            group: "FINANCE & SPONSORS",
            requiredPermission: "school:view",
          },
          {
            title: "Heritage & Anthem",
            url: "/school/heritage",
            icon: Award,
            group: "IDENTITY & PRIDE",
            requiredPermission: "school:view",
          },
        ],
      },
      {
        title: "Leads",
        url: "/leads",
        icon: UserPlus,
        module: "crm",
        requiredPermission: "leads:view",
      },
      {
        title: "Pipeline",
        url: "/pipeline",
        icon: KanbanSquare,
        module: "crm",
        requiredPermission: "leads:view",
      },
      {
        title: "Inbox",
        url: "/communications/overview",
        icon: MessageSquare,
        module: "communications",
        requiredPermission: [
          "communications:view",
          "communications:overview",
          "communications:whatsapp",
          "communications:telegram",
          "communications:email",
          "communications:meta",
          "communications:sms",
          "communications:calls",
          "communications:outbox",
          "communications:templates",
        ],
        items: [
          {
            title: "Overview",
            url: "/communications/overview",
            icon: BarChart3,
            group: "ANALYTICS",
            requiredPermission: "communications:overview",
          },
          {
            title: "All Channels",
            url: "/communications?channel=all",
            icon: Inbox,
            group: "CHANNELS",
            requiredPermission: "communications:view",
          },
          {
            title: "WhatsApp",
            url: "/communications?channel=whatsapp",
            icon: MessageCircle,
            group: "CHANNELS",
            requiredPermission: "communications:whatsapp",
          },
          // Temporarily hidden — re-enable when Telegram / Email inbox setup is ready
          // {
          //   title: "Telegram",
          //   url: "/communications?channel=telegram",
          //   icon: Send,
          //   group: "CHANNELS",
          //   requiredPermission: "communications:telegram",
          // },
          // {
          //   title: "Email",
          //   url: "/communications?channel=email",
          //   icon: Mail,
          //   group: "CHANNELS",
          //   requiredPermission: "communications:email",
          // },
          {
            title: "Meta",
            url: "/communications?channel=meta",
            icon: Share2,
            group: "CHANNELS",
            requiredPermission: "communications:meta",
          },
          {
            title: "SMS",
            url: "/communications?channel=sms&tab=outbox",
            icon: Smartphone,
            group: "CHANNELS",
            requiredPermission: "communications:sms",
          },
          {
            title: "Calls & Recordings",
            url: "/communications?tab=calls",
            icon: PhoneCall,
            group: "MANAGEMENT",
            requiredPermission: "communications:calls",
          },
          {
            title: "Outbox & Logs",
            url: "/communications?tab=outbox",
            icon: History,
            group: "MANAGEMENT",
            requiredPermission: "communications:outbox",
          },
          {
            title: "Templates",
            url: "/communications?tab=templates",
            icon: FileText,
            group: "MANAGEMENT",
            requiredPermission: "communications:templates",
          },
          {
            title: "Channel Settings",
            url: "/settings?tab=channels",
            icon: Settings,
            group: "MANAGEMENT",
            requiredPermission: "settings:integrations",
            newTab: true,
          },
        ],
      },
      {
        title: "Automations",
        url: "/automations",
        icon: Zap,
        module: "automations",
        requiredPermission: "automations:view",
      },
      {
        title: "Students",
        url: "/students",
        icon: GraduationCap,
        hideForSchool: true,
        requiredPermission: "students:view",
      },
      {
        title: "Academics",
        url: "/academics",
        icon: BookOpen,
        module: "academics",
        requiredPermission: ["programs:view", "courses:view", "batches:view"],
      },
      {
        title: "Fees",
        url: "/fees",
        icon: Receipt,
        module: "fees",
        requiredPermission: "fees:view",
      },
      {
        title: "Exams",
        url: "/exams",
        icon: CalendarDays,
        module: "exams",
        requiredPermission: "exams:view",
      },
      {
        title: "Certificates",
        url: "/certificates",
        icon: Award,
        module: "certificates",
        requiredPermission: "certificates:view",
      },
      {
        title: "Reports",
        url: "/reports",
        icon: BarChart3,
        requiredPermission: "reports:view",
      },
      {
        title: "Users",
        url: "/users",
        icon: UserCog,
        requiredPermission: "users:view",
      },
      {
        title: "Roles",
        url: "/roles",
        icon: Shield,
        requiredPermission: "roles:view",
      },
      {
        title: "Settings",
        url: "/settings",
        icon: Settings,
        requiredPermission: null,
      },
      ...(isSuperAdmin
        ? [
            {
              title: "Platform",
              url: "/super-admin",
              icon: Building2,
              requiredPermission: null,
              items: [
                {
                  title: "Overview",
                  url: "/super-admin",
                  icon: LayoutDashboard,
                  group: "SUPER ADMIN",
                  requiredPermission: null,
                },
                {
                  title: "Institutes",
                  url: "/super-admin/institutes",
                  icon: Building2,
                  group: "SUPER ADMIN",
                  requiredPermission: null,
                },
              ],
            },
          ]
        : []),
    ],
  };

  const filterItems = (items) =>
    items
      .map((item) => {
        if (item.hideForSchool && isSchool) return null;
        if (item.module && !isModuleEnabled(item.module)) return null;
        if (item.items) {
          const filteredSubItems = item.items.filter((subItem) => {
            if (subItem.module && !isModuleEnabled(subItem.module)) return false;
            if (!subItem.requiredPermission) return true;
            if (Array.isArray(subItem.requiredPermission)) {
              return hasAnyPermission(subItem.requiredPermission);
            }
            return hasPermission(subItem.requiredPermission);
          });
          if (filteredSubItems.length === 0) return { ...item, items: null };
          return { ...item, items: filteredSubItems };
        }

        if (!item.requiredPermission) return item;
        if (Array.isArray(item.requiredPermission)) {
          return hasAnyPermission(item.requiredPermission) ? item : null;
        }
        return hasPermission(item.requiredPermission) ? item : null;
      })
      .filter(Boolean);

  const filteredPrimary = filterItems(sidebarData.primary);

  // The search in the topbar offers exactly these pages.
  const setPageList = usePageListStore((state) => state.setSections);
  const pageList = filteredPrimary.map(({ title, url, icon, items }) => ({
    title,
    items: (items || [{ title, url, icon }])
      .filter((item) => item.url)
      .map((item) => ({ title: item.title, url: item.url, icon: item.icon })),
  }));
  const pageListKey = JSON.stringify(pageList);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key stands for the list
  useEffect(() => setPageList(pageList), [pageListKey, setPageList]);

  // Top-level sidebar items are buttons (so categories can open their submenu),
  // which means Next's automatic <Link> prefetching never sees them. Warm the
  // allowed routes after first paint so clicking a page is instant the first time.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pageListKey stands for the permission-filtered sidebar
  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = new Set();
    const urls = [];
    for (const item of filteredPrimary) {
      const candidates = item.items
        ? item.items.filter((sub) => !sub.newTab).map((sub) => sub.url)
        : [item.url];
      for (const url of candidates) {
        if (!url) continue;
        const base = url.split("?")[0];
        if (seen.has(base)) continue;
        seen.add(base);
        urls.push(base);
      }
    }

    let cancelled = false;
    const timers = [];
    const start = () => {
      urls.forEach((url, index) => {
        const timer = window.setTimeout(() => {
          if (!cancelled && navigator.onLine !== false) prefetchRoute(url);
        }, index * 150);
        timers.push(timer);
      });
    };

    let idleId;
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(start, { timeout: 2000 });
    } else {
      timers.push(window.setTimeout(start, 800));
    }

    return () => {
      cancelled = true;
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [pageListKey, prefetchRoute]);

  const handleCategoryClick = (category) => {
    if (category.items) {
      if (activeCategory?.title === category.title) {
        setIsPanelOpen(!isPanelOpen);
      } else {
        setActiveCategory(category);
        setIsPanelOpen(true);
      }
    } else {
      setIsPanelOpen(false);
      setActiveCategory(category);
      if (category.url) {
        router.push(category.url);
      }
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setIsPanelOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleExternalToggle = () => {
      setIsMobileSidebarOpen((prev) => !prev);
    };
    window.addEventListener("toggleMobileSidebar", handleExternalToggle);
    return () =>
      window.removeEventListener("toggleMobileSidebar", handleExternalToggle);
  }, []);

  // The one page of the whole menu that fits the address best.
  const baseOf = (item) => item.url.split("?")[0];
  const fits = (base) => pathname === base || pathname.startsWith(`${base}/`);
  const basesOf = (item) => [item, ...(item.items || [])].map(baseOf);
  const bestMatch =
    filteredPrimary
      .flatMap(basesOf)
      .filter(fits)
      .sort((a, b) => b.length - a.length)[0] || "";

  const isSubItemActive = (sub) => {
    const [subBase, subQuery = ""] = sub.url.split("?");
    if (pathname !== subBase && !pathname.startsWith(`${subBase}/`)) return false;
    if (!subQuery) {
      // Exact base route (e.g. /communications/overview)
      return pathname === subBase;
    }
    const targetParams = new URLSearchParams(subQuery);
    const currentTab = searchParams?.get("tab") || "";
    const currentChannel = searchParams?.get("channel") || "";
    const wantTab = targetParams.get("tab") || "";
    const wantChannel = targetParams.get("channel") || "";
    if (wantTab) {
      if (wantChannel) return currentTab === wantTab && currentChannel === wantChannel;
      return currentTab === wantTab && !currentChannel;
    }
    if (wantChannel) {
      if (currentTab && currentTab !== "inbox") return false;
      if (wantChannel === "all") return !currentChannel || currentChannel === "all";
      return currentChannel === wantChannel;
    }
    return subBase === bestMatch;
  };

  return (
    <>
      <button
        type="button"
        aria-label={isMobileSidebarOpen ? "Close menu" : "Open menu"}
        onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
        className={cn(
          "md:hidden fixed bottom-6 right-6 z-100 p-4 rounded-full bg-[#6a2ff0] text-white shadow-xl shadow-[#6a2ff0]/30 hover:scale-105 active:scale-95 transition-transform",
          pathname === "/communications" && "hidden",
        )}
      >
        {isMobileSidebarOpen ? (
          <X className="size-6" />
        ) : (
          <Menu className="size-6" />
        )}
      </button>

      {isMobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="md:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
          onClick={() => {
            setIsMobileSidebarOpen(false);
            setIsPanelOpen(false);
          }}
        />
      )}

      <div
        ref={sidebarRef}
        className={cn(
          "flex h-screen fixed md:sticky top-0 z-50 gap-0 transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group/sidebar overflow-visible shadow-2xl md:shadow-none",
          isMobileSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0",
        )}
      >
        <aside
          id={asideId}
          className="flex flex-col items-center py-6 bg-(--sidebar-bg-custom) border-r border-sidebar-border/40 z-50 relative pointer-events-auto shrink-0 transition-all duration-500 ease-in-out w-24"
        >
          <div className="mb-6 flex shrink-0 px-4">
            <img src={BRAND.symbol} alt={BRAND.name} className="h-auto w-12" />
          </div>

          <nav
            aria-label="Main menu"
            className="flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto thin-scrollbar"
          >
            {filteredPrimary.map((item) => {
              const isActive =
                bestMatch !== "" && basesOf(item).includes(bestMatch);
              const isSelected =
                isPanelOpen && activeCategory?.title === item.title;

              return (
                <TooltipProvider key={item.title} delayDuration={0}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => handleCategoryClick(item)}
                        onMouseEnter={() => prefetchItem(item)}
                        onFocus={() => prefetchItem(item)}
                        onTouchStart={() => prefetchItem(item)}
                        type="button"
                        aria-label={item.title}
                        aria-current={isActive ? "true" : undefined}
                        aria-expanded={item.items ? isSelected : undefined}
                        className={cn(
                          css.hot,
                          "group relative flex w-full cursor-pointer flex-col items-center gap-1.5 py-2 outline-none",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-10 items-center justify-center rounded-xl transition-all duration-200 group-focus-visible:ring-2 group-focus-visible:ring-[#6a2ff0]",
                            isActive
                              ? HERE
                              : isSelected
                                ? "bg-foreground/10 text-foreground"
                                : "text-foreground/65 group-hover:bg-[#6a2ff0]/10 group-hover:text-[#6a2ff0] dark:group-hover:bg-[#a47bff]/15 dark:group-hover:text-[#c3a6ff]",
                          )}
                        >
                          <item.icon
                            className="size-[22px]"
                            strokeWidth={1.75}
                          />
                        </span>
                        <span
                          className={cn(
                            "max-w-full truncate px-1 text-xs leading-4 transition-colors",
                            isActive || isSelected
                              ? "font-medium text-foreground"
                              : "text-foreground/70 group-hover:text-foreground",
                          )}
                        >
                          {item.title}
                        </span>
                      </button>
                    </TooltipTrigger>
                  </Tooltip>
                </TooltipProvider>
              );
            })}
          </nav>

          <div className="mt-auto flex shrink-0 flex-col items-center gap-2.5 px-2 pt-4 pb-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Your account"
                  className="cursor-pointer rounded-full outline-none ring-offset-2 ring-offset-background transition-shadow hover:ring-2 hover:ring-[#6a2ff0]/50 focus-visible:ring-2 focus-visible:ring-[#6a2ff0] data-[state=open]:ring-2 data-[state=open]:ring-[#6a2ff0]"
                >
                  <AccountFace className="size-10 text-sm" />
                </button>
              </DropdownMenuTrigger>
              <AccountMenuContent side="right" sideOffset={20} />
            </DropdownMenu>
          </div>
        </aside>

        {/* Sidebar Panel */}
        <div
          className={cn(
            "h-full bg-background transition-all duration-500 ease-[cubic-bezier(0.2,0,0,1)] z-40 overflow-hidden border-l border-border shrink-0",
            isPanelOpen
              ? "w-64 opacity-100 pl-0 shadow-xl"
              : "w-0 opacity-0 pl-0",
          )}
        >
          <div className="flex flex-col h-full py-6 px-5 w-64">
            <div className="mb-5 flex items-center gap-3">
              {activeCategory?.icon && (
                <span
                  key={activeCategory.title}
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-xl animate-in zoom-in-75 duration-300 motion-reduce:animate-none",
                    HERE_SOFT,
                  )}
                >
                  <activeCategory.icon className="size-5" strokeWidth={1.75} />
                </span>
              )}
              <h2 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight text-foreground">
                {activeCategory?.title}
              </h2>
              <button
                type="button"
                aria-label="Close this menu"
                onClick={() => setIsPanelOpen(false)}
                className="cursor-pointer p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto thin-scrollbar pr-1 -mx-2 px-2">
              <div className="space-y-4">
                {(() => {
                  // Group the items
                  const groupedItems = (activeCategory?.items || []).reduce(
                    (acc, sub) => {
                      const groupName = sub.group || "UNGROUPED";
                      if (!acc[groupName]) acc[groupName] = [];
                      acc[groupName].push(sub);
                      return acc;
                    },
                    {},
                  );

                  let globalIndex = 0;
                  return Object.entries(groupedItems).map(([group, items]) => (
                    <div key={group} className="flex flex-col gap-1">
                      {group !== "UNGROUPED" && (
                        <h3 className="px-3 pb-1 pt-2 text-[13px] font-normal text-muted-foreground">
                          {groupName(group)}
                        </h3>
                      )}
                      {items.map((sub) => {
                        const idx = globalIndex++;
                        const isActive = isSubItemActive(sub);

                        return (
                          <Link
                            key={sub.title}
                            href={sub.url}
                            target={sub.newTab ? "_blank" : undefined}
                            rel={sub.newTab ? "noopener noreferrer" : undefined}
                            onClick={() => {
                              if (window.innerWidth < 1024)
                                setIsPanelOpen(false);
                            }}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              css.hot,
                              "group flex h-10 items-center gap-3 rounded-xl px-1.5 text-sm outline-none transition-colors animate-in fade-in slide-in-from-left-2 duration-300 motion-reduce:animate-none focus-visible:ring-2 focus-visible:ring-emerald-600",
                              isActive
                                ? cn(HERE_SOFT, "font-medium")
                                : "text-foreground hover:bg-foreground/[0.04]",
                            )}
                            style={{
                              animationFillMode: "both",
                              animationDelay: `${Math.min(idx, 10) * 25}ms`,
                            }}
                          >
                            {sub.icon && (
                              <span
                                className={cn(
                                  "flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                                  isActive
                                    ? "text-current"
                                    : "text-foreground/65 group-hover:text-foreground",
                                )}
                              >
                                <sub.icon className="size-4" />
                              </span>
                            )}
                            <span className="min-w-0 flex-1 truncate">{sub.title}</span>
                            {sub.newTab && (
                              <ExternalLink className="mr-1 size-3.5 shrink-0 text-muted-foreground/70 group-hover:text-foreground" />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  ));
                })()}
              </div>
            </div>

            {/* Institute Branding */}
            <div className="mt-auto flex flex-col gap-2.5 border-t border-border pt-4">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground/70">
                  <Store className="size-[18px]" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="truncate text-sm font-medium text-foreground">
                    {user.organizationName}
                  </span>
                  {user.branchName && (
                    <span className="truncate text-[13px] text-muted-foreground">
                      {user.branchName}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
