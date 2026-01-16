import { parse } from "url";
import * as functions from "firebase-functions";
import { Storage } from "@google-cloud/storage";
import cors from "cors";
import * as dotenv from "dotenv";
import axios from "axios";
import { verifyToken, createUser } from "./userAuth";
import { startTrace, log, LogLevel } from "./logging";
import { InsertedData, isError, ErrorData } from "./types";

dotenv.config();

const knexApiUrl = process.env.KNEX_API_URL || "https://api.knex-app.xyz/api";
const gcsBucketName = process.env.GCS_BUCKET_NAME || "knex-client24.appspot.com";
const knexBackendToken = process.env.KNEX_BACKEND_TOKEN;

const corsHandler = cors({ origin: true });

interface FileContent {
  file_content: string;
}
interface ErrorResponse {
  error: string;
  trace?: string[];
}
interface KnexApiResponse<T> {
  status?: string | number;
  data?: T;
  result?: T;
  tickets?: T;
  message?: string;
  pin?: string;
  error?: string;
  trace?: string[];
}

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
  "deleteUserClient",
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
  "getUserClient",
  "getUserProfileByEmail",
  "getUsersForCompany",
  "insert",
  "linkUserClientToTicketByProvisionalPIN",
  "listUserClients",
  "migrateData",
  "registerAttendant",
  "search",
  "searchUser",
  "searchUserClient",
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
  "updateUser",
  "updateUserClient",
];

const ENDPOINT_ALIASES: Record<string, string> = {
  cancelTicket: "setTicketToCancel",
  setTip: "setTicketTip",
  ticketToDeparture: "setToDeparture",
  ticketToDepartureCasual: "setToDepartureCasual",
  createCasualUser: "createUserClient",
  linkUserClientToProvisionalTicket: "linkUserClientToTicketByProvisionalPIN",
  linkUserClientToTicketByProvisionalPIN:
    "linkUserClientToTicketByProvisionalPIN",
  clients: "listUserClients",
  client: "getUserClient",
  createClient: "createUserClient",
  updateClient: "updateUserClient",
  deleteClient: "deleteUserClient",
  searchClients: "searchUserClient",
};

const CASUAL_ENDPOINTS = [
  "createCasualUser",
  "linkUserClientToTicketByProvisionalPIN",
  "linkUserClientToProvisionalTicket",
  "ticketToDepartureCasual",
  "setToDepartureCasual",
  "getTicketByPIN",
  "createProvisionalTicket",
];

/**
 * @param {string} fileName
 * @return {Promise<FileContent | ErrorResponse>}
 */
async function readFileContent(
  fileName: string,
): Promise<FileContent | ErrorResponse> {
  const trace = startTrace("readFileContent");
  const storage = new Storage();
  const file = storage.bucket(gcsBucketName).file(fileName);
  try {
    trace.push("Checking file existence");
    const [exists] = await file.exists();
    if (!exists) {
      trace.push("File does not exist");
      return { error: `File ${fileName} not found in bucket ${gcsBucketName}`, trace: trace.getStack() };
    }
    trace.push("Downloading file content");
    const [content] = await file.download();
    trace.push("File downloaded successfully");
    return { file_content: content.toString("utf-8") };
  } catch (error: any) {
    log(LogLevel.ERROR, `Error reading file content: ${error}`, error, {
      trace: trace.getStack(),
    });
    return { error: `Error reading file content: ${error}`, trace: trace.getStack() };
  }
}

/**
 * @param {string} endpoint
 * @param {"GET" | "POST" | "PUT" | "DELETE"} method
 * @param {T | null} requestData
 * @return {Promise<KnexApiResponse<R>>}
 * @template T, R
 */
