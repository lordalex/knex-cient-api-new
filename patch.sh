#!/bin/bash

# Update insert.ts to handle auto-fields (created_at, updated_at) and pass detailed errors
cat << 'EOF' > functions/src/insert.ts
import * as functions from "firebase-functions";
import {db, admin} from "./firebaseInit";
import {Bucket, Storage, GetSignedUrlConfig} from "@google-cloud/storage";
import {
  inferredFilters,
  FilterResult,
  generateInferredFilters,
  loadOpenAPISpec,
  getOpenApiSpec
} from "./inferred-filters";
import {v4 as uuidv4} from "uuid";
import {startTrace, log, LogLevel} from "./logging";
import {
    ErrorData, 
    InsertedData, 
    Status, 
    DocumentData, 
    OpenAPISchema,
    isError 
} from "./types";

const storage = new Storage();
const bucketName = "photos-knex-client24";
const parkedStatus = "Parked";
const statusNullUser = ["Parked", "Departure", "Arrival"];

function generateRandomString(length: number): string {
  return Math.random().toString(36).substring(2, 2 + length);
}

export async function uploadBlob(
  base64Data: string
): Promise<string | ErrorData> {
  const trace = startTrace("uploadBlob");
  try {
    const bucket: Bucket = storage.bucket(bucketName);
    const destFileName = generateRandomString(16);
    const file = bucket.file(destFileName);
    const blob = Buffer.from(base64Data, "base64");
    trace.push(`Uploading file ${destFileName} to bucket ${bucketName}`);
    await file.save(blob);
    trace.push("File uploaded successfully");
    const options: GetSignedUrlConfig = {
      action: "read",
      expires: Date.now() + 1000 * 60 * 60, // 1 hour
    };
    await file.getSignedUrl(options);
    return destFileName;
  } catch (error: any) {
    log(LogLevel.ERROR, "Error uploading blob:", error, {trace: trace.getStack()});
    return {error: error.message, trace: trace.getStack()};
  }
}

export async function downloadBlob(
  fileName: string
): Promise<string | ErrorData> {
  const trace = startTrace("downloadBlob");
  try {
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(fileName);
    trace.push(`Downloading file ${fileName} from bucket ${bucketName}`);
    const options: GetSignedUrlConfig = {
      action: "read",
      expires: Date.now() + 1000 * 60 * 60, // 1 hour
    };
    const [signedUrl] = await file.getSignedUrl(options);
    const response = await fetch(signedUrl);
    const blobBuffer = await response.arrayBuffer();
    const base64Data = Buffer.from(blobBuffer).toString("base64");
    trace.push("File downloaded successfully");
    return base64Data;
  } catch (error: any) {
    log(LogLevel.ERROR, "Error downloading blob:", error, {trace: trace.getStack()});
    return {error: error.message, trace: trace.getStack()};
  }
}

function isValidSchemaName(name: string): boolean {
  const spec = getOpenApiSpec();
  return spec !== null && name in spec.components.schemas;
}

function getRequiredFields(schemaName: string): string[] {
  const spec = getOpenApiSpec();
  if (spec && isValidSchemaName(schemaName)) {
    const schema = spec.components.schemas[schemaName];
    return schema.required || [];
  }
  return [];
}

export function selectModel(modelName: string): OpenAPISchema {
  const spec = getOpenApiSpec();
  if (spec && isValidSchemaName(modelName)) {
    return spec.components.schemas[modelName];
  }
  throw new Error(`Invalid model name: ${modelName}`);
}

export function getEnumForProperty(
  modelName: string,
  propertyName: string
): string[] | undefined {
  const trace = startTrace("getEnumForProperty");
  try {
    const schema = selectModel(modelName);

    if (!schema || !schema.properties || !schema.properties[propertyName]) {
        log(LogLevel.ERROR, `Model or property not found: ${modelName}.${propertyName}`, {trace: trace.getStack()});
        return undefined;
    }

    const propertySchema = schema.properties[propertyName];

    if (propertySchema.enum) {
        trace.push("Enum found", {enum: propertySchema.enum});
        return propertySchema.enum;
    } else {
        trace.push("Enum not found");
        return undefined;
    }
  } catch(e:any) {
      log(LogLevel.ERROR, "Error getting enum", e, {trace: trace.getStack()});
      return undefined;
  }
}

