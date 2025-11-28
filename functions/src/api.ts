import { IncomingMessage, ServerResponse } from 'http';
import * as functions from 'firebase-functions';
import { Storage } from '@google-cloud/storage';
import { parse } from 'url';
import cors from 'cors';
import * as dotenv from 'dotenv';
import axios, { AxiosResponse } from 'axios';
import { verifyToken } from './userAuth';

dotenv.config();

// Configuration
const knexApiUrl = process.env.KNEX_API_URL || 'https://api.knex-app.xyz/api';
const gcsBucketName = process.env.GCS_BUCKET_NAME || 'knex-client24.appspot.com';
const knexBackendToken = process.env.KNEX_BACKEND_TOKEN;

// Validation for Production
if (knexApiUrl === 'https://api.knex-app.xyz/api' && process.env.NODE_ENV === 'production') {
    console.error("FATAL ERROR: KNEX_API_URL is not configured for production!");
}
if (!knexBackendToken && process.env.NODE_ENV === 'production') {
    console.error("FATAL ERROR: KNEX_BACKEND_TOKEN is not configured for production!");
}

const corsHandler = cors({ origin: true });

// --- Interfaces ---
interface FileContent { file_content: string; }
interface ErrorResponse { error: string; }
interface KnexApiResponse<T> {
    status?: string | number; data?: T; result?: T; tickets?: T; message?: string; pin?: string; error?: string;
}

// --- Endpoints Configuration ---

// 1. Valid Endpoints from OpenAPI Specification (Target Paths)
const OPENAPI_ENDPOINTS = [
    "backfillCompanyId",
    "confirmPayment",
    "createAttendant",
    "createCompanyAndUpdateProfile",
    "createLocation",
    "createProvisionalTicket",
    "createTicket",
    "createTicketForAttendant",
    "createUser",
    "createUserClient",
    "generate-car-details",
    "generatePINandticket",
    "generateReport",
    "get-enum",
    "getAttendants",
    "getAttendantsForAdmin",
    "getAttendantsForCompany",
    "getBusinessProfile",
    "getCompany",
    "getCompanyDetailsForAdmin",
    "getLatestTicket",
    "getLocationsForCompany",
    "getLocationsForCompanyForAdmin",
    "getSumTipsForAdmin",
    "getSumTipsForAdminPerAttendant",
    "getTicketByPIN",
    "getTicketList",
    "getTicketListForAdmin",
    "getTipsForAdmin",
    "getUser",
    "getUserByEmail",
    "getUserProfileByEmail",
    "getUsersForCompany",
    "insert",
    "linkUserClientToTicketByProvisionalPIN",
    "migrateData",
    "registerAttendant",
    "search",
    "searchUser",
    "setCarLocation",
    "setKeysLocation",
    "setTicketStatus",
    "setTicketTip",
    "setTicketToCancel",
    "setTicketToProcessing",
    "setToCancelForClient",
    "setToDeparture",
    "setToDepartureCasual",
    "ticketToParked",
    "update",
    "updateAttendant",
    "updateCompany",
    "updateLocation",
    "updateUser"
];

// 2. Aliases: Mapping Legacy/Frontend names to OpenAPI Paths
const ENDPOINT_ALIASES: Record<string, string> = {
    "cancelTicket": "setTicketToCancel",
    "setTip": "setTicketTip",
    "ticketToDeparture": "setToDeparture",
    "ticketToDepartureCasual": "setToDepartureCasual",
    "createCasualUser": "createUserClient",        // Map casual user creation to client creation
    "linkUserClientToProvisionalTicket": "linkUserClientToTicketByProvisionalPIN",
    "linkUserClientToTicketByProvisionalPIN": "linkUserClientToTicketByProvisionalPIN" // Self-map for casual check
};

// 3. Casual Endpoints: These DO NOT require an App User ID Token (e.g., Public/Kiosk endpoints)
//    Note: The Proxy will still sign the request to the Backend using 'knexBackendToken'.
const CASUAL_ENDPOINTS = [
    "createCasualUser",
    "linkUserClientToTicketByProvisionalPIN",
    "linkUserClientToProvisionalTicket",
    "ticketToDepartureCasual",
    "setToDepartureCasual",
    "getTicketByPIN",
    "createProvisionalTicket"
];

// --- Helper Functions ---

async function readFileContent(fileName: string): Promise<FileContent | ErrorResponse> {
    const storage = new Storage();
    const file = storage.bucket(gcsBucketName).file(fileName);
    try {
        const [exists] = await file.exists();
        if (!exists) {
            return { error: `File ${fileName} not found in bucket ${gcsBucketName}` };
        }
        const [content] = await file.download();
        return { file_content: content.toString('utf-8') };
    } catch (error: any) {
        return { error: `Error reading file content: ${error.toString()}` };
    }
}