async function makeKnexApiRequest<T, R>(
  endpoint: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  requestData: T | null = null,
): Promise<KnexApiResponse<R>> {
  const trace = startTrace(`makeKnexApiRequest: ${endpoint}`);
  try {
    if (!process.env.KNEX_API_KEY) {
      log(LogLevel.ERROR, "KNEX_API_KEY environment variable not set.", undefined, { trace: trace.getStack() });
      return { error: "Server configuration error: Missing API Key.", trace: trace.getStack() };
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-API-Key": process.env.KNEX_API_KEY,
      "X-User-Client": "knex-api-client/1.0.0",
    };
    let response: { data: KnexApiResponse<R>; status: number };
    const fullUrl = `${knexApiUrl}/${endpoint}`;
    trace.push(`Making ${method} request to ${fullUrl}`, { requestData });

    if (method === "GET") {
      response = await axios.get<KnexApiResponse<R>>(fullUrl, {
        headers,
        params: requestData ?? undefined,
      });
    } else {
      response = await axios.post<KnexApiResponse<R>>(
        fullUrl,
        { data: requestData },
        { headers },
      );
    }
    trace.push(`Received response with status ${response.status}`, { data: response.data });

    if (response.status >= 300) {
      const errorMessage =
        response.data?.error ||
        response.data?.message ||
        JSON.stringify(response.data);
      log(
        LogLevel.ERROR,
        `KNEX API Error [${endpoint}]: ${response.status} - ${errorMessage}`,
        { trace: trace.getStack(), responseData: response.data },
      );
      return {
        error: `KNEX API Error: ${response.status} - ${errorMessage}`,
        trace: trace.getStack()
      };
    }
    return response.data;
  } catch (error: any) {
    const errorMessage = error.isAxiosError ? error.message : error.toString();
    log(
      LogLevel.ERROR,
      `Error calling KNEX API [${endpoint}]: ${errorMessage}`,
      error,
      { trace: trace.getStack() },
    );
    if (error.isAxiosError && error.response) {
      return {
        status: error.response.status,
        error: error.response.data?.error || error.message,
        trace: trace.getStack()
      };
    }
    return { status: 500, error: errorMessage, trace: trace.getStack() };
  }
}