export async function checkUserType(userData: any) {
  const trace = startTrace("checkUserType");
  try {
    await loadOpenAPISpec();
    const userAttendantModel = selectModel("UserAttendant");
    const requiredFields = getRequiredFields("UserAttendant");
    trace.push("Checking for missing fields", {requiredFields});
    const missingFields = requiredFields.filter((field) => !(field in userData));
    log(LogLevel.DEBUG, "", {missingFields, traceId: trace.traceId});
    if (missingFields.length > 0) {
      throw new Error(`Missing required fields: ${missingFields.join(", ")}`);
    }
    if (userAttendantModel.properties) {
        for (const field in userData) {
        if (Object.prototype.hasOwnProperty.call(userData, field)) {
            log(LogLevel.DEBUG, "", {field, traceId: trace.traceId});
            if (!(field in userAttendantModel.properties)) {
            throw new Error(`Invalid field: ${field}`);
            }
        }
        }
    }
    trace.push("User data is valid");
    return userData;
  } catch (UserDataError: any) {
    log(LogLevel.ERROR, "Error Checking User Data Structure", UserDataError, {trace: trace.getStack()});
    throw new Error(
      `Error Checking User Data Structure ${JSON.stringify(UserDataError)}`
    );
  }
}

export async function getTickets(
  status: string,
  userAttendant: string | null
) {
  const trace = startTrace("getTickets");
  let ticketData: DocumentData[] = [];
  log(LogLevel.DEBUG, "", {statusNullUser: statusNullUser.includes(status), status, traceId: trace.traceId});
  
  if (statusNullUser.includes(status)) {
    trace.push("Searching for tickets with status", {status});
    const ticketDataResponse = await searchData("Ticket", {status});
    if (isError(ticketDataResponse)) {
      log(LogLevel.ERROR, "Error searching for tickets", ticketDataResponse, {trace: trace.getStack()});
      return {error: ticketDataResponse.error, trace: trace.getStack()};
    } else {
      ticketData = ticketDataResponse as DocumentData[];
    }
  } else {
    trace.push("Searching for tickets with status and user attendant", {status, userAttendant});
    const ticketDataResponse = await searchData("Ticket", {status, "user_attendant.id": userAttendant});
    if (isError(ticketDataResponse)) {
      log(LogLevel.ERROR, "Error searching for tickets", ticketDataResponse, {trace: trace.getStack()});
      return {error: ticketDataResponse.error, trace: trace.getStack()};
    } else {
      ticketData = ticketDataResponse as DocumentData[];
    }
  }

  if (ticketData.length === 0) {
    trace.push("No tickets found");
    return ticketData;
  } else {
    trace.push(`Found ${ticketData.length} tickets, enriching data`);
    const enrichedTickets = await Promise.all(ticketData.map(async (ticketElement)=>{
      const locationResponse = await searchData("Location", {id: ticketElement.location.id});
      if (isError(locationResponse)) {
        log(LogLevel.ERROR, "Error searching for location", locationResponse, {trace: trace.getStack()});
        return ticketElement;
      } 
      const location = locationResponse as DocumentData[];
      if (location.length > 0) {
          ticketElement.location = location;
      } else {
          ticketElement.location = "";
      }

      const userAttendantResponse = await searchData("UserAttendant", {id: ticketElement.user_attendant.id});
      if (isError(userAttendantResponse)) {
          log(LogLevel.ERROR, "Error searching for user attendant", userAttendantResponse, {trace: trace.getStack()});
          return ticketElement;
      }
      
      const userClientResponse = await searchData("UserClient", {id: ticketElement.user_client.id});
      if (isError(userClientResponse)) {
          log(LogLevel.ERROR, "Error searching for user client", userClientResponse, {trace: trace.getStack()});
          return ticketElement;
      }

      const userAttendant = userAttendantResponse as DocumentData[];
      const userClient = userClientResponse as DocumentData[];
      
      if (userAttendant.length > 0) {
          ticketElement.user_attendant = userAttendant;
          ticketElement.user_client = userClient;
          log(LogLevel.DEBUG, "Enriched ticket data", {id: ticketElement.id, traceId: trace.traceId});
      } else {
          ticketElement.location = "";
      }
      return ticketElement;
    }));
    return enrichedTickets;
  }
}

