import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { Bucket, Storage, GetSignedUrlConfig } from '@google-cloud/storage'; 
import { inferredFilters, FilterResult, generateInferredFilters } from './inferred-filters';
import { v4 as uuidv4 } from 'uuid';

admin.initializeApp();
const db = admin.firestore();
const storage = new Storage();
const parkedStatus = 'Parked';
const statusNullUser = ["Parked","Departure", "Arrival"];

export interface OpenAPISpecification {
    components: {
	schemas: {
	    [key: string]: Schema;
	};
    };
}

let OpenAPISpec: OpenAPISpecification | null = null;

const bucketName = "photos-knex-client24";
function generateRandomString(length: number): string {
  return Math.random().toString(36).substring(2, 2 + length);
}

export async function uploadBlob(base64Data: string): Promise<string | ErrorData> {
  try {
    const storage = new Storage(); 
    const bucket: Bucket = storage.bucket(bucketName);
    const destFileName = generateRandomString(16);
    const file = bucket.file(destFileName);
    const blob = Buffer.from(base64Data, 'base64');
    await file.save(blob);
    // console.log(`${destFileName} uploaded to ${bucketName}`);
    const options: GetSignedUrlConfig = {
      action: 'read',
      expires: Date.now() + 1000 * 60 * 60, // 1 hour
    };
    const [signedUrl] = await file.getSignedUrl(options);
    return destFileName;
  } catch (error) {
    console.error('Error uploading blob:', error);
    throw { error: (error as Error).message };
  }
}

export async function downloadBlob(fileName: string): Promise<string | ErrorData> {
  try {
    const storage = new Storage();
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(fileName);
    const options: GetSignedUrlConfig = {
      action: 'read',
      expires: Date.now() + 1000 * 60 * 60, // 1 hour
    };    
    const [signedUrl] = await file.getSignedUrl(options);
    const response = await fetch(signedUrl);
    const blobBuffer = await response.arrayBuffer();
    const base64Data = Buffer.from(blobBuffer).toString('base64');
    return base64Data;
  } catch (error) {
    console.error('Error downloading blob:', error);
    return { error: (error as Error).message };
  }
}

export async function loadOpenAPISpec(): Promise<void> {
  if (!OpenAPISpec) {
    const bucketName = 'knex-client24.appspot.com';
    const fileName = 'openapi.json';

    try {
      const [fileContents] = await storage.bucket(bucketName).file(fileName).download();
      OpenAPISpec = JSON.parse(fileContents.toString('utf-8')) as OpenAPISpecification;
    } catch (error) {
      console.error('Error loading OpenAPI spec:', error);
      throw new Error('Failed to load OpenAPI specification');
    }
  }
}

interface Status {
  status: string;
  result: string;
  message: string;
}

interface InsertedData {
  data: any;
  status: Status;
  docRefs: { [key: string]: admin.firestore.DocumentReference };
}

export interface ErrorData {
  error: string;
}

export function isError(testObject: any): testObject is ErrorData  {
  return testObject.error !== undefined;
}

type Schema = {
  type: string;
  properties: Record<string, any>;
  required?: string[];
  description: string;
  "x-description-i18n": { en: string; es: string; };
};

function isValidSchemaName(name: string): name is string {
  return OpenAPISpec !== null && name in OpenAPISpec.components.schemas;
}

function getRequiredFields(schemaName: string): string[] {
  if (OpenAPISpec && isValidSchemaName(schemaName)) {
    const schema = OpenAPISpec.components.schemas[schemaName];
    return schema.required || [];
  }
  return [];
}

export function selectModel(modelName: string): Schema {
  if (OpenAPISpec && isValidSchemaName(modelName)) {
    return OpenAPISpec.components.schemas[modelName];
  }
  throw new Error(`Invalid model name: ${modelName}`);
}

/**
 * Returns the enum values for a given property of a model, if the property has an enum.
 * 
 * @param modelName - The name of the model.
 * @param propertyName - The name of the property to fetch the enum for.
 * @returns {string[] | undefined} - The enum values for the property, or undefined if no enum exists.
 */
export function getEnumForProperty(modelName: string, propertyName: string): string[] | undefined {
  // Retrieve the schema for the given model
  const schema = selectModel(modelName);  // selectModel already exists to get model schema

  // Check if the schema and property exist
  if (!schema || !schema.properties || !schema.properties[propertyName]) {
    console.error(`Model or property not found: ${modelName}.${propertyName}`);
    return undefined;
  }

  const propertySchema = schema.properties[propertyName];

  // Check if the property has an enum and return it
  if (propertySchema.enum) {
    return propertySchema.enum;
  } else {
    // console.log(`No enum found for property: ${propertyName}`);
    return undefined;
  }
}

