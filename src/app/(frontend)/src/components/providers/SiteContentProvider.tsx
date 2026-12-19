"use client";

import { createContext, useContext } from "react";
import type { SiteSetting } from "../../../../../payload-types";

const SiteContentContext = createContext<SiteSetting | null>(null);

export function SiteContentProvider({
  settings,
  children,
}: {
  settings: SiteSetting | null;
  children: React.ReactNode;
}) {
  return (
    <SiteContentContext.Provider value={settings}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