export async function getLatestTicket(userClientEmail: string) {
  const trace = startTrace("getLatestTicket");
  trace.push(`Searching for user client with email: ${userClientEmail}`);
  const userClientResponse = await searchData("UserClient", {email: userClientEmail});
  if (isError(userClientResponse)) {
    log(LogLevel.ERROR, "Error searching for user client", userClientResponse, {trace: trace.getStack()});
    return {error: userClientResponse.error, trace: trace.getStack()};
  } else {
    const userClientData = userClientResponse as DocumentData[];
    if (userClientData.length === 0) {
      trace.push("User client not found");
      return {error: "Client not Found", trace: trace.getStack()};
    }
    const userClient = userClientData[0];
    trace.push("User client found, searching for latest ticket", {userClient});
    const ticketDataResponse = await searchData(
        "Ticket",
        {"status": "Arrival", "user_client.id": userClient.id}
    );
    if (isError(ticketDataResponse)) {
        log(LogLevel.ERROR, "Error searching for ticket", ticketDataResponse, {trace: trace.getStack()});
        return {error: ticketDataResponse.error, trace: trace.getStack()};
    }
    const ticketData = ticketDataResponse as DocumentData[];
    if (ticketData.length === 0) {
        trace.push("No ticket found");
        return ticketData;
    }
    trace.push(`Found ${ticketData.length} tickets, enriching data`);
    const enrichedTickets = await Promise.all(ticketData.map(async (ticketElement)=>{
        const locationResponse = await searchData("Location", {id: ticketElement.location.id});
        if (isError(locationResponse)) return ticketElement;
        
        const location = locationResponse as DocumentData[];
        if (location.length > 0) {
            ticketElement.location = location;
        } else {
            ticketElement.location = "";
        }
        
        const userAttendantResponse = await searchData("UserAttendant", {id: ticketElement.user_attendant.id});
        if (isError(userAttendantResponse)) return ticketElement;
        
        const userAttendant = userAttendantResponse as DocumentData[];
        if (userAttendant.length > 0) {
            ticketElement.user_attendant = userAttendant;
        } else {
            ticketElement.location = "";
        }
        return ticketElement;
    }));
    return enrichedTickets;
  }
}

interface SearchCriteria {
  id?: string;
  [key: string]: any;
}