export async function checkUserType(userData: any) {
  try {
    await loadOpenAPISpec();
    const userAttendantModel = selectModel('UserAttendant');
    const requiredFields = userAttendantModel.required || [];
    const missingFields = requiredFields.filter(field => !(field in userData));
    console.log({missingFields});
    if (missingFields.length > 0) {
      throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
    }
    for (const field in userData) {
      console.log({field});
      if (!(field in userAttendantModel.properties)) {
	throw new Error(`Invalid field: ${field}`);
      }
    }
    return userData;
  } catch(UserDataError) {
    throw new Error(`Error Cheking User Data Structure ${JSON.stringify(UserDataError)}`);
  }
}

export interface DocumentData {
  id: string;
  [key: string]: any;
}


export async function  getTickets(status: string, user_attendant: string | null) {
  let ticketData = null;
  console.log(statusNullUser.includes(status), {status});
  if(statusNullUser.includes(status)) {
    const ticketDataResponse: DocumentData[] | ErrorData = await searchData('Ticket', { status });
    if(isError(ticketDataResponse)) {
      return {"error": JSON.stringify(ticketDataResponse)};
    } else {
      ticketData = <DocumentData[]> ticketDataResponse;
    }
  } else {
    const ticketDataResponse: DocumentData[] | ErrorData = await searchData('Ticket', { status, 'user_attendant.id' : user_attendant });
    if(isError(ticketDataResponse)) {
      return {"error": JSON.stringify(ticketDataResponse)};
    } else {
      ticketData = <DocumentData[]> ticketDataResponse;
    }
  }
  if (ticketData.length === 0) {
    return  ticketData;
  } else {
    ticketData.map(async (ticketElement)=>{
      const LocationResponse: DocumentData[] | ErrorData = await searchData('Location', { id: ticketElement.location.id });
      if(isError(LocationResponse)) {
	return {"error": JSON.stringify(LocationResponse)};
      } else {
	const Location = <DocumentData[]> LocationResponse;

	if (Location.length > 0) {
	  ticketElement.location = Location;
	} else {
	  ticketElement.location = "";
	}
	const user_attendantResponse: DocumentData[] | ErrorData  =  await searchData('UserAttendant', { id: ticketElement.user_attendant.id });
	if(isError(user_attendantResponse)) {
	  return {"error": JSON.stringify(user_attendantResponse)};
	} else {
	  const user_clientResponse: DocumentData[] | ErrorData  =  await searchData('UserClient', { id: ticketElement.user_client.id });
	  if(isError(user_clientResponse)) {
	    return {"error": JSON.stringify(user_clientResponse)};
	  } else {
	    const user_attendant = <DocumentData[]> user_attendantResponse;
	    const user_client = <DocumentData[]> user_clientResponse;
	    if (user_attendant.length > 0) {
	      ticketElement.user_attendant = user_attendant;
	      ticketElement.user_client = user_client;
	      const updatedData = {
		  ...ticketElement[0],
		status: status
	      }	
	    } else {
	      ticketElement.location = "";
	    }
	  }
	  return ticketElement;
	}
      }
    });
    return ticketData;
  }
}

export async function  getLatestTicket(user_client_email: string) {
      const userClientResponse: DocumentData[] | ErrorData = await searchData('UserClient', { email: user_client_email });
	  if(isError(userClientResponse)) {
		  return {"error": JSON.stringify(userClientResponse)};
		} else {
			const UserClient = (<DocumentData[]> userClientResponse)[0];
			if (UserClient.length === 0) {
				return  {"error": "Client not Found"};
			} else {
				const ticketDataResponse: DocumentData[] | ErrorData = await searchData('Ticket', { status: "Arrival", 'user_client.id' : UserClient.id });
				if(isError(ticketDataResponse)) {
					return {"error": JSON.stringify(ticketDataResponse)};
				} else {
					const ticketData = <DocumentData[]> ticketDataResponse;
					if (ticketData.length === 0) {
						return  ticketData;
					} else {
						ticketData.map(async (ticketElement)=>{
							const LocationResponse: DocumentData[] | ErrorData = await searchData('Location', { id: ticketElement.location.id });
							if(isError(LocationResponse)) {
								return {"error": JSON.stringify(LocationResponse)};
							} else {
								const Location = <DocumentData[]> LocationResponse;
								if (Location.length > 0) {
									ticketElement.location = Location;
								} else {
									ticketElement.location = "";
								}
								const user_attendantResponse: DocumentData[] | ErrorData  =  await searchData('UserAttendant', { id: ticketElement.user_attendant.id });
								if(isError(user_attendantResponse)) {
									return {"error": JSON.stringify(user_attendantResponse)};
								} else {
									const user_attendant = <DocumentData[]> user_attendantResponse;
									if (user_attendant.length > 0) {
										ticketElement.user_attendant = user_attendant;
										const updatedData = {
											...ticketElement[0],
											status: status
										}	
									} else {
										ticketElement.location = "";
									}
									return ticketElement;
								}
							}
						});
					}
					return ticketData;
				}
			}
		}
}

