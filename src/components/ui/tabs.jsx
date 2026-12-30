"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";

import { cn } from "@/lib/utils";

function Tabs({ className, ...props }) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col w-full", className)}
      {...props}
    />
  );
}

function TabsList({ className, ...props }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "inline-flex h-11 items-center justify-start gap-1 border-b border-border p-0 text-muted-foreground overflow-x-auto",
        className,
      )}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-[13px] font-medium",
        "transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "border-b-2 border-transparent -mb-[1px] cursor-pointer",
        "text-muted-foreground hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6a2ff0] focus-visible:ring-offset-1",
        "disabled:pointer-events-none disabled:opacity-50",
        "data-[state=active]:text-[#6a2ff0] data-[state=active]:border-[#6a2ff0] dark:data-[state=active]:text-[#c3a6ff] dark:data-[state=active]:border-[#a47bff]",
        "data-[state=active]:font-semibold",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "flex-1 outline-none mt-4 animate-page-enter",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6a2ff0] focus-visible:ring-offset-2",
        className,
      )}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
