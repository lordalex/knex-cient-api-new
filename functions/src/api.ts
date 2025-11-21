// functions/src/api.ts (API Gateway - from first prompt)
import { IncomingMessage, ServerResponse } from 'http';
import * as functions from 'firebase-functions';
import { Storage } from '@google-cloud/storage';
import { parse } from 'url';
import cors from 'cors';
import * as dotenv from 'dotenv';
import axios, { AxiosResponse } from 'axios';
import { configuredCors } from './corsConfig';
import { verifyToken } from './userAuth';

dotenv.config();

const knexApiUrl = process.env.KNEX_API_URL || 'https://api.knex-app.xyz/api';
const gcsBucketName = process.env.GCS_BUCKET_NAME || 'knex-client24.appspot.com';
const knexBackendToken = process.env.KNEX_BACKEND_TOKEN;

console.log({knexApiUrl,  gcsBucketName,  knexBackendToken});
console.log(process.env.KNEX_API_URL, process.env.GCS_BUCKET_NAME, process.env.KNEX_BACKEND_TOKEN);
const corsHandler = cors({ origin: true });

if (knexApiUrl === 'https://api.knex-app.xyz/api' && process.env.NODE_ENV === 'production') {
    console.error("FATAL ERROR: KNEX_API_URL is not configured for production!");
}
if (!knexBackendToken && process.env.NODE_ENV === 'production') {
    console.error("FATAL ERROR: KNEX_BACKEND_TOKEN is not configured for production!");
}


interface FileContent { file_content: string; }
interface ErrorResponse { error: string; }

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

interface KnexApiResponse<T> {
    status?: string | number; data?: T; result?: T; tickets?: T; message?: string; pin?: string; error?: string;
}

interface SearchDataRequest { modelName: string; searchCriteria: any; email?: string; }
interface UpdateDataRequest { modelName: string; data: any; email?: string; }
interface InsertDataRequest { modelName: string; insData: any; email?: string; }
interface vehicleInfoRequest { model?: string, color?: string, plate: string }
interface CreateTicketDataRequest { site: string, vehicleInfo: vehicleInfoRequest, email: string }
interface CreateUserDataRequest { firstName: string, lastName: string, address: string, phoneNumber?: string, photoURL?: string, email?: string }
interface CreateCasualUserDataRequest { phoneNumber: string, email?: string }
interface GetTicketListRequest { status: string; email?: string; }
interface SetTicketStatusRequest { id: string; status: string; email?: string; }
interface SetCarLocationRequest { id: string, location: string; email?: string; }
interface SetKeysLocationRequest { id: string, location: string; email?: string; }
interface GetEnumRequest { modelName: string, propertyName: string; email?: string; }
interface GenerateCarDetailsRequest { imageData: string, mimeType: string; email?: string; }
interface GeneratePinAndTicketRequest { email: string }
interface GetLatestTicketRequest { userclient: string; email?: string; }

interface LinkUserClientByPinRequest {
    clientPhone: string;
    provisionalPIN: string;
}

const CASUAL_ENDPOINTS = [
    'createCasualUser',
    '/createCasualUser',
    'linkUserClientToTicketByProvisionalPIN',
    '/linkUserClientToTicketByProvisionalPIN',
    'ticketToDepartureCasual',
    '/ticketToDepartureCasual',
    'getTicketByPIN',
    '/getTicketByPIN'
];

async function makeKnexApiRequest<T, R>(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    requestData: T | null = null
): Promise<KnexApiResponse<R>> {
    try {
        if (!knexBackendToken) {
            console.error("FATAL: KNEX Backend Token is not configured!");
            //return { error: "Internal server configuration error: Missing backend token." };
        }
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        let response: AxiosResponse<KnexApiResponse<R>>;
        const fullUrl = `${knexApiUrl}/${endpoint}`;

        if (method === 'GET') {
            const params = requestData ? { ...requestData, idToken: knexBackendToken } : { idToken: knexBackendToken };
            console.log("Making KNEX API GET request:", { fullUrl, headers, params });
            response = await axios.get<KnexApiResponse<R>>(fullUrl, { headers, params });
        } else {
            const payloadForKnex = { "idToken": knexBackendToken, data: requestData };
            console.log("Making KNEX API Non-GET request:", { fullUrl, headers, payloadForKnex });
            response = await axios.post<KnexApiResponse<R>>(fullUrl, payloadForKnex, { headers });
            console.log({response});
        }
        if (response.status >= 300) {
            console.error('KNEX API HTTP Error:', response.status, response.data);
            const errorMessage = response.data?.error || response.data?.message || JSON.stringify(response.data);
            return { error: `KNEX API Error: ${response.status} - ${errorMessage}` };
        }
        return response.data;
    } catch (error: any) {
        console.error('Error calling KNEX API:', error.isAxiosError ? error.toJSON() : error);
        if(error.isAxiosError) return { status: 400, error: JSON.stringify(error) };
        return { status: 500, error: JSON.stringify(error) };
    }
}

