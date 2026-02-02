// Lazy, self-contained Brevo client init that always reads the env at runtime
import "dotenv/config";
import SibApiV3Sdk from "sib-api-v3-sdk";

let configured = false;
const client = SibApiV3Sdk.ApiClient.instance;

function ensureConfigured() {
  if (configured) return;
  const key = process.env.BREVO_API_KEY;
  if (!key) {
    // Keep this as error so it's obvious in logs if calls happen without a key
    console.error("[Brevo] BREVO_API_KEY missing at runtime");
    return;
  }
  client.authentications["api-key"].apiKey = key;
  configured = true;
}

/**
 * Get a TransactionalEmailsApi instance, ensuring the API key is set.
 */
export function getBrevoApi() {
  ensureConfigured();
  return new SibApiV3Sdk.TransactionalEmailsApi();
}
