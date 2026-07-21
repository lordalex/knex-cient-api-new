// functions/src/corsConfig.ts
import cors from "cors";
// No longer need to import 'firebase-functions' just for config
// import * as functions from 'firebase-functions';

// Load environment variables for local development (still useful)
import * as dotenv from "dotenv";
dotenv.config();

const ALLOWED_ORIGINS_STRING: string =
    process.env.CORS_ALLOWED_ORIGINS ||
    process.env.ALLOWED_ORIGINS ||
    "http://localhost:3000";

const allowedOriginsConfig: string[] = ALLOWED_ORIGINS_STRING
  .split(",")
  .map((origin: string) => origin.trim())
  .filter((origin: string) => origin.length > 0);

const allowedOrigins: (string | RegExp)[] = [...allowedOriginsConfig];

const firebaseProjectId: string | undefined =
  process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;

if (firebaseProjectId) {
  allowedOrigins.push(
    new RegExp(`https://([a-zA-Z0-9-]+--)?${firebaseProjectId}\.web\.app`)
  );
  allowedOrigins.push(
    new RegExp(`https://${firebaseProjectId}\.firebaseapp\.com`)
  );
} else if (process.env.NODE_ENV !== "production") {
  const localDevProjectId =
    process.env.PROJECT_ID_FOR_CORS_REGEX || "knex-client24";
  console.warn(
    "Firebase Project ID not found for dynamic CORS. " +
    `Using '${localDevProjectId}' for Firebase regexes.`
  );
  allowedOrigins.push(
    new RegExp(`https://.*--(${localDevProjectId})\.web\.app$`)
  );
  allowedOrigins.push(
    new RegExp(`https://${localDevProjectId}\.web\.app$`)
  );
  allowedOrigins.push(
    new RegExp(`https://${localDevProjectId}\.firebaseapp\.com$`)
  );
}

console.log(
  "CORS Allowed Origins Configured:",
  allowedOrigins.map((o) => o.toString())
);

export const corsOptions: cors.CorsOptions = {
  origin: (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void
  ) => {
    if (!origin) {
      return callback(null, true);
    }
    if (allowedOrigins.some((allowedOrigin) => {
      if (typeof allowedOrigin === "string") {
        return allowedOrigin === origin;
      } else if (allowedOrigin instanceof RegExp) {
        return allowedOrigin.test(origin);
      }
      return false;
    })) {
      return callback(null, true);
    } else {
      console.warn(`CORS: Origin ${origin} not allowed by policy.`);
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "idToken",
  ],
  credentials: true,
  optionsSuccessStatus: 204,
};

export const configuredCors = cors(corsOptions);
