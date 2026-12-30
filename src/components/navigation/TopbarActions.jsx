"use client";

import { useSession } from "next-auth/react";
import { NotificationDropdown } from "@/components/notifications/NotificationDropdown";
import { PageSearch } from "./PageSearch";
import css from "./topbar.module.css";
import { UserWorkspaceMenu } from "./UserWorkspaceMenu";

/** Search, bell and profile: the same on the dashboard and every staff page. */
export function TopbarActions() {
  const { data: session } = useSession();

  return (
    <>
      <PageSearch />

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <NotificationDropdown session={session} />

        <UserWorkspaceMenu
          id="dashboard-user-menu"
          className="ml-1 max-sm:border-0 max-sm:bg-transparent max-sm:p-0 max-sm:[&>svg]:hidden"
        />
      </div>
    </>
  );
}
