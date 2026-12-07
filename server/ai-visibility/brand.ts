export type { SnapshotBrand as Brand } from "../../shared/snapshot-brand";
import { brandFromEnv, type SnapshotBrand } from "../../shared/snapshot-brand";

export function getBrand(env: NodeJS.ProcessEnv = process.env): SnapshotBrand {
  return brandFromEnv(env);
}
