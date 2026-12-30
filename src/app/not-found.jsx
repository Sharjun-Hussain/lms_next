"use client";

import { ArrowLeft, RefreshCw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center font-sans overflow-hidden">
      <div className="max-w-2xl w-full flex flex-col items-center">
        {/* SVG Image container - made larger */}
        <div className="relative w-80 h-80 md:w-96 md:h-96 mb-6 drop-shadow-xl z-10">
          <Image
            src="/404.svg"
            alt="404 - Not Found"
            fill
            className="object-contain"
            priority
          />
        </div>

        {/* Text Content */}
        <div className="space-y-4 relative z-20">
          <h1 className="error-text text-2xl md:text-3xl font-bold tracking-tight text-foreground mb-2 whitespace-nowrap">
            Aaaah! Something went wrong
          </h1>

          <p className="error-text text-base md:text-lg text-muted-foreground font-medium leading-relaxed max-w-sm mx-auto">
            Brace yourself till we get the error fixed. <br />
            You may also refresh the page or try again later.
          </p>
        </div>

        {/* Action Buttons - rectangular with standard radius */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mt-10">
          <Button
            asChild
            className="error-btn h-11 px-6 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-900/10 font-bold transition-all hover:scale-105 active:scale-95 border-0"
          >
            <Link href="/">
              <ArrowLeft className="size-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>

          <Button
            variant="outline"
            className="error-btn h-11 px-6 border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600 bg-transparent text-slate-700 dark:text-slate-300 shadow-md font-bold transition-all hover:scale-105 active:scale-95"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="size-4 mr-2" />
            Refresh Page
          </Button>
        </div>
      </div>
    </div>
  );
}
