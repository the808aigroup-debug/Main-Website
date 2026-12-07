import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";
import type { AuditReport, Lead } from "./types";

export const BLOB_REPORT_PREFIX = "ai-visibility/reports/";

export type LeadStore = {
  saveLead(lead: Lead): Promise<void>;
  updateLead(id: string, patch: Partial<Pick<Lead, "reportId" | "ghlStatus" | "ghlDetail" | "businessName" | "mode">>): Promise<void>;
  listLeads(): Promise<Lead[]>;
  saveReport(report: AuditReport): Promise<void>;
  getReport(id: string): Promise<AuditReport | null>;
};

const chains = new Map<string, Promise<unknown>>();

function withLock<T>(dir: string, fn: () => Promise<T>): Promise<T> {
  const previous = chains.get(dir) ?? Promise.resolve();
  const run = previous.then(fn, fn);
  chains.set(
    dir,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}

export function dataDir(env: NodeJS.ProcessEnv = process.env): string {
  if (env.DATA_DIR?.trim()) return env.DATA_DIR.trim();
  if (env.VERCEL) return path.join("/tmp", "ai-visibility-data");
  return path.join(process.cwd(), "data");
}

export function createFileStore(dir: string): LeadStore {
  const leadsPath = path.join(dir, "leads.json");
  const reportsDir = path.join(dir, "reports");

  async function readLeads(): Promise<Lead[]> {
    try {
      const raw = await readFile(leadsPath, "utf8");
      const parsed = JSON.parse(raw) as { leads?: Lead[] };
      return Array.isArray(parsed.leads) ? parsed.leads : [];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
  }

  async function writeLeads(leads: Lead[]): Promise<void> {
    await mkdir(dir, { recursive: true });
    const temp = path.join(dir, `.leads-${process.pid}-${Date.now()}.tmp`);
    await writeFile(temp, JSON.stringify({ leads }, null, 2));
    await rename(temp, leadsPath);
  }

  return {
    saveLead(lead) {
      return withLock(dir, async () => {
        const leads = await readLeads();
        leads.push(lead);
        await writeLeads(leads);
      });
    },
    updateLead(id, patch) {
      return withLock(dir, async () => {
        const leads = await readLeads();
        const index = leads.findIndex((lead) => lead.id === id);
        if (index === -1) return;
        leads[index] = { ...leads[index], ...patch };
        await writeLeads(leads);
      });
    },
    listLeads() {
      return withLock(dir, () => readLeads());
    },
    saveReport(report) {
      return withLock(dir, async () => {
        await mkdir(reportsDir, { recursive: true });
        const file = path.join(reportsDir, `${safeId(report.id)}.json`);
        const temp = `${file}.tmp`;
        await writeFile(temp, JSON.stringify(report, null, 2));
        await rename(temp, file);
      });
    },
    async getReport(id) {
      try {
        const raw = await readFile(path.join(reportsDir, `${safeId(id)}.json`), "utf8");
        return JSON.parse(raw) as AuditReport;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
  };
}

export function leadsToCsv(leads: Lead[]): string {
  const headers = [
    "id",
    "createdAt",
    "name",
    "email",
    "phone",
    "smsConsent",
    "businessName",
    "listing",
    "placeId",
    "keywords",
    "reportId",
    "mode",
    "ghlStatus",
    "ghlDetail",
  ];
  const lines = [headers.join(",")];
  for (const lead of leads) {
    lines.push(
      [
        lead.id,
        lead.createdAt,
        lead.name,
        lead.email,
        lead.phone,
        lead.smsConsent ? "yes" : "no",
        lead.businessName,
        lead.listing,
        lead.placeId,
        lead.keywords.join(" | "),
        lead.reportId ?? "",
        lead.mode,
        lead.ghlStatus,
        lead.ghlDetail ?? "",
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function safeId(id: string): string {
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) {
    throw new Error("That report id is not valid.");
  }
  return id;
}

/** Reads and writes one report JSON object. Injected in tests. */
export type ReportBlob = {
  putReport(id: string, json: string): Promise<void>;
  getReport(id: string): Promise<string | null>;
};

/**
 * Reports go to Blob when a client is passed. Leads stay on the file store.
 * A missing blob client is the DATA_DIR /tmp fallback.
 */
export function createDurableStore(files: LeadStore, blob: ReportBlob | null): LeadStore {
  if (!blob) return files;
  return {
    saveLead: (lead) => files.saveLead(lead),
    updateLead: (id, patch) => files.updateLead(id, patch),
    listLeads: () => files.listLeads(),
    async saveReport(report) {
      await blob.putReport(safeId(report.id), JSON.stringify(report));
    },
    async getReport(id) {
      const raw = await blob.getReport(safeId(id));
      if (!raw) return null;
      return JSON.parse(raw) as AuditReport;
    },
  };
}

/** Vercel Blob client. Private objects are read with the same token, so a cold start can still open /report/<id>. */
export function vercelReportBlob(token: string): ReportBlob {
  return {
    async putReport(id, json) {
      await put(`${BLOB_REPORT_PREFIX}${id}.json`, json, {
        access: "private",
        token,
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      });
    },
    async getReport(id) {
      const result = await get(`${BLOB_REPORT_PREFIX}${id}.json`, {
        access: "private",
        token,
        useCache: false,
      });
      if (!result || result.statusCode !== 200 || !result.stream) return null;
      return new Response(result.stream).text();
    },
  };
}

export function createReportStore(
  env: NodeJS.ProcessEnv = process.env,
  blobFromToken: (token: string) => ReportBlob = vercelReportBlob,
): LeadStore {
  const files = createFileStore(dataDir(env));
  const token = env.BLOB_READ_WRITE_TOKEN?.trim() || "";
  if (!token) return files;
  return createDurableStore(files, blobFromToken(token));
}

export function getStore(env: NodeJS.ProcessEnv = process.env): LeadStore {
  return createReportStore(env);
}
