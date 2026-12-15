import { businessNamedIn } from "./ai";
import type { AssistantBrief, ListingComparison, PublicPlace } from "./types";

/** Published standard rates for gpt-4o-mini, USD per 1M tokens. https://developers.openai.com/api/docs/pricing */
export const GPT4O_MINI_USD_PER_MILLION = { input: 0.15, output: 0.6 };

/** A typical version B call is about 200 input tokens and 400 output tokens. */
export const TYPICAL_BRIEF_TOKENS = { input: 200, output: 400 };

export function estimateGpt4oMiniUsd(inputTokens: number, outputTokens: number): number {
  return (inputTokens * GPT4O_MINI_USD_PER_MILLION.input + outputTokens * GPT4O_MINI_USD_PER_MILLION.output) / 1_000_000;
}

/** Drop the town from a keyword so the question does not say the town twice. */
export function servicePhrase(keyword: string, town: string): string {
  const escaped = town.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let text = escaped ? keyword.replace(new RegExp(`\\b${escaped}\\b`, "ig"), " ") : keyword;
  text = text
    .replace(/\b(hawaii|hi)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(in|for)\s+/i, "")
    .replace(/\s+(in|for)$/i, "")
    .trim();
  return text || "local business";
}

export function assistantQuestions(businessName: string, town: string, service: string): { known: string; recommend: string } {
  const place = town.trim() || "Hawaii";
  const where = /hawaii/i.test(place) ? place : `${place}, Hawaii`;
  return {
    known: `What do you know about ${businessName} in ${where}?`,
    recommend: `Who would you recommend for ${service} in ${where}?`,
  };
}

export function compareAnswerToListing(answer: string, place: PublicPlace, service: string): ListingComparison[] {
  const haystack = answer.toLowerCase();
  const phone = place.nationalPhoneNumber || place.internationalPhoneNumber || "";
  const phoneDigits = phone.replace(/\D/g, "").slice(-7);
  const host = websiteHost(place.websiteUri);
  const hours = place.weekdayDescriptions.join(" ");
  const category = place.primaryTypeDisplayName || service;
  return [
    {
      label: "Name",
      listing: place.name,
      status: businessNamedIn(answer, place.name) ? "mentioned" : "not mentioned",
    },
    phoneStatus(phone, phoneDigits, haystack),
    hoursStatus(hours, haystack),
    {
      label: "Website",
      listing: place.websiteUri || "",
      status: !place.websiteUri ? "not on the listing" : host && haystack.includes(host) ? "mentioned" : "not mentioned",
    },
    {
      label: "Category",
      listing: category
        ? `${category}. A separate services menu is not in the public listing.`
        : "",
      status: !category
        ? "not on the listing"
        : haystack.includes(category.toLowerCase())
          ? "mentioned"
          : "not mentioned",
    },
  ];
}

export function sampleAssistantBrief(place: PublicPlace, service: string, askedOn: string): AssistantBrief {
  const town = place.town || "Hawaii";
  const questions = assistantQuestions(place.name, town, service);
  const host = websiteHost(place.websiteUri);
  const known = `I know the name ${place.name} in ${town}. I do not have a confirmed phone number or opening hours. ${
    host ? `A site mentioned with that name is ${host}.` : "I do not have a website for them."
  }`;
  const recommend = `For ${service.toLowerCase()} in ${town}, I would look at local listings. I am not recommending ${place.name}, and this answer can change.`;
  return {
    sample: true,
    provider: "sample",
    model: null,
    promptTokens: null,
    completionTokens: null,
    askedOn,
    questions: [
      { question: questions.known, answer: known },
      { question: questions.recommend, answer: recommend },
    ],
    comparisons: compareAnswerToListing(`${known} ${recommend}`, place, service),
  };
}