interface SearchCriteria {
  id?: string;
  [key: string]: any;
}

export async function searchData(
modelName: string,
searchCriteria: SearchCriteria | string
): Promise<DocumentData[] | { error: string }> {
try {
	if (typeof searchCriteria === "string") {
		try {
			searchCriteria = JSON.parse(searchCriteria) as SearchCriteria;
		} catch (parseError) {
			console.error("Failed to parse searchCriteria:", parseError);
			return { error: "Invalid searchCriteria format. Expected a JSON string or object." };
		}
	}
	console.log("Search Criteria:", searchCriteria);
	let query: admin.firestore.Query = admin.firestore().collection(modelName);
	let docFetchedById: DocumentData | null = null;
	if (searchCriteria.id) {
		const docRef = admin.firestore().collection("/"+modelName).doc(searchCriteria.id);
		const doc = await docRef.get();
		if (doc.exists) {
			docFetchedById = { id: doc.id, ...doc.data() };
			if (Object.keys(searchCriteria).length === 1) {
				return [docFetchedById];
			}
		} else {
			return [];
		}
	}
	for (const field of Object.keys(searchCriteria)) {
		if (field !== "id") {
			const value = typeof searchCriteria[field] === "string" ? searchCriteria[field].toLowerCase().trim() : searchCriteria[field];
			query = query.where(field, "==", value);
		}
	}
	console.log("Final Query:", query);
	if (docFetchedById && Object.keys(searchCriteria).length > 1) {
		for (const field of Object.keys(searchCriteria)) {
			if (field !== "id") {
				const docValue = typeof docFetchedById[field] === "string" ? docFetchedById[field].toLowerCase().trim() : docFetchedById[field];
				const searchValue = typeof searchCriteria[field] === "string" ? searchCriteria[field].toLowerCase().trim() : searchCriteria[field];
				if (docValue !== searchValue) {
					return []; // Document does not match criteria
				}
			}
		}
		return [docFetchedById];
	}
	const snapshot = await query.get();
	const results = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
	console.log("Query Results:", results);
	return results;
	} catch (error: any) {
		console.error("Error searching data:", error);
		if (error.message.includes("index")) {
			return { error: "The query requires a Firestore index. Please create the required index in the Firebase console.",};
		}
		return { error: error.message };
	}
}

export async function insertData(modelName: string, data: any): Promise<InsertedData | ErrorData> {
  try {
    await loadOpenAPISpec();
    const model = selectModel(modelName);
    await generateInferredFilters(model);  // Pass only the model schema
    const status: Status = { status: 'VALID', result: '', message: '' };
    const docRefs: { [key: string]: admin.firestore.DocumentReference } = {};
    const schemaFilter = inferredFilters[modelName];
    if (schemaFilter) {

      const result = schemaFilter(data) as FilterResult;
      if (result.error) {
	status.status = 'Invalid Data';
	status.message = result.error;
	return { error: result.error };
      }
    }
    const docRef = await db.collection(modelName).add(data);
    docRefs[modelName] = docRef;
    // console.log(`Document written with ID: ${docRef.id}`);
    return { data, status, docRefs };
  } catch (e: any) {
    console.error("Error adding document: ", e);
    return { error: `Error adding document to ${modelName}: ${e}` };
  }
}

export async function updateData(modelName: string, data: any): Promise<InsertedData | ErrorData> {
  await loadOpenAPISpec();
  const model = selectModel(modelName);
  await generateInferredFilters(model);
  const status: Status = { status: 'VALID', result: '', message: '' };
  if (!data.id) {
    return { error: "Missing 'id' field for the update operation" };
  }
  const docRef = db.collection(modelName).doc(data.id);
  try {
    await docRef.set(data, { merge: true });
    status.result = 'Document updated successfully';
    status.message = `Document with ID ${data.id} was updated.`;
    return {
      data,
      status,
      docRefs: { [data.id]: docRef }
    };
  } catch (errorUpdating) {
    const errorUpdatingString=JSON.stringify(errorUpdating);
    console.error('Error updating document:', errorUpdating);
    return { error: 'Failed to update the document ' + errorUpdating } ;
  }
}


