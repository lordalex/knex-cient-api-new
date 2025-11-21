// functions/src/corsConfig.ts
import cors from 'cors';
// No longer need to import 'firebase-functions' just for config
// import * as functions from 'firebase-functions';

// Load environment variables for local development (still useful)
import * as dotenv from 'dotenv';
dotenv.config();

// In v2, variables set via `firebase functions:config:set yourgroup.yourkey=value`
// become process.env.YOURGROUP_YOURKEY (uppercase, dots replaced with underscores)
// OR, if you set them without a group (e.g., `firebase functions:config:set MY_KEY=value`),
// they are just process.env.MY_KEY.
// Let's assume you set them like:
// firebase functions:config:set cors.allowed_origins="..."
// firebase functions:config:set firebase.project_id="..." (Firebase often sets GCLOUD_PROJECT automatically)

const ALLOWED_ORIGINS_STRING: string =
    process.env.CORS_ALLOWED_ORIGINS || // Directly access, assuming you set it as CORS_ALLOWED_ORIGINS
    process.env.ALLOWED_ORIGINS ||      // Or just ALLOWED_ORIGINS (from .env)
    'http://localhost:3000';           // Default

const allowedOriginsConfig: string[] = ALLOWED_ORIGINS_STRING
    .split(',')
    .map((origin: string) => origin.trim())
    .filter((origin: string) => origin.length > 0);

const allowedOrigins: (string | RegExp)[] = [...allowedOriginsConfig];

// GCLOUD_PROJECT is usually automatically available in the Cloud Functions environment
const firebaseProjectId: string | undefined = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;

if (firebaseProjectId) {
    allowedOrigins.push(new RegExp(`https?:\/\/([a-zA-Z0-9-]+--)?${firebaseProjectId}\\.web\\.app`));
    allowedOrigins.push(new RegExp(`https?:\/\/${firebaseProjectId}\\.firebaseapp\\.com`));
} else if (process.env.NODE_ENV !== 'production') {
    const localDevProjectId = process.env.PROJECT_ID_FOR_CORS_REGEX || 'knex-client24'; // Allow overriding for local regex
    console.warn(`Firebase Project ID not found for dynamic CORS. Using '${localDevProjectId}' for Firebase regexes.`);
    allowedOrigins.push(new RegExp(`https?:\/\/.*--(${localDevProjectId})\\.web\\.app$`));
    allowedOrigins.push(new RegExp(`https?:\/\/${localDevProjectId}\\.web\\.app$`));
    allowedOrigins.push(new RegExp(`https?:\/\/${localDevProjectId}\\.firebaseapp\\.com$`));
}

console.log("CORS Allowed Origins Configured:", allowedOrigins.map(o => o.toString()));

export const corsOptions: cors.CorsOptions = {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
        if (!origin) {
            return callback(null, true);
        }
        if (allowedOrigins.some(allowedOrigin => {
            if (typeof allowedOrigin === 'string') {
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
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'idToken'],
    credentials: true,
    optionsSuccessStatus: 204
};

export const configuredCors = cors(corsOptions);