async function makeKnexApiRequest<T, R>(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    requestData: T | null = null
): Promise<KnexApiResponse<R>> {
    try {
        if (!knexBackendToken) {
            console.error("FATAL: KNEX Backend Token is not configured!");
        }
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        let response: AxiosResponse<KnexApiResponse<R>>;
        const fullUrl = `${knexApiUrl}/${endpoint}`;

        // Forward request with Backend Token
        if (method === 'GET') {
            const params = requestData ? { ...requestData, idToken: knexBackendToken } : { idToken: knexBackendToken };
            response = await axios.get<KnexApiResponse<R>>(fullUrl, { headers, params });
        } else {
            const payloadForKnex = { "idToken": knexBackendToken, data: requestData };
            response = await axios.post<KnexApiResponse<R>>(fullUrl, payloadForKnex, { headers });
        }

        if (response.status >= 300) {
            console.error(`KNEX API Error [${endpoint}]:`, response.status, response.data);
            const errorMessage = response.data?.error || response.data?.message || JSON.stringify(response.data);
            return { error: `KNEX API Error: ${response.status} - ${errorMessage}` };
        }
        return response.data;
    } catch (error: any) {
        console.error(`Error calling KNEX API [${endpoint}]:`, error.isAxiosError ? error.message : error);
        if(error.isAxiosError && error.response) {
             return { status: error.response.status, error: error.response.data?.error || error.message };
        }
        return { status: 500, error: JSON.stringify(error) };
    }
}

// --- Main Handler ---

const htmlServerImplementation = async (req: functions.https.Request, res: functions.Response<any>) => {
    const method = req.method || '';
    const parsedUrl = parse(req.url || '', true);
    const segments = parsedUrl.pathname?.split('/').filter(Boolean) || [];
    let endpoint = segments[1] || ''; // Format: /api/{endpoint}

    // A. Static File Serving (Root path or non-api paths)
    if (segments[0] !== 'api') {
        let name = segments.join('/') || "index.html";
        let contentType = "text/html";
        if (name.endsWith(".png")) contentType = "image/png";
        else if (name.endsWith(".jpg")) contentType = "image/jpeg";
        else if (name.endsWith(".css")) contentType = "text/css";
        else if (name.endsWith(".js")) contentType = "application/javascript";
        
        try {
            const fileResponse = await readFileContent(name);
            if ('file_content' in fileResponse) {
                return res.status(200).contentType(contentType).send(fileResponse.file_content);
            } else {
                return res.status(404).json(fileResponse);
            }
        } catch (err: any) {
            return res.status(500).json({ error: `Error serving static file: ${err.toString()}` });
        }
    }

    // B. API Request Handling
    let clientContent: any | undefined;
    let requestPayload: any = null;

    if (['POST', 'PUT', 'DELETE'].includes(method)) {
        clientContent = req.body as any;
        requestPayload = (clientContent && clientContent.data != undefined) ? clientContent.data : clientContent;
    } else if (method === 'GET') {
        clientContent = req.query as any;
        requestPayload = clientContent;
    }
    
    // Resolve Alias (e.g. cancelTicket -> setTicketToCancel)
    const targetEndpoint = ENDPOINT_ALIASES[endpoint] || endpoint;
    const isCasual = CASUAL_ENDPOINTS.includes(endpoint); // Check against original call
    
    console.log(`API Request: /${endpoint} -> Target: /${targetEndpoint} [${isCasual ? 'Casual' : 'Protected'}]`);

    // Authentication Check (for non-casual endpoints)
    let userEmail: string | null = null;
    if (!isCasual) {
        const token = clientContent?.['idToken'] || req.headers?.authorization?.split('Bearer ')[1];
        if (!token) {
            return res.status(401).json({ error: `Missing ID Token for protected endpoint /${endpoint}` });
        }
        userEmail = await verifyToken(token);
        if (!userEmail) {
            return res.status(401).json({ error: 'Invalid ID Token' });
        }
        // Inject verified email into payload for the backend
        if (!requestPayload || typeof requestPayload !== 'object') requestPayload = {};
        requestPayload.email = userEmail; 
    }

    try {
        if (!requestPayload && targetEndpoint !== "generatePINandticket") {
            requestPayload = {};
        }

        // Special legacy handling for generatePINandticket email injection
        if (targetEndpoint === "generatePINandticket" && userEmail) {
            requestPayload = { email: userEmail };
        }

        // Dispatch Logic
        if (OPENAPI_ENDPOINTS.includes(targetEndpoint)) {
            const apiResponse = await makeKnexApiRequest<any, any>(targetEndpoint, 'POST', requestPayload);
            
            // normalize error response code
            let statusCode = 200;
            if (apiResponse && apiResponse.error) statusCode = 400; 
            
            res.status(statusCode).json(apiResponse);
        } else {
            console.warn(`Blocked request to unknown endpoint: ${targetEndpoint}`);
            res.status(404).json({ error: `Unrecognized API endpoint: ${endpoint}` });
        }

    } catch (error: any) {
        console.error("Internal Server Error:", error);
        res.status(500).json({ error: `Internal Server Error: ${error.message}` });
    }
};

export const api = functions.https.onRequest((req, res) => {
    corsHandler(req, res, () => {
        htmlServerImplementation(req, res).catch(e => {
            console.error("Unhandled error in htmlServerImplementation:", e);
            if (!res.headersSent) {
                 res.status(500).send({error: "Internal Server Error"});
            }
        });
    });
});