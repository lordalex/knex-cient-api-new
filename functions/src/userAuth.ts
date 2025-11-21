import { ServiceAccount } from 'firebase-admin/lib/credential';
import * as admin from 'firebase-admin';
import { google } from 'googleapis';
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import * as dotenv from 'dotenv';
import {DocumentData,  checkUserType, isError, ErrorData, loadOpenAPISpec, selectModel, searchData, updateData, insertData } from './insert'

dotenv.config(); // Load environment variables from .env file


// Load service account from .env
function loadServiceAccountFromEnv(): ServiceAccount | null {
  const serviceAccountJson = process.env.SERVICE_ACCOUNT_JSON == undefined ? null : atob(<string>process.env.SERVICE_ACCOUNT_JSON);
    if (!serviceAccountJson) {
        console.error('Error: SERVICE_ACCOUNT_JSON environment variable not set.');
        return null;
    }
    try {
		console.log(serviceAccountJson);
        return JSON.parse(serviceAccountJson) as ServiceAccount;
    } catch (error) {
        console.error('Error parsing SERVICE_ACCOUNT_JSON:', error);
        return null;
    }
}

const serviceAccount1: ServiceAccount | null = loadServiceAccountFromEnv();

if (!admin.apps.length) {
    admin.initializeApp({credential: admin.credential.cert(<ServiceAccount>serviceAccount1),databaseURL: 'https://knex-client24.firebaseio.com'});
}
const auth = admin.auth();


const keyStore = {
    privateKey: `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDYTcDAaUIoVUN2
1wZ0IZop1jzapRbZ8PQBekCmgL77AE3uuuDhOrIt4LUXELcmC7AI7yrs+zdNH/X2
K46FJa2FQL//Cl4taCYESM0gj27fHBp5z5DNORf0HJZjoKLEpcP8t2Z0SWReGMqJ
PNiFxnntqAhiL/q/uoGGZcqfEH/LVLshpmfgep9OUpNBtYaTxTcVm9yymAa/I1Sz
fY98fxTeDY3COwdi+abwy3tfWKdCXCJZLluYR7/5jfpf/cChbzJvWqdGoWqv4Zdx
CojBlP+PohE67sbr1yae8VcXtXjVEcPJz2KLsjxBLgbkd7vJ+c8dG1ON1Sg7Da9j
fNDVrg0tAgMBAAECggEACSaM63bofhVRU9M36izLvU5bZ7KJO3IWmINn/cM/kRXL
tjhAsDaP+CHj91RVMy5WZaJckgb0qXYbLS1di6Ny6kq5dJwnLMuVpCPCTcjTm2uw
cQvHZ+8s5L5a3F8c063hkyzdEDlUnih1VQX2cP5bBSNRK3o1JOxKc3mV71G+3kak
9DsstQXTItr1Hk2WJkKxTt4Rjmob9bHTYROuIBrlYCr/lKMEUDXs/09VB5RfdkAl
EUNFq8S6y9ObHPIWoO3JjMwPkB1jzVspAxrMJ2Q/Wwt1x3DUartNrDEKFpCZRnFn
S5ABE8Yj0y9Da4U/Brww887dT68lkCye7MexkIPAgQKBgQDve7Q3cNxIPP3K7E12
u+B8PLgomm3hqCu+nHmHVoR/RHFFQr63PuoiXjBRdM4QxJTnrU+Ig3mGL5VaxJrb
NLi8WTMPQ4VMVr9/O8Kk/cD8OGI0LV1Zm4twnC5P90UDS7h0SaNBkcZDxA4Qkdw5
9WhjgW/++8g/VT+NAGF35frNbQKBgQDnOMsu5O2AyWSqq32IxU1ukpZhLcF+iOH5
FR4NPyNl/saMxH9RjRHyD408ZDPJ6SeNRiGud23SUmfkq0uqvm/3EkQvPcsaE/o3
wyv7BBpNvHdTwmWgggtQ25eO5XdCs7be2sWfooGXUmlb9THe/59YfqWMYf5j565c
nSDys6cmwQKBgBR5a//tazfV1xDZQQosp9WXT1tRUKGhQhQqxo0WjX9f95snSKzb
+SJ1EQZ1yQRP+jcQbyNJskMRoGBBPMgO6thXe/ELIcNUC00ya8K1WyF1JJg3ZKq7
jKFVCPSXPFQ6zgtLHGUHtH6orVcnUT+3RnRzZYLUPduES0mfxbV9eQLFAoGAaC2W
nlJXECetS5hovy7mbGNvjelnvPM/nVJ+b8l60YGxQ8tk8gF1jHKlWAhtrRN31pc6
pbj5qkGmvcjQFuYm3FNGlWJqGB3YJzewoTCACXZY7UwxLdhp8Mx/xMpuqYb/Zfl8
ASje6qcfAWfASJEz4lNtk4qza5//V4sURUXckgECgYEAxBlzF9mWHTnWjXbv+2S3
e1IugZma0oXBVfUEna5gkvCqnnFB0rgXJJENWDeO7ImhQPqGslF0tTrclpcgjGfc
/iB4qMSEdoQrRlh20WB9syCUT/AGWYm+T0J+J5x3bZW7SZNtYhYYPCkFghxXgf0H
hKrWuT06zVpl+5lEGd9V2mM=
-----END PRIVATE KEY-----`,
  publicKey: `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA2E3AwGlCKFVDdtcGdCGa
KdY82qUW2fD0AXpApoC++wBN7rrg4TqyLeC1FxC3JguwCO8q7Ps3TR/19iuOhSWt
hUC//wpeLWgmBEjNII9u3xwaec+QzTkX9ByWY6CixKXD/LdmdElkXhjKiTzYhcZ5
7agIYi/6v7qBhmXKnxB/y1S7IaZn4HqfTlKTQbWGk8U3FZvcspgGvyNUs32PfH8U
3g2NwjsHYvmm8Mt7X1inQlwiWS5bmEe/+Y36X/3AoW8yb1qnRqFqr+GXcQqIwZT/
j6IROu7G69cmnvFXF7V41RHDyc9ii7I8QS4G5He7yfnPHRtTjdUoOw2vY3zQ1a4N
LQIDAQAB
-----END PUBLIC KEY-----`
};

