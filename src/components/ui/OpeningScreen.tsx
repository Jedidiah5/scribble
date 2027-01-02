"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { PageSkeleton } from "./PageSkeleton";
import { Splash } from "./Splash";

/** False until the app has shown its first real page. Later waits are short and stay in place. */
let opened = false;

export const markOpened = () => {
  opened = true;
};

export function OpeningScreen({ label }: { label: string }) {
  const [first] = useState(() => !opened);
  return first ? <Splash /> : <PageSkeleton label={label} />;
}

/** Pages other than Today are ready as soon as they show. */
export function NoteOpened() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname !== "/today") markOpened();
  }, [pathname]);
  return null;
}
