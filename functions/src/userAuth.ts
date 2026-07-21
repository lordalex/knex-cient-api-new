import {admin, auth, db} from "./firebaseInit";
import * as dotenv from "dotenv";
import {
  searchData,
  insertData,
} from "./insert";
import {startTrace, log, LogLevel, Trace} from "./logging";
import {
  DocumentData,
  ErrorData,
  InsertedData,
  isError,
} from "./types";

dotenv.config();

export function generateRandomPassword(length: number): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

export async function verifyToken(
  idToken: string,
  trace: Trace,
): Promise<string | null> {
  log(LogLevel.VERBOSE, "verifyToken called", {idToken: idToken ? "present" : "missing", traceId: trace.traceId});
  if (!idToken) {
    throw new Error("Authentication token (idToken) is required.");
  }
  try {
    trace.push("Verifying token with Firebase Auth");
    const decodedToken = await auth.verifyIdToken(idToken);
    if (!decodedToken.email) {
      trace.push("Token is invalid (missing email)");
      return null;
    }
    trace.push(`Token verified for email: ${decodedToken.email}`);
    return decodedToken.email;
  } catch (error: any) {
    log(LogLevel.ERROR, "Token verification error:", error, {trace: trace.getStack()});
    return null;
  }
}

export async function getFirebaseUserFromToken(token: string):Promise<any> {
  const trace = startTrace("getFirebaseUserFromToken");
  try {
    trace.push("Verifying token with Firebase Auth");
    const decodedToken = await auth.verifyIdToken(token);
    if (!decodedToken.uid) {
      trace.push("Token is invalid (missing uid)");
      return undefined;
    }
    if (!decodedToken.email) {
      trace.push("Token is invalid (missing email)");
      return undefined;
    }
    const user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      displayName: decodedToken.name,
      photoURL: decodedToken.picture,
	  phoneNumber: decodedToken.phone_number,
    };
    trace.push("User retrieved from token", {user});
    return user;
  } catch (e:any) {
    log(LogLevel.ERROR, "Error getting user from token:", e, {trace: trace.getStack()});
    return undefined;
  }
}

export async function getPropertyFromUserAttendant(email: string, property: string) {
  const trace = startTrace("getPropertyFromUserAttendant");
  trace.push(`Searching for attendant with email: ${email}`);
  try {
    const userSnapshot = await searchData("UserAttendant", {email: email});
    if (isError(userSnapshot)) {
      throw new Error(userSnapshot.error);
    }
    // TypeScript now knows userSnapshot is DocumentData[]
    if (userSnapshot.length < 1) {
      trace.push("Attendant not found");
      throw new Error(`Invalid email (${email})`);
    }
    trace.push("Attendant found", {user: userSnapshot[0]});
    return userSnapshot[0][property];
  } catch (e:any) {
    log(LogLevel.ERROR, "Error getting property", e, {trace: trace.getStack()});
    throw e;
  }
}

export async function createUser(insData: any, userEmail: string): Promise<InsertedData | ErrorData> {
  const trace = startTrace("createUser");
  try {
    trace.push("Parsing user data");
    const userClientData = typeof insData === "string" ? JSON.parse(insData) : insData;
    userClientData.email = userEmail;

    trace.push("Inserting user data", {userClientData});
    return await insertData("UserClient", userClientData);
  } catch (e: any) {
    log(LogLevel.ERROR, `error inserting data: ${e}`, e, {trace: trace.getStack()});
    return {error: `error inserting data: ${e}`, trace: trace.getStack()};
  }
}

const ticketCounterDoc = db.collection("counters").doc("ticket");

async function generatePINNumber(): Promise<string> {
  const trace = startTrace("generatePINNumber");
  try {
    const increment = admin.firestore.FieldValue.increment(1);
    trace.push("Incrementing ticket counter");
    await ticketCounterDoc.set({count: increment}, {merge: true});
    trace.push("Getting updated ticket count");
    const snapshot = await ticketCounterDoc.get();
    const count = snapshot.data()?.count || 1;
    const pin = count.toString().padStart(6, "0");
    trace.push(`Generated PIN: ${pin}`);
    return pin;
  } catch (error: any) {
    log(LogLevel.ERROR, "Error generating PIN number", error, {trace: trace.getStack()});
    throw error;
  }
}

export async function generatePinAndTicket(userdata: string): Promise<any> {
  const trace = startTrace("generatePinAndTicket");
  trace.push(`Searching for user with data: ${userdata}`);

  const userClientResponse = await searchData("UserClient", {email: userdata});

  if (isError(userClientResponse)) {
    log(LogLevel.ERROR, "Error searching for UserClient", userClientResponse, {trace: trace.getStack()});
    return {error: JSON.stringify(userClientResponse), trace: trace.getStack()};
  } else {
    const userClient = userClientResponse as DocumentData[];
    if (userClient && userClient.length > 0) {
      trace.push("UserClient found", {userClient});

      const pin = generateRandomPassword(6);
      const pinData = {
        role: "client",
        id: userClient[0].id,
        pin: pin,
      };

      trace.push("Inserting PIN for UserClient", {pinData});
      await insertData("Pin", pinData);
      return {message: "Pin generated successfully for user client", pin: pin};
    }

    trace.push("UserClient not found, searching for UserAttendant");
    const userAttendantResponse = await searchData("userAttendant", {email: userdata});

    if (isError(userAttendantResponse)) {
      log(LogLevel.ERROR, "Error searching for UserAttendant", userAttendantResponse, {trace: trace.getStack()});
      return {error: JSON.stringify(userAttendantResponse), trace: trace.getStack()};
    } else {
      const userAttendant = userAttendantResponse as DocumentData[];
      if (userAttendant && userAttendant.length > 0) {
        trace.push("UserAttendant found", {userAttendant});

        const pin = generateRandomPassword(6);
        const pinData = {
          role: "userAttendant",
          id: userAttendant[0].id,
          pin: pin,
        };

        trace.push("Inserting PIN for UserAttendant", {pinData});
        await insertData("Pin", pinData);

        const ticketData = {
          pin: pin,
          user_attendant: {id: userAttendant[0].id},
          status: "Arrival",
        };

        trace.push("Inserting Ticket for UserAttendant", {ticketData});
        await insertData("Ticket", ticketData);
        return {message: "Pin and ticket generated successfully for user attendant", pin: pin};
      }

      trace.push("User not found in UserClient or UserAttendant");
      return {error: "Token not found in UserClient or UserAttendant table", trace: trace.getStack()};
    }
  }
}
