import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buildSampleReport } from "./sample";
import { createDurableStore, createFileStore, createReportStore, type ReportBlob } from "./store";

function memoryBlob(): ReportBlob & { objects: Map<string, string> } {
  const objects = new Map<string, string>();
  return {
    objects,
    async putReport(id, json) {
      objects.set(id, json);
    },
    async getReport(id) {
      return objects.get(id) ?? null;
    },
  };
}

function exampleReport(id: string) {
  return buildSampleReport({
    id,
    createdAt: "2026-12-06T18:00:00.000Z",
    keywords: ["plumber Kihei"],
    agencyName: "808 AI Group",
    bookingUrl: null,
    gridSize: 3,
    radiusMiles: 2,
    searchRadiusMeters: 1600,
  });
}

describe("report storage", () => {
  it("keeps a report in blob when the file disk is empty, which is a cold start", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "aiv-blob-"));
    const files = createFileStore(dir);
    const blob = memoryBlob();
    const store = createDurableStore(files, blob);
    const report = exampleReport("reportblob1");
    await store.saveReport(report);
    expect(blob.objects.get("reportblob1")).toContain("Hale Kai Plumbing");
    expect(await files.getReport("reportblob1")).toBeNull();
    expect((await store.getReport("reportblob1"))?.business.name).toBe("Hale Kai Plumbing");
  });

  it("falls back to the file store when blob is not configured", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "aiv-file-"));
    const files = createFileStore(dir);
    const store = createDurableStore(files, null);
    const report = exampleReport("reportfile01");
    await store.saveReport(report);
    expect((await files.getReport("reportfile01"))?.id).toBe("reportfile01");
    expect((await store.getReport("reportfile01"))?.id).toBe("reportfile01");
  });

  it("uses blob only when BLOB_READ_WRITE_TOKEN is set", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "aiv-choose-"));
    const blob = memoryBlob();
    const factory = vi.fn(() => blob);
    const without = createReportStore({ DATA_DIR: dir }, factory);
    expect(factory).not.toHaveBeenCalled();
    await without.saveReport(exampleReport("reportfile02"));
    expect(blob.objects.size).toBe(0);
    expect((await without.getReport("reportfile02"))?.id).toBe("reportfile02");

    const withToken = createReportStore({ DATA_DIR: dir, BLOB_READ_WRITE_TOKEN: "blob-token" }, factory);
    expect(factory).toHaveBeenCalledWith("blob-token");
    await withToken.saveReport(exampleReport("reportblob02"));
    expect(blob.objects.has("reportblob02")).toBe(true);
    expect(await createFileStore(dir).getReport("reportblob02")).toBeNull();
    expect((await withToken.getReport("reportblob02"))?.id).toBe("reportblob02");
  });
});