export const insertDataFunction = functions.https.onRequest(async (req, res) => {
  try {
    await loadOpenAPISpec();
    const { modelName, data } = req.body;
    await generateInferredFilters(modelName);  // Pass only the model schema
    if (!modelName || !data) {
      res.status(400).json({ error: "modelName and data are required in the request body" });
      return;
    }
    
    const result = await insertData(modelName, data);
    if (isError(result)) {
      res.status(400).json({ error: result.error });
    } else {
      res.status(200).json({
        message: 'Data inserted successfully',
        result: result
      });
    }
  } catch (error) {
    console.error("Error in insertDataFunction: ", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export const searchDataFunction = functions.https.onRequest(async (req, res) => {
  try {
    await loadOpenAPISpec();
    const { modelName, searchCriteria } = req.body;
    await generateInferredFilters(modelName);  // Pass only the model schema
    if (!modelName || !searchCriteria) {
      res.status(400).json({ error: "modelName and searchCriteria are required in the request body" });
      return;
    }        
    const result = await searchData(modelName, searchCriteria);
    res.status(200).json({
      message: 'Search completed successfully',
      result: result
    });
  } catch (error) {
    console.error("Error in searchDataFunction: ", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export async function setParked(id: string, image: string, parkingSpace: string, lockerSpace: string) {
  let errors = "";
  try {
    let uploadImage = {};
    try {
      uploadImage = image; // uploadBlob(image);
      errors += "<" + JSON.stringify(uploadImage) + ">";
    } catch (erroruploading) {
      errors += "<" + JSON.stringify(erroruploading) + ">";
    }

    const ticketData = await searchData('Ticket', { id: id });
    if (isError(ticketData)) {
      return ticketData; // Handle the error
    } else if (ticketData.length === 0) {
      return { error: `Ticket ${id} not found` };
    } else {
      const updatedData = {
        ...ticketData[0],
        uploadImage,
        parkingSpace,
        lockerSpace,
        status: parkedStatus,
      };
      return await updateData('Ticket', updatedData);
    }
  } catch (errorsetparked) {
    return { error: errors + " " + errorsetparked };
  }
}

export async function associatePinToTicket(pin: string, ticketId: string): Promise<any> {
  try {
	  const pinDataResponse: DocumentData[] | ErrorData = await searchData('PIN', `{"pin": "${pin}"}`);
	  if(isError(pinDataResponse)) {
		  return {"error": JSON.stringify(pinDataResponse)};
		} else {
			const pinRecord  = <DocumentData[]> pinDataResponse;
			if (!pinRecord || pinRecord.length === 0) {
				return { error: 'Pin not found' };
			}
			if (pinRecord[0].role === 'client') {
			try {
				const ticketDataResponse: DocumentData[] | ErrorData = await searchData('Ticket', `{"id": "${ticketId}"}`);
				if(isError(ticketDataResponse)) {
					return {"error": JSON.stringify(ticketDataResponse)};
				} else {
					const ticketData = <DocumentData[]> ticketDataResponse;
					const userData = await searchData('UserClient', `{"id": pinRecord[0].id}`);
					if(!ticketData || ticketData.length === 0) {
						return { error: `Ticket with id ${ticketId} not found`}
					}
					const updatedData = {
						...ticketData[0],
						user_client: userData,
					};
					return await updateData('Ticket', updatedData);
				}
			} catch (error:any) {
				return { error: `Failed to update the ticket : ${error.toString()}`};
			}
		}
		}
		return { message: "Pin is not from a client role."}
	} catch (error:any) {
		return { error: `Failed to update the ticket : ${error.toString()}`};
	}
}

function generateTicketNumber(): string {
  return uuidv4();
}

// Example: Fixing the error in the 'generateTicketData' function
export async function generateTicketData(userEmail: string, site: string): Promise<any> {
  await loadOpenAPISpec();
  const now = new Date();
  const userClient = await searchData('UserClient', { email: userEmail });
  let userClientId = null;

  if (isError(userClient)) {
    return userClient; // Handle the error
  } else if (userClient.length > 0) {
    userClientId = { id: userClient[0].id };
  }

  const siteData = await searchData("Site", { "id": site });
  if (isError(siteData)) {
    return siteData; // Handle the error
  }

  const ticketData = {
    id: uuidv4(), // Generate unique ID
    ticket_number: generateTicketNumber(), // Generate ticket number
    user_client: userClientId, // userClient to attach ticket
    status: 'Arrival', // Set default status
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    arrivalPhoto: '',
    site: siteData[0],
    parkingSpace: {
      spaceId: 1,
      isOccupied: false,
    },
    lockerSpace: {
      lockerId: 1,
      contentsDescription: '',
    },
  };
  return ticketData;
}
