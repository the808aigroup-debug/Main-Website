import type { AiCheck, AiProviderId } from "./types";

const LEGAL_SUFFIXES = new Set(["llc", "inc", "incorporated", "co", "company", "ltd", "limited", "corp", "corporation"]);

export function buildAiPrompt(category: string, town: string | null): string {
  const cleanCategory = category.trim() || "local business";
  const cleanTown = town?.trim() ?? "";
  const place = cleanTown && !/hawaii/i.test(cleanTown) ? `${cleanTown}, Hawaii` : cleanTown || "Hawaii";
  return `best ${cleanCategory} in ${place}`;
}

/**
 * True when the reply names this business.
 * A one-word name has to be at least 10 characters so "Plumbing" or "Honolulu" does not count.
 */
export function businessNamedIn(answer: string, businessName: string): boolean {
  const answerWords = words(answer);
  const candidate = words(businessName);
  if (candidate.length === 0) return false;
  if (candidate.join("").length < 4) return false;
  if (candidate.length === 1 && candidate[0].length < 10) return false;
  return includesSequence(answerWords, candidate);
}

export function words(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => !LEGAL_SUFFIXES.has(word));
}

function includesSequence(haystack: string[], needle: string[]): boolean {
  if (needle.length === 0 || needle.length > haystack.length) return false;
  for (let index = 0; index <= haystack.length - needle.length; index += 1) {
    let matched = true;
    for (let offset = 0; offset < needle.length; offset += 1) {
      if (haystack[index + offset] !== needle[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

type Provider = {
  id: AiProviderId;
  label: string;
  envKey: string;
  modelKey: string;
  defaultModel: string;
  ask: (prompt: string, apiKey: string, model: string, fetchImpl: typeof fetch) => Promise<string>;
};

const PROVIDERS: Provider[] = [
  {
    id: "openai",
    label: "ChatGPT",
    envKey: "OPENAI_API_KEY",
    modelKey: "OPENAI_MODEL",
    defaultModel: "gpt-4o-mini",
    ask: askOpenAiCompatible("https://api.openai.com/v1/chat/completions"),
  },
  {
    id: "anthropic",
    label: "Claude",
    envKey: "ANTHROPIC_API_KEY",
    modelKey: "ANTHROPIC_MODEL",
    defaultModel: "claude-3-5-haiku-latest",
    ask: askAnthropic,
  },
  {
    id: "gemini",
    label: "Gemini",
    envKey: "GEMINI_API_KEY",
    modelKey: "GEMINI_MODEL",
    defaultModel: "gemini-2.5-flash",
    ask: askGemini,
  },
  {
    id: "perplexity",
    label: "Perplexity",
    envKey: "PERPLEXITY_API_KEY",
    modelKey: "PERPLEXITY_MODEL",
    defaultModel: "sonar",
    ask: askOpenAiCompatible("https://api.perplexity.ai/chat/completions"),
  },
  {
    id: "xai",
    label: "Grok",
    envKey: "XAI_API_KEY",
    modelKey: "XAI_MODEL",
    defaultModel: "grok-3",
    ask: askOpenAiCompatible("https://api.x.ai/v1/chat/completions"),
  },
];

export function runAiChecks(args: {
  businessName: string;
  category: string;
  town: string | null;
  env: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  sample: boolean;
}): Promise<{ prompt: string; checks: AiCheck[] }> {
  const prompt = buildAiPrompt(args.category, args.town);
  if (args.sample) {
    return Promise.resolve({ prompt, checks: sampleAiChecks() });
  }
  if (args.env.AI_VISIBILITY_ENABLED === "false") {
    return Promise.resolve({
      prompt,
      checks: PROVIDERS.map((provider) => notChecked(provider, "Not checked. AI visibility is turned off.")),
    });
  }
  const fetchImpl = args.fetchImpl ?? fetch;
  return Promise.all(
    PROVIDERS.map(async (provider) => {
      const apiKey = args.env[provider.envKey]?.trim();
      if (!apiKey) return notChecked(provider, "Not checked. No API key is set for this platform.");
      const model = args.env[provider.modelKey]?.trim() || provider.defaultModel;
      try {
        const answer = await provider.ask(prompt, apiKey, model, fetchImpl);
        const found = businessNamedIn(answer, args.businessName);
        return {
          provider: provider.id,
          label: provider.label,
          status: found ? "found" : "not_found",
          sample: false,
          detail: found
            ? "This reply named the business. Models answer differently each time, so this is one snapshot."
            : "This reply did not name the business. That is not a ranking, and another reply might differ.",
        } satisfies AiCheck;
      } catch (error) {
        const message = error instanceof Error ? error.message : "The request failed.";
        return {
          provider: provider.id,
          label: provider.label,
          status: "error",
          sample: false,
          detail: `Not checked. The request failed: ${message.replace(apiKey, "[redacted]").slice(0, 180)}`,
        } satisfies AiCheck;
      }
    }),
  ).then((checks) => ({ prompt, checks }));
}

function notChecked(provider: Provider, detail: string): AiCheck {
  return { provider: provider.id, label: provider.label, status: "not_checked", detail, sample: false };
}

function sampleAiChecks(): AiCheck[] {
  return [
    {
      provider: "openai",
      label: "ChatGPT",
      status: "found",
      sample: true,
      detail: "Sample illustration. No model was called. A live audit marks Found only when that reply names the business.",
    },
    {
      provider: "anthropic",
      label: "Claude",
      status: "not_found",
      sample: true,
      detail: "Sample illustration. No model was called.",
    },
    {
      provider: "gemini",
      label: "Gemini",
      status: "not_checked",
      sample: true,
      detail: "Sample illustration of the not-checked state. A live audit uses this when no API key is set.",
    },
    {
      provider: "perplexity",
      label: "Perplexity",
      status: "not_found",
      sample: true,
      detail: "Sample illustration. No model was called.",
    },
    {
      provider: "xai",
      label: "Grok",
      status: "found",
      sample: true,
      detail: "Sample illustration. No model was called.",
    },
  ];
}

const SYSTEM_PROMPT =
  "Answer as a local recommendation. Name real businesses you know, or say you do not know specific businesses. Do not invent a business to fill the list.";

function askOpenAiCompatible(url: string) {
  return async (prompt: string, apiKey: string, model: string, fetchImpl: typeof fetch) => {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 300,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });
    const payload = await readJson(response, apiKey);
    const text = payload?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || text.trim().length === 0) {
      throw new Error("The model returned an empty reply.");
    }
    return text;
  };
}

async function askAnthropic(prompt: string, apiKey: string, model: string, fetchImpl: typeof fetch): Promise<string> {
  const response = await fetchImpl("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 300,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  const payload = await readJson(response, apiKey);
  const block = payload?.content?.find((item) => item.type === "text");
  const text = block && block.type === "text" ? block.text?.trim() : "";
  if (!text) throw new Error("The model returned an empty reply.");
  return text;
}

async function askGemini(prompt: string, apiKey: string, model: string, fetchImpl: typeof fetch): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: `${SYSTEM_PROMPT}\n\n${prompt}` }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 300 },
    }),
    signal: AbortSignal.timeout(25_000),
  });
  const payload = await readJson(response, apiKey);
  const text = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("\n");
  if (!text || text.trim().length === 0) throw new Error("The model returned an empty reply.");
  return text;
}

type ChatPayload = {
  choices?: { message?: { content?: string } }[];
  content?: { type?: string; text?: string }[];
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string };
};

async function readJson(response: Response, apiKey: string): Promise<ChatPayload> {
  const text = await response.text();
  const cleaned = text.replaceAll(apiKey, "[redacted]");
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}. ${cleaned.replace(/\s+/g, " ").slice(0, 160)}`);
  }
  try {
    return JSON.parse(text) as ChatPayload;
  } catch {
    throw new Error("The model returned a body we could not read.");
  }
}
