import * as admin from "firebase-admin";
import * as dotenv from "dotenv";
import {ServiceAccount} from "firebase-admin/lib/credential";

dotenv.config();

function loadServiceAccountFromEnv(): ServiceAccount | null {
  const raw = process.env.SERVICE_ACCOUNT_JSON;
  if (!raw) {
    // console.warn("SERVICE_ACCOUNT_JSON not set.");
    return null;
  }

  // Check if it looks like a JSON string already (starts with {)
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    try {
      // Attempt to clean escaped quotes/backslashes if present from certain env injectors
      // e.g. "{\\"type\\"..." -> "{"type"..."
      // But first, try parsing strictly.
      return JSON.parse(trimmed) as ServiceAccount;
    } catch (e1) {
      console.warn("Direct JSON parse failed, attempting to clean string...", e1);
      try {
        // Simple cleanup for common escaping issues
        const cleaned = trimmed.replace(/\\\"/g, "\"").replace(/\\ /g, " ");
        return JSON.parse(cleaned) as ServiceAccount;
      } catch (e2) {
        console.error("Failed to parse raw SERVICE_ACCOUNT_JSON:", e2);
      }
    }
  }

  // Fallback: Attempt Base64 decoding
  try {
    const decoded = atob(raw);
    return JSON.parse(decoded) as ServiceAccount;
  } catch (error) {
    console.error("Error parsing/decoding SERVICE_ACCOUNT_JSON:", error);
    return null;
  }
}

const serviceAccount: ServiceAccount | null = loadServiceAccountFromEnv();

if (!admin.apps.length) {
  if (serviceAccount) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: "https://knex-client24.firebaseio.com",
      });
      console.log("Firebase Admin initialized with Service Account.");
    } catch (e) {
      console.error("Failed to init with service account, falling back to default:", e);
      admin.initializeApp();
    }
  } else {
    admin.initializeApp();
    console.log("Firebase Admin initialized with Default Credentials.");
  }
}

export const app = admin.app();
export const auth = admin.auth();
export const db = admin.firestore();
export {admin};
