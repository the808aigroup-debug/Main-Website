export type AuditVariant = "A" | "B";

export function variantFromQuery(value: string | undefined, fallback: AuditVariant): AuditVariant {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "a") return "A";
  if (normalized === "b") return "B";
  return fallback;
}