const htmlServerImplementation = async (
  req: functions.https.Request,
  res: functions.Response<any>,
) => {
  const trace = startTrace("htmlServerImplementation");
  try {
    const method = req.method || "";
    const parsedUrl = parse(req.url || "", true);
    const segments = parsedUrl.pathname?.split("/").filter(Boolean) || [];
    const endpoint = segments[1] || "";
    trace.push(`Request received: ${method} ${req.url}`, {
      headers: req.headers,
      query: req.query,
      body: req.body
    });

    if (segments[0] !== "api") {
      const name = segments.join("/") || "index.html";
      let contentType = "text/html";
      if (name.endsWith(".png")) contentType = "image/png";
      else if (name.endsWith(".jpg")) contentType = "image/jpeg";
      else if (name.endsWith(".css")) contentType = "text/css";
      else if (name.endsWith(".js")) contentType = "application/javascript";
      trace.push(`Serving static file: ${name}`);

      try {
        const fileResponse = await readFileContent(name);
        if ("file_content" in fileResponse) {
          trace.push("Static file served successfully");
          return res
            .status(200)
            .contentType(contentType)
            .send(fileResponse.file_content);
        } else {
          trace.push("Static file not found");
          return res.status(404).json(fileResponse);
        }
      } catch (err: any) {
        log(
          LogLevel.ERROR,
          `Error serving static file: ${err}`,
          err,
          { trace: trace.getStack() },
        );
        return res
          .status(500)
          .json({ error: `Error serving static file: ${err}`, trace: trace.getStack() });
      }
    }

    let clientContent: Record<string, unknown> | undefined;
    let requestPayload: Record<string, unknown> | null = null;

    if (["POST", "PUT", "DELETE"].includes(method)) {
      clientContent = req.body as Record<string, unknown>;
      requestPayload =
        clientContent && clientContent.data != undefined
          ? (clientContent.data as Record<string, unknown>)
          : clientContent;
    } else if (method === "GET") {
      clientContent = req.query as Record<string, unknown>;
      requestPayload = clientContent;
    }

    // Safety check for null payload
    if (!requestPayload) {
      requestPayload = {};
    }

    trace.push("Parsed request payload", { payload: requestPayload });

    const targetEndpoint = ENDPOINT_ALIASES[endpoint] || endpoint;
    const isCasual = CASUAL_ENDPOINTS.includes(endpoint);
    log(
      LogLevel.INFO,
      `API Request: /${endpoint} -> Target: /${targetEndpoint} ` +
      `[${isCasual ? "Casual" : "Protected"}]`,
      { traceId: trace.traceId },
    );

    let userEmail: string | null = null;
    if (!isCasual) {
      trace.push("Protected endpoint, verifying token");
      const token =
        (clientContent?.["idToken"] as string) ||
        req.headers?.authorization?.split("Bearer ")[1];
      if (!token) {
        trace.push("Missing ID token");
        return res
          .status(401)
          .json({ error: `Missing ID Token for protected endpoint /${endpoint}`, trace: trace.getStack() });
      }
      userEmail = await verifyToken(token);
      if (!userEmail) {
        trace.push("Invalid ID token");
        return res.status(401).json({ error: "Invalid ID Token", trace: trace.getStack() });
      }
      // Ensure requestPayload is ready to receive email
      if (typeof requestPayload !== "object") {
        requestPayload = {};
      }
      requestPayload.email = userEmail;
      trace.push(`Token verified for user: ${userEmail}`);
    }

    let apiResponse: KnexApiResponse<unknown> | null = null;

    if (targetEndpoint === "generatePINandticket" && userEmail) {
      requestPayload.email = userEmail;
    }

    // --- Dispatch Logic ---
    trace.push(`Dispatching to target endpoint: ${targetEndpoint}`);
    if (targetEndpoint === "createUser") {
      log(LogLevel.DEBUG, "Handling createUser locally.", {
        traceId: trace.traceId,
      });
      const insData = requestPayload.insData || requestPayload;
      const result = await createUser(insData, userEmail || "");

      // Map InsertedData/ErrorData to KnexApiResponse
      if (isError(result)) {
        apiResponse = {
          status: 400,
          error: result.error,
          trace: result.trace
        };
      } else {
        apiResponse = {
          status: 200,
          data: result.data,
          result: result.status as any // Mapping Status object to result field
        };
      }

    } else if (targetEndpoint === "searchUser" || targetEndpoint === "searchUserClient") {
      const criteria = { ...requestPayload };
      delete criteria.idToken;
      apiResponse = await makeKnexApiRequest(
        "searchUserClient", // Correct endpoint
        "POST",
        { searchCriteria: criteria },
      );
    } else if (OPENAPI_ENDPOINTS.includes(targetEndpoint)) {
      const payloadToSend = { ...requestPayload };
      delete payloadToSend.idToken; // Redundant for searchUser but safe for others
      if (payloadToSend.data && typeof payloadToSend.data === 'object') {
        delete (payloadToSend.data as any).idToken;
      }

      apiResponse = await makeKnexApiRequest(
        targetEndpoint,
        "POST",
        payloadToSend,
      );
    } else {
      log(
        LogLevel.WARN,
        `Blocked request to unknown endpoint: ${targetEndpoint}`,
        { traceId: trace.traceId },
      );
      res.status(404).json({ error: `Unrecognized API endpoint: ${endpoint}`, trace: trace.getStack() });
      return;
    }
    trace.push("Dispatch complete", { apiResponse });

    let statusCode = 200;
    if (apiResponse && apiResponse.error) statusCode = 400;
    if (apiResponse && typeof apiResponse.status === 'number' && apiResponse.status >= 300) {
      statusCode = apiResponse.status;
    }

    res.status(statusCode).json(apiResponse);
  } catch (error: any) {
    log(LogLevel.ERROR, "Internal Server Error:", error, { trace: trace.getStack() });
    res.status(500).json({
      error: `Internal Server Error: ${error.message}`,
      trace: trace.getStack(),
    });
  }
};

export const api = functions.https.onRequest((req, res) => {
  corsHandler(req, res, () => {
    htmlServerImplementation(req, res).catch((e) => {
      log(LogLevel.ERROR, "Unhandled error in htmlServerImplementation:", e);
      if (!res.headersSent) {
        res.status(500).send({ error: "Internal Server Error", details: e.toString() });
      }
    });
  });
});