export async function searchData(
  modelName: string,
  searchCriteria: SearchCriteria | string
): Promise<DocumentData[] | ErrorData> {
  const trace = startTrace(`searchData: ${modelName}`);
  try {
    if (typeof searchCriteria === "string") {
      try {
        searchCriteria = JSON.parse(searchCriteria) as SearchCriteria;
      } catch (parseError) {
        log(LogLevel.ERROR, "Failed to parse searchCriteria:", parseError, {trace: trace.getStack()});
        return {
          error: "Invalid searchCriteria format. Expected a JSON string or object.",
          trace: trace.getStack()
        };
      }
    }
    log(LogLevel.DEBUG, "Search Criteria:", {searchCriteria, traceId: trace.traceId});
    
    let query: admin.firestore.Query = admin.firestore().collection(modelName);
    let docFetchedById: DocumentData | null = null;
    
    if (searchCriteria.id) {
      trace.push(`Fetching document by ID: ${searchCriteria.id}`);
      const docRef = admin.firestore().collection(modelName).doc(searchCriteria.id);
      const doc = await docRef.get();
      if (doc.exists) {
        docFetchedById = {id: doc.id, ...doc.data()};
        if (Object.keys(searchCriteria).length === 1) {
          trace.push("Document found by ID, returning", {doc: docFetchedById});
          return [docFetchedById];
        }
      } else {
        trace.push("Document with specified ID not found");
        return [];
      }
    }
    
    for (const field of Object.keys(searchCriteria)) {
      if (field !== "id") {
        const value =
          typeof searchCriteria[field] === "string" ?
            searchCriteria[field].toLowerCase().trim() :
            searchCriteria[field];
        query = query.where(field, "==", value);
      }
    }
    
    if (docFetchedById && Object.keys(searchCriteria).length > 1) {
      trace.push("Validating additional criteria for document fetched by ID");
      for (const field of Object.keys(searchCriteria)) {
        if (field !== "id") {
          const docValue =
            typeof docFetchedById[field] === "string" ?
              docFetchedById[field].toLowerCase().trim() :
              docFetchedById[field];
          const searchValue =
            typeof searchCriteria[field] === "string" ?
              searchCriteria[field].toLowerCase().trim() :
              searchCriteria[field];
          if (docValue !== searchValue) {
            trace.push("Document does not match additional criteria", {field, docValue, searchValue});
            return [];
          }
        }
      }
      trace.push("Document matches all criteria", {doc: docFetchedById});
      return [docFetchedById];
    }
    
    const snapshot = await query.get();
    const results = snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}));
    log(LogLevel.DEBUG, "Query Results:", {count: results.length, traceId: trace.traceId});
    return results;
  } catch (error: any) {
    log(LogLevel.ERROR, "Error searching data:", error, {trace: trace.getStack()});
    if (error.message && error.message.includes("index")) {
      return {
        error: "The query requires a Firestore index. Please create the required index in the Firebase console.",
        trace: trace.getStack()
      };
    }
    return {error: error.message, trace: trace.getStack()};
  }
}

export async function insertData(
  modelName: string,
  data: any
): Promise<InsertedData | ErrorData> {
  const trace = startTrace(`insertData: ${modelName}`);
  try {
    await loadOpenAPISpec();
    const model = selectModel(modelName);
    
    trace.push("Generating validation filters");
    const schemaFilter = generateInferredFilters(model);
    
    const status: Status = {status: "VALID", result: "", message: ""};
    const docRefs: { [key: string]: admin.firestore.DocumentReference } = {};
    
    // Generate ID
    const docRef = db.collection(modelName).doc();
    
    // Auto-populate required system fields
    const now = new Date().toISOString();
    const dataWithSystemFields = {
        created_at: now,
        updated_at: now,
        ...data,
        id: docRef.id // Ensure ID is present in the object for validation
    };
    
    if (schemaFilter) {
      trace.push("Applying schema filter to data with ID and system fields");
      const result = schemaFilter(dataWithSystemFields) as FilterResult;
      if (result.error) {
        status.status = "Invalid Data";
        status.message = result.error;
        log(LogLevel.WARN, `Invalid data for insertion: ${result.error}`, {dataKeys: Object.keys(dataWithSystemFields), traceId: trace.traceId});
        return {error: result.error, trace: trace.getStack()};
      }
    } else {
        trace.push("No specific filter generated, proceeding");
    }

    trace.push("Inserting data into Firestore", {id: docRef.id});
    await docRef.set(dataWithSystemFields);
    docRefs[modelName] = docRef;
    trace.push(`Document written with ID: ${docRef.id}`);
    
    return {data: dataWithSystemFields, status, docRefs};
  } catch (e: any) {
    log(LogLevel.ERROR, "Error adding document: ", e, {trace: trace.getStack()});
    return {error: `Error adding document to ${modelName}: ${e}`, trace: trace.getStack()};
  }
}

