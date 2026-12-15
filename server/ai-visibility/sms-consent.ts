/**
 * SMS consent shown next to the checkbox.
 * Checking the box does not send a text. GoHighLevel workflows do that.
 * Set SMS_CONSENT_TEXT to replace the generated sentence. Names come from env.
 */
export function smsConsentText(env: NodeJS.ProcessEnv = process.env): string {
  const custom = env.SMS_CONSENT_TEXT?.trim();
  if (custom) return custom;
  const who = env.AGENCY_LEGAL_NAME?.trim() || env.AGENCY_NAME?.trim() || env.NEXT_PUBLIC_AGENCY_NAME?.trim() || "the business that runs this site";
  return `I agree to receive text messages from ${who} at the mobile number above, including updates about my request, appointment reminders, and occasional offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out at any time or HELP for help. Consent is not a condition of any purchase. Checking this box does not send a text from this website.`;
}