function emptystring(value: unknown): boolean {
  return value === "" || value === undefined || value === null || value === false;
}

const htmlServerImplementation = async (req: functions.https.Request, res: functions.Response<any>) => {
    const method = req.method || '';
    let contentType = 'text/html';
    const query = req.query;
    const parsedUrl = parse(req.url || '', true);
    const segments = parsedUrl.pathname?.split('/').filter(Boolean) || []; // Robustly get segments
    let endpoint = segments[1] || ''; // Assumes path is /api/endpoint

    // Static file serving logic
    if (segments[0] !== 'api') {
        let name = segments.join('/') || "index.html"; // Default to index.html for root
        contentType = "text/html";
        if (name.endsWith(".png")) contentType = "image/png";
        else if (name.endsWith(".jpg")) contentType = "image/jpeg";
        else if (name.endsWith(".gif")) contentType = "image/gif";
        else if (name.endsWith(".css")) contentType = "text/css";
        else if (name.endsWith(".js")) contentType = "application/javascript";
        else if (name.endsWith(".ico")) contentType = "image/x-icon";

        try {
            const fileResponse = await readFileContent(name);
            if ('file_content' in fileResponse) {
                return res.status(200).contentType(contentType).send(fileResponse.file_content);
            } else {
                return res.status(404).json(fileResponse);
            }
        } catch (err: any) {
            return res.status(500).json({ error: `Error serving static file ${name}: ${err.toString()}` });
        }
    }

    // API Logic
    let clientContent: any | undefined;
    let requestPayload: any = null;

    if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
        clientContent = req.body as any;
        requestPayload = (clientContent.data != undefined) ? clientContent.data : clientContent;
    } else if (method === 'GET') {
        clientContent = query as any;
        requestPayload = clientContent;
    }
	
    console.log("API Request received:", { requestPayload, endpoint, method, query: req.query, bodyKeys: req.body ? Object.keys(req.body) : 'No body'} );
    let statusCode = 200;
    let userEmail: string | null = null;
    const isProtectedEndpoint = !CASUAL_ENDPOINTS.includes(endpoint);

    if (isProtectedEndpoint) {
        console.log(`Endpoint /${endpoint} is PROTECTED. Verifying user token...`);
        const token = clientContent?.['idToken'];
        if (!token) {
            return res.status(401).json({ error: `Missing Firebase ID Token for protected endpoint /${endpoint}` });
        }
        userEmail = await verifyToken(token);
        if (!userEmail) {
            return res.status(401).json({ error: 'Invalid Firebase ID Token or Missing Email in Token' });
        }
        if (requestPayload && typeof requestPayload === 'object') {
            requestPayload.email = userEmail; // Inject user context
        }
    } else {
        console.log(`Casual endpoint (${endpoint}) called, skipping token verification.`);
    }

    try {
        let apiResponse: KnexApiResponse<any>;
        if (requestPayload === null && (endpoint !== "generatePINandticket")) {
            requestPayload = {};
        }

        if (endpoint == "insert") {
            apiResponse = await makeKnexApiRequest<InsertDataRequest, any>('insert', 'POST', requestPayload);
        } else if (endpoint == "search") {
            apiResponse = await makeKnexApiRequest<SearchDataRequest, any>('search', 'POST', requestPayload);
        } else if (endpoint == "update") {
            apiResponse = await makeKnexApiRequest<UpdateDataRequest, any>('update', 'POST', requestPayload);
        } else if (endpoint == "createTicket") {
            apiResponse = await makeKnexApiRequest<CreateTicketDataRequest, any>('createTicket', 'POST', requestPayload);
        } else if (endpoint == "searchUser") {
            apiResponse = await makeKnexApiRequest<SearchDataRequest, any>('searchUser', 'POST', requestPayload);
        } else if (endpoint == "createUser") {
            apiResponse = await makeKnexApiRequest<CreateUserDataRequest, any>('createUserClient', 'POST', requestPayload);
        } else if (endpoint == "cancelTicket") {
            apiResponse = await makeKnexApiRequest<any, any>('setTicketToCancel', 'POST', requestPayload);
        } else if (endpoint == "setTip") {
            apiResponse = await makeKnexApiRequest<any, any>('setTicketTip', 'POST', requestPayload);
        } else if (endpoint == "ticketToDeparture") {
            apiResponse = await makeKnexApiRequest<any, any>('ticketToDeparture', 'POST', requestPayload);
        } else if (endpoint == "ticketToDepartureCasual") {
            apiResponse = await makeKnexApiRequest<any, any>('setToDepartureCasual', 'POST', requestPayload);
        } else if (endpoint == "createCasualUser") {
            apiResponse = await makeKnexApiRequest<CreateCasualUserDataRequest, any>('createUserClient', 'POST', requestPayload);
        } else if (endpoint == "linkUserClientToTicketByProvisionalPIN") {
            apiResponse = await makeKnexApiRequest<LinkUserClientByPinRequest, any>('linkUserClientToProvisionalTicket', 'POST', requestPayload);
        } else if (endpoint == "getTicketList") {
            apiResponse = await makeKnexApiRequest<GetTicketListRequest, any>('getTicketList', 'POST', requestPayload);
        } else if (endpoint == "setTicketStatus") {
            apiResponse = await makeKnexApiRequest<SetTicketStatusRequest, any>('setTicketStatus', 'POST', requestPayload);
        } else if (endpoint == "setCarLocation") {
            apiResponse = await makeKnexApiRequest<SetCarLocationRequest, any>('setCarLocation', 'POST', requestPayload);
        } else if (endpoint == "setKeysLocation") {
            apiResponse = await makeKnexApiRequest<SetKeysLocationRequest, any>('setKeysLocation', 'POST', requestPayload);
        // ✅ ADDED: Handler for the getTicketByPIN endpoint
        } else if (endpoint == "getTicketByPIN") {
            apiResponse = await makeKnexApiRequest<any, any>('getTicketByPIN', 'POST', requestPayload);
        } else if (endpoint == "get-enum") {
            apiResponse = await makeKnexApiRequest<GetEnumRequest, any>('get-enum', 'POST', requestPayload);
        } else if (endpoint == "generate-car-details") {
            apiResponse = await makeKnexApiRequest<GenerateCarDetailsRequest, any>('generate-car-details', 'POST', requestPayload);
        } else if (endpoint == "generatePINandticket") {
            if (!isProtectedEndpoint || !userEmail) {
                 res.status(401).json({ error: 'User email not available for generatePINandticket' });
                 return;
            }
            const pinRequestPayload = { email: userEmail };
            apiResponse = await makeKnexApiRequest<GeneratePinAndTicketRequest, any>('generatePINandticket', 'POST', pinRequestPayload);
        } else if (endpoint == "confirmPayment") {
            apiResponse = await makeKnexApiRequest<any, any>('confirmPayment', 'POST', requestPayload);
        } else if (endpoint == "getLatestTicket") {
            if (!isProtectedEndpoint || !userEmail) {
                return res.status(401).json({ error: 'Authentication required to get latest ticket.' });
            }
            apiResponse = await makeKnexApiRequest<GetLatestTicketRequest, any>('getLatestTicket', 'POST', requestPayload);
            console.log({apiResponse});
        }
        else {
            apiResponse = { error: `Unrecognized API endpoint: ${endpoint}` };
            statusCode = 404;
        }

        if (apiResponse.error && statusCode === 200) {
            statusCode = 400; // Default error code for logical/API errors
        }
        res.status(statusCode).json(apiResponse);
    } catch (error: any) {
        console.error("Error processing API request:", { endpoint, error: error.message, stack: error.stack });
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