export async function updateData(
  modelName: string,
  data: any
): Promise<InsertedData | ErrorData> {
  const trace = startTrace(`updateData: ${modelName}`);
  try {
    await loadOpenAPISpec();
    
    const status: Status = {status: "VALID", result: "", message: ""};
    if (!data.id) {
        log(LogLevel.ERROR, "Missing 'id' field for the update operation", {trace: trace.getStack()});
        return {error: "Missing 'id' field for the update operation", trace: trace.getStack()};
    }
    
    // Auto-populate updated_at
    const dataWithTimestamp = {
        updated_at: new Date().toISOString(),
        ...data
    };
    
    const docRef = db.collection(modelName).doc(data.id);
    trace.push(`Updating document with ID: ${data.id}`, {dataWithTimestamp});
    await docRef.set(dataWithTimestamp, {merge: true});
    status.result = "Document updated successfully";
    status.message = `Document with ID ${data.id} was updated.`;
    trace.push("Document updated successfully");
    
    return {
      data: dataWithTimestamp,
      status,
      docRefs: {[data.id]: docRef},
    };
  } catch (errorUpdating: any) {
    log(LogLevel.ERROR, "Error updating document:", errorUpdating, {trace: trace.getStack()});
    return {
        error: "Failed to update the document " + errorUpdating.toString(), 
        trace: trace.getStack()
    };
  }
}

export const insertDataFunction = functions.https.onRequest(async (req, res) => {
  const trace = startTrace("insertDataFunction");
  try {
    await loadOpenAPISpec();
    const {modelName, data} = req.body;
    trace.push("Request received", {modelName, data});
    
    if (!modelName || !data) {
      log(LogLevel.WARN, "Missing modelName or data in request body", {traceId: trace.traceId});
      res.status(400).json(
        {error: "modelName and data are required in the request body", trace: trace.getStack()}
      );
      return;
    }

    const result = await insertData(modelName, data);
    if (isError(result)) {
      log(LogLevel.ERROR, `Error inserting data: ${result.error}`, result, {trace: trace.getStack()});
      res.status(400).json(result);
    } else {
      trace.push("Data inserted successfully");
      res.status(200).json({
        message: "Data inserted successfully",
        result: result,
      });
    }
  } catch (error: any) {
    log(LogLevel.ERROR, "Error in insertDataFunction: ", error, {trace: trace.getStack()});
    res.status(500).json({error: "Internal server error", trace: trace.getStack()});
  }
});

export const searchDataFunction = functions.https.onRequest(async (req, res) => {
  const trace = startTrace("searchDataFunction");
  try {
    await loadOpenAPISpec();
    const {modelName, searchCriteria} = req.body;
    trace.push("Request received", {modelName, searchCriteria});
    
    if (!modelName || !searchCriteria) {
      log(LogLevel.WARN, "Missing modelName or searchCriteria in request body", {traceId: trace.traceId});
      res.status(400).json(
        {error: "modelName and searchCriteria are required in the request body", trace: trace.getStack()}
      );
      return;
    }
    const result = await searchData(modelName, searchCriteria);
    if (!Array.isArray(result) && isError(result)) {
        res.status(400).json(result);
        return;
    }

    trace.push("Search completed successfully");
    res.status(200).json({
      message: "Search completed successfully",
      result: result,
    });
  } catch (error: any) {
    log(LogLevel.ERROR, "Error in searchDataFunction: ", error, {trace: trace.getStack()});
    res.status(500).json({error: "Internal server error", trace: trace.getStack()});
  }
});

export async function setParked(
  id: string,
  image: string,
  parkingSpace: string,
  lockerSpace: string
) {
  const trace = startTrace("setParked");
  const errors = "";
  try {
    let uploadImage = {};
    try {
      trace.push("Uploading image");
      uploadImage = image; 
      log(LogLevel.DEBUG, "Image uploaded", {uploadImage, traceId: trace.traceId});
    } catch (erroruploading: any) {
      log(LogLevel.ERROR, "Error uploading image", erroruploading, {trace: trace.getStack()});
    }

    trace.push(`Searching for ticket with ID: ${id}`);
    const ticketData = await searchData("Ticket", {id: id});
    if (isError(ticketData)) {
      log(LogLevel.ERROR, "Error searching for ticket", ticketData, {trace: trace.getStack()});
      return ticketData;
    } else if (ticketData.length === 0) {
      trace.push("Ticket not found");
      return {error: `Ticket ${id} not found`, trace: trace.getStack()};
    } else {
      trace.push("Ticket found, updating status to Parked");
      const updatedData = {
        ...ticketData[0],
        uploadImage,
        parkingSpace,
        lockerSpace,
        status: parkedStatus,
      };
      return await updateData("Ticket", updatedData);
    }
  } catch (errorsetparked: any) {
    log(LogLevel.ERROR, "Error in setParked", errorsetparked, {trace: trace.getStack()});
    return {error: errors + " " + errorsetparked, trace: trace.getStack()};
  }
}

