import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { SNAPSHOT_PUBLIC_FALLBACK, type SnapshotPublic } from "@shared/snapshot-brand";

const BrandContext = createContext<SnapshotPublic>(SNAPSHOT_PUBLIC_FALLBACK);

function applyBrand(brand: SnapshotPublic) {
  const root = document.documentElement;
  root.dataset.theme = "salty";
  root.style.setProperty("--brand-color", brand.color);
  root.style.setProperty("--brand-accent", brand.accent);
  root.style.setProperty("--brand-ink", brand.ink);
  root.style.setProperty("--brand-salt", brand.salt);
  root.style.setProperty("--brand-signal", brand.signal);
  document.body.style.background = brand.color;
}

export function BrandProvider({ children }: { children: ReactNode }) {
  const [brand, setBrand] = useState<SnapshotPublic>(SNAPSHOT_PUBLIC_FALLBACK);

  useLayoutEffect(() => {
    applyBrand(brand);
  }, [brand]);

  useEffect(() => {
    let live = true;
    fetch("/api/ai-visibility-config")
      .then((response) => (response.ok ? response.json() : null))
      .then((json: SnapshotPublic | null) => {
        if (!live || !json?.name || !Array.isArray(json.offers)) return;
        setBrand({ ...SNAPSHOT_PUBLIC_FALLBACK, ...json, offers: json.offers });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export function useBrand(): SnapshotPublic {
  return useContext(BrandContext);
}
