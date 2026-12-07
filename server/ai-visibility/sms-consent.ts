import { consentSentence } from "../../shared/snapshot-brand";
import { getBrand } from "./brand";

/**
 * SMS consent shown next to the checkbox.
 * Checking the box does not send a text. GoHighLevel workflows do that.
 * Set SMS_CONSENT_TEXT to replace the generated sentence. Names come from the brand.
 */
export function smsConsentText(env: NodeJS.ProcessEnv = process.env): string {
  const custom = env.SMS_CONSENT_TEXT?.trim();
  if (custom) return custom;
  const brand = getBrand(env);
  return consentSentence(brand.legalName || brand.name);
}