export async function associatePinToTicket(
  pin: string,
  ticketId: string
): Promise<any> {
  const trace = startTrace("associatePinToTicket");
  try {
    trace.push(`Searching for PIN: ${pin}`);
    const pinDataResponse = await searchData("PIN", {pin: pin});
    if (isError(pinDataResponse)) {
      log(LogLevel.ERROR, "Error searching for PIN", pinDataResponse, {trace: trace.getStack()});
      return pinDataResponse;
    } else {
      const pinRecord = pinDataResponse as DocumentData[];
      if (!pinRecord || pinRecord.length === 0) {
        trace.push("PIN not found");
        return {error: "Pin not found", trace: trace.getStack()};
      }
      if (pinRecord[0].role === "client") {
        trace.push("PIN belongs to a client, associating with ticket");
        try {
          const ticketDataResponse = await searchData("Ticket", {id: ticketId});
          if (isError(ticketDataResponse)) {
            log(LogLevel.ERROR, "Error searching for ticket", ticketDataResponse, {trace: trace.getStack()});
            return ticketDataResponse;
          } else {
            const ticketData = ticketDataResponse as DocumentData[];
            if (!ticketData || ticketData.length === 0) {
              trace.push("Ticket not found");
              return {error: `Ticket with id ${ticketId} not found`, trace: trace.getStack()};
            }
            
            const userDataResponse = await searchData("UserClient", {id: pinRecord[0].id});
            if (isError(userDataResponse)) return userDataResponse;
            const userData = userDataResponse as DocumentData[];

            const updatedData = {
              ...ticketData[0],
              user_client: userData,
            };
            trace.push("Updating ticket with user client data");
            return await updateData("Ticket", updatedData);
          }
        } catch (error:any) {
          log(LogLevel.ERROR, "Failed to update the ticket", error, {trace: trace.getStack()});
          return {error: `Failed to update the ticket : ${error.toString()}`, trace: trace.getStack()};
        }
      }
    }
    trace.push("PIN is not from a client role");
    return {message: "Pin is not from a client role.", trace: trace.getStack()};
  } catch (error:any) {
    log(LogLevel.ERROR, "Failed to update the ticket", error, {trace: trace.getStack()});
    return {error: `Failed to update the ticket : ${error.toString()}`, trace: trace.getStack()};
  }
}

function generateTicketNumber(): string {
  return uuidv4();
}

export async function generateTicketData(
  userEmail: string,
  site: string
): Promise<any> {
  const trace = startTrace("generateTicketData");
  await loadOpenAPISpec();
  const now = new Date();
  
  trace.push(`Searching for user client with email: ${userEmail}`);
  const userClientResponse = await searchData("UserClient", {email: userEmail});
  let userClientId = null;

  if (isError(userClientResponse)) {
    log(LogLevel.ERROR, "Error searching for user client", userClientResponse, {trace: trace.getStack()});
    return userClientResponse;
  } else if (userClientResponse.length > 0) {
    userClientId = {id: userClientResponse[0].id};
    trace.push("User client found", {userClientId});
  }

  trace.push(`Searching for site with ID: ${site}`);
  const siteDataResponse = await searchData("Site", {id: site});
  if (isError(siteDataResponse)) {
    log(LogLevel.ERROR, "Error searching for site", siteDataResponse, {trace: trace.getStack()});
    return siteDataResponse;
  }
  trace.push("Site found", {siteDataResponse});

  const ticketData = {
    id: uuidv4(),
    ticket_number: generateTicketNumber(),
    user_client: userClientId,
    status: "Arrival",
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    arrivalPhoto: "",
    site: siteDataResponse[0],
    parkingSpace: {
      spaceId: 1,
      isOccupied: false,
    },
    lockerSpace: {
      lockerId: 1,
      contentsDescription: "",
    },
  };
  trace.push("Generated ticket data", {ticketData});
  return ticketData;
}
EOF