const db = admin.firestore();

type Schema = {
    type: string;
    properties: Record<string, any>;
    required?: string[];
    description: string;
    "x-description-i18n": { en: string; es: string; };
};


export function generateRandomPassword(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

export async function verifyToken(token: string | undefined): Promise<string>{
    if (!token) return '';
    try {
      const decodedToken = await auth.verifyIdToken(token);
      if(!decodedToken.email || decodedToken.email == undefined) return '';
      return decodedToken.email;
    } catch (error: any) {
        console.error("Token verification error:", error);
        return '';
    }
}

export async function getFirebaseUserFromToken(token: string):Promise<any> {
    try {
        const decodedToken = await auth.verifyIdToken(token);
        if(!decodedToken.uid || decodedToken.uid === undefined) return undefined;
        if(!decodedToken.email || decodedToken.email === undefined) return undefined;
        return {
          uid: decodedToken.uid,
          email: decodedToken.email,
          displayName: decodedToken.name,
          photoURL: decodedToken.picture,
	  phoneNumber: decodedToken.phone_number
        } ;
    } catch (e:any) {
        return undefined;
    }
}


export async function getPropertyFromUserAttendant (email: string, property: string) {
 const userSnapshot: any = await searchData("UserAttendant", `{"email": "${email}"}`)
  if (userSnapshot.empty || (Array.isArray(userSnapshot) && userSnapshot.length <1)) {
    throw new Error(`Invalid email (${email})`);
  }
  return userSnapshot[0][property];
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

export async function createUser(insData: any, userEmail: string): Promise<InsertedData | ErrorData> {
  try {
    let userClientData = JSON.parse(insData);
	userClientData.email = userEmail;
    const authUpdateData: any = {}; // We should create an interface for this if we have more fields
    if(insData.displayName) authUpdateData.displayName = insData.firstName + ' ' + insData.lastName; 
    if(insData.phoneNumber) authUpdateData.phoneNumber = insData.phoneNumber;
    if(insData.photoURL) authUpdateData.photoURL = insData.photoURL;
    return await insertData('UserClient', userClientData);
  } catch (e: any) {
	  console.log(`error inserting data: ${e}`);
    return { error: `error inserting data: ${e}` };
  }
}

const ticketCounterDoc = db.collection('counters').doc('ticket');

async function generatePINNumber(): Promise<string> {
  const increment = admin.firestore.FieldValue.increment(1);
  const res = await ticketCounterDoc.set({ count: increment }, { merge: true });
  const snapshot = await ticketCounterDoc.get();
  const count = snapshot.data()?.count || 1;
  return count.toString().padStart(6, '0');
}

export async function generatePinAndTicket(userdata: string): Promise<any>{
	const userClientResponse: DocumentData[] | ErrorData = await searchData('UserClient', `{"email": "${userdata}"}`);
	if(isError(userClientResponse)) {
		return {"error": JSON.stringify(userClientResponse)};
	} else {
		const userClient = <DocumentData[]> userClientResponse;
		if (userClient && userClient.length > 0) {
			// Generate pin
			const pin = generateRandomPassword(6); // Generate pin
			const pinData = {
				role: 'client',
				id: userClient[0].id,
				pin: pin
			};
			// Insert pin
			await insertData('Pin', pinData);
			return { message: 'Pin generated successfully for user client', pin: pin };
		}
		const userAttendantResponse: DocumentData[] | ErrorData = await searchData('userAttendant', `{"email": "${userdata}"}`);
		if(isError(userAttendantResponse)) {
			return {"error": JSON.stringify(userAttendantResponse)};
		} else {
		const userAttendant = <DocumentData[]> userAttendantResponse;
		if (userAttendant && userAttendant.length > 0) {
			// Generate pin
			const pin = generateRandomPassword(6);
			// Create pin data
			const pinData = {
				role: 'userAttendant',
				id: userAttendant[0].id,
				pin: pin
			};
			//Insert Pin
			await insertData('Pin', pinData);
			// Create ticket data
			const ticketData = {
				pin: pin,
				user_attendant: {id: userAttendant[0].id},
				status: 'Arrival',
			}
			// insert Ticket
			await insertData('Ticket', ticketData);
			return { message: 'Pin and ticket generated successfully for user attendant', pin: pin };
		}
		return { error: 'Token not found in UserClient or UserAttendant table' };
	}
	}
}
