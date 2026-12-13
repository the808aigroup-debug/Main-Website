// 808 Voice Demo Module - business_name sanitizer (shared by server + client).
// Customer-entered text is UNTRUSTED DATA. It is never treated as instructions.
export var MAX_BUSINESS_NAME = 50;
var INJECTION = /(ignore|disregard|forget|override)\b.{0,40}\b(instruction|prompt|rule|previous|above|system)|system\s*prompt|you\s+are\s+now|act\s+as|pretend\s+to|jailbreak|\bdan\b|developer\s+mode|assistant\s*:|system\s*:|user\s*:|<\/?script|https?:\/\/|www\.|\{\{|\}\}/i;
export function sanitizeBusinessName(input) {
  if (typeof input !== "string") return { value: "", rejected: false, reason: "empty" };
  var raw = input.normalize("NFKC");
  var injected = INJECTION.test(raw);
  var s = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g, " ")
    .replace(/[^A-Za-z0-9\u00C0-\u024F\u02BB\u02BC '&.,\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_BUSINESS_NAME)
    .trim();
  if (injected) return { value: "", rejected: true, reason: "instruction_pattern" };
  if (s.length < 2) return { value: "", rejected: input.trim().length > 0, reason: input.trim().length ? "too_short_after_sanitizing" : "empty" };
  return { value: s, rejected: false, reason: "ok" };
}
