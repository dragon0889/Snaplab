"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const KEY = "snaplab:list";

/** Put on the lesson list: remembers which tab the student is looking at, for the way back. */
export function RememberList({ href }: { href: string }) {
  useEffect(() => {
    try {
      window.sessionStorage.setItem(KEY, href);
    } catch {
      /* storage blocked: the back button simply opens the full list */
    }
  }, [href]);
  return null;
}

/** The back button of a lesson page: returns to the tab the student came from. */
export function BackToList() {
  const [href, setHref] = useState("/lessons");
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(KEY);
      if (saved?.startsWith("/lessons")) setHref(saved);
    } catch {
      /* keep the full list */
    }
  }, []);
  return (
    <Button asChild variant="soft" size="sm" className="h-10 shrink-0">
      <Link href={href} aria-label="Quay lại danh sách bài">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        <span className="hidden sm:inline">Danh sách bài</span>
      </Link>
    </Button>
  );
}