export async function runAssistantBrief(args: {
  place: PublicPlace;
  service: string;
  askedOn: string;
  sample: boolean;
  /** When true, only the OpenAI ChatGPT API is used. No other model is labeled as ChatGPT. */
  openaiOnly?: boolean;
  env: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}): Promise<AssistantBrief> {
  const town = args.place.town || "Hawaii";
  const questions = assistantQuestions(args.place.name, town, args.service);
  if (args.sample) {
    console.info("[assistant-brief]", JSON.stringify({ provider: "sample", reason: "example report; OpenAI was not called" }));
    return sampleAssistantBrief(args.place, args.service, args.askedOn);
  }
  const provider = selectProvider(args.env, args.fetchImpl ?? fetch, args.openaiOnly === true);
  if (!provider) {
    const brief = sampleAssistantBrief(args.place, args.service, args.askedOn);
    console.info("[assistant-brief]", JSON.stringify({ provider: "sample", model: null, promptTokens: null, completionTokens: null }));
    return brief;
  }
  const prompt = [
    "Answer the two questions from what you already know. If you do not know a phone number, website, or hours, say you do not know. Do not invent those details. Do not promise that any business will be recommended.",
    "",
    `1. ${questions.known}`,
    `2. ${questions.recommend}`,
    "",
    "Start each answer with its number.",
  ].join("\n");
  try {
    const result = await provider.complete(prompt);
    console.info(
      "[assistant-brief]",
      JSON.stringify({
        provider: provider.id,
        model: result.model,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
      }),
    );
    return {
      sample: false,
      provider: provider.id,
      model: result.model,
      promptTokens: result.promptTokens,
      completionTokens: result.completionTokens,
      askedOn: args.askedOn,
      questions: splitAnswers(result.text, questions),
      comparisons: compareAnswerToListing(result.text, args.place, args.service),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The request failed.";
    console.info("[assistant-brief]", JSON.stringify({ provider: provider.id, model: provider.model, error: message.slice(0, 160) }));
    return {
      sample: false,
      provider: provider.id,
      model: provider.model,
      promptTokens: null,
      completionTokens: null,
      askedOn: args.askedOn,
      questions: [
        { question: questions.known, answer: "This assistant did not answer. No result was invented." },
        { question: questions.recommend, answer: "This assistant did not answer. No result was invented." },
      ],
      comparisons: compareAnswerToListing("", args.place, args.service),
    };
  }
}

type Completion = { text: string; model: string; promptTokens: number | null; completionTokens: number | null };

function selectProvider(env: NodeJS.ProcessEnv, fetchImpl: typeof fetch, openaiOnly = false): { id: "openai" | "xai"; model: string; complete: (prompt: string) => Promise<Completion> } | null {
  const openai = env.OPENAI_API_KEY?.trim();
  if (openai) {
    const model = env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    return { id: "openai", model, complete: (prompt) => completeChat("https://api.openai.com/v1/chat/completions", openai, model, prompt, fetchImpl) };
  }
  if (openaiOnly) return null;
  const xai = env.XAI_API_KEY?.trim();
  if (xai) {
    const model = env.XAI_MODEL?.trim() || "grok-3";
    return { id: "xai", model, complete: (prompt) => completeChat("https://api.x.ai/v1/chat/completions", xai, model, prompt, fetchImpl) };
  }
  return null;
}

async function completeChat(url: string, apiKey: string, model: string, prompt: string, fetchImpl: typeof fetch): Promise<Completion> {
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`HTTP ${response.status}. ${raw.replaceAll(apiKey, "[redacted]").slice(0, 160)}`);
  const payload = JSON.parse(raw) as {
    model?: string;
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = payload.choices?.[0]?.message?.content?.trim() || "";
  if (!text) throw new Error("The model returned an empty reply.");
  return {
    text,
    model: payload.model || model,
    promptTokens: typeof payload.usage?.prompt_tokens === "number" ? payload.usage.prompt_tokens : null,
    completionTokens: typeof payload.usage?.completion_tokens === "number" ? payload.usage.completion_tokens : null,
  };
}

function splitAnswers(text: string, questions: { known: string; recommend: string }): { question: string; answer: string }[] {
  const second = text.search(/(?:^|\n)\s*2[\).\s]/);
  if (second > 0) {
    return [
      { question: questions.known, answer: text.slice(0, second).trim() },
      { question: questions.recommend, answer: text.slice(second).trim() },
    ];
  }
  return [
    { question: questions.known, answer: text },
    { question: questions.recommend, answer: text },
  ];
}

function websiteHost(uri: string | null): string {
  if (!uri) return "";
  try {
    return new URL(uri).host.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function phoneStatus(phone: string, last7: string, haystack: string): ListingComparison {
  if (!phone) return { label: "Phone", listing: "", status: "not on the listing" };
  const digits = haystack.replace(/\D/g, "");
  return { label: "Phone", listing: phone, status: last7.length >= 7 && digits.includes(last7) ? "mentioned" : "not mentioned" };
}

function hoursStatus(hours: string, haystack: string): ListingComparison {
  if (!hours.trim()) return { label: "Hours", listing: "", status: "not on the listing" };
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const listedDays = days.filter((day) => hours.toLowerCase().includes(day));
  const mentioned = listedDays.some((day) => haystack.includes(day));
  return { label: "Hours", listing: hours, status: mentioned ? "mentioned" : "not mentioned" };
}
