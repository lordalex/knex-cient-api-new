import axios from "axios";
import {startTrace, log, LogLevel} from "./logging";

// Define the API base URL
const API_BASE_URL = "https://northamerica-northeast2-knex-client24.cloudfunctions.net/api";

// WARNING: Hardcoded token. In production, use environment variables or Firebase Admin SDK.
const idToken = "eyJhbGciOiJSUzI1NiIsImtpZCI6ImMwYTQwNGExYTc4ZmUzNGM5YTVhZGU5NTBhMjE2YzkwYjVkNjMwYjMiLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL3NlY3VyZXRva2VuLmdvb2dsZS5jb20va25leC1jbGllbnQyNCIsImF1ZCI6ImtuZXgtY2xpZW50MjQiLCJhdXRoX3RpbWUiOjE3MzU0MDQ5OTcsInVzZXJfaWQiOiJzVXF4VkdRYmZSUHhsNVQ5VVQ2ZVluVmlMWDgzIiwic3ViIjoic1VxeFZHUWJmUlB4bDVUOVVUNmVZblZpTFg4MyIsImlhdCI6MTczNTc0NzUyMywiZXhwIjoxNzM1NzUxMTIzLCJlbWFpbCI6Imdhc3NhaGFyYUBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6ZmFsc2UsImZpcmViYXNlIjp7ImlkZW50aXRpZXMiOnsiZW1haWwiOlsiZ2Fzc2FoYXJhQGdtYWlsLmNvbSJdfSwic2lnbl9pbl9wcm92aWRlciI6InBhc3N3b3JkIn19.Wyxi8yFMl_7vNqOvWZHiPSlHjGQ77ly2aHzWJY6T8kp6jurL88GyWWLgAmAyDHbx5B9s1lycHr-TAwKyUQjWsTu-W6olHpoBwuUOuPro4BIGHnDfWwFVthWu-qDZ4sWy3ur0iaUAgcbc58w3ZLJLM92UMn4ir33uQ2JPxUNOY97uhS-NR7ZsYOW2IkaBvvsnp0uVMD-Kvn2eIZTvg1NCOtV5WYSrpZYSRS_2DAK599ueXWPFqBBv-MFRLp97ulndSvd75u5Y3V09cUkQZOb3ySWySfh9gUQ2SnjzSP0uTDtj9KtmKSnVQiGsidwYLj5-k_ksDTQzWgHl4u7rD1qkLQ";

interface Site {
  id: string;
  name: string;
  Company: string;
  Address: string;
  image: string;
  price: number;
  coordinates?: { latitude: number; longitude: number };
}

async function getCoordinates(address: string) {
  const trace = startTrace("getCoordinates");
  try {
    trace.push(`Fetching coordinates for address: ${address}`);
    const response = await axios.get(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`
    );
    const results = response.data as any[];
    if (results.length > 0) {
      const {lat, lon} = results[0];
      const coordinates = {latitude: parseFloat(lat), longitude: parseFloat(lon)};
      trace.push("Coordinates found", {coordinates});
      return coordinates;
    } else {
      trace.push("No results found for the address");
      throw new Error("No results found for the address.");
    }
  } catch (error: any) {
    log(LogLevel.ERROR, "Error fetching coordinates:", error, {trace: trace.getStack()});
    return null;
  }
}

const companies = [
  {
    company: {
      id: "company-1",
      name: "Company A",
    },
    site: {
      id: "site-1",
      name: "Site A",
      Company: "company-1",
      Address: "1000 Rue de la Gauchetière, Montreal, QC H3B 4W5",
      image: "https://firebasestorage.googleapis.com/v0/b/knex-client24.appspot.com/o/a-photo-of-a-restaurant-dish-of-grilled-_6iPlg8CEQxiuyO5pWfSXxA_rN2mBlNmT4KwToKbBOfNkw.jpeg?alt=media&token=08732f94-b1cd-48ca-8b1b-24f3d127b572",
      price: 50.0,
    },
    location: {
      id: "location-1",
      name: "Location A",
      Site: "site-1",
      parkingSpaces: [],
      lockerSpaces: [],
      events: [],
    },
  },
  {
    company: {
      id: "company-2",
      name: "Company B",
    },
    site: {
      id: "site-2",
      name: "Site B",
      Company: "company-2",
      Address: "1250 René-Lévesque Blvd W, Montreal, QC H3B 4W8",
      image: "https://firebasestorage.googleapis.com/v0/b/knex-client24.appspot.com/o/a-photo-of-a-restaurant-dish-there-s-a-p_5S-kQdjxQciSes6eTUIJqA_rN2mBlNmT4KwToKbBOfNkw.jpeg?alt=media&token=857469d9-74b2-4879-a4e6-d3b945045ccb",
      price: 75.0,
    },
    location: {
      id: "location-2",
      name: "Location B",
      Site: "site-2",
      parkingSpaces: [],
      lockerSpaces: [],
      events: [],
    },
  },
  {
    company: {
      id: "company-3",
      name: "Company C",
    },
    site: {
      id: "site-3",
      name: "Site C",
      Company: "company-3",
      Address: "2000 Mansfield St, Montreal, QC H3A 2A5",
      image: "https://firebasestorage.googleapis.com/v0/b/knex-client24.appspot.com/o/a-photo-of-a-restaurant-dish-there-s-a-p_vVw0E-dsRnuNNHcT_alRyA_rN2mBlNmT4KwToKbBOfNkw.jpeg?alt=media&token=209892e1-12ab-4dd6-9835-f7e5ded9ebcc",
      price: 100.0,
    },
    location: {
      id: "location-3",
      name: "Location C",
      Site: "site-3",
      parkingSpaces: [],
      lockerSpaces: [],
      events: [],
    },
  },
  {
    company: {
      id: "company-4",
      name: "Company D",
    },
    site: {
      id: "site-4",
      name: "Site D",
      Company: "company-4",
      Address: "1501 McGill College Ave, Montreal, QC H3A 3M8",
      image: "https://firebasestorage.googleapis.com/v0/b/knex-client24.appspot.com/o/a-photo-of-a-restaurant-dish-of-grilled-_6iPlg8CEQxiuyO5pWfSXxA_rN2mBlNmT4KwToKbBOfNkw.jpeg?alt=media&token=08732f94-b1cd-48ca-8b1b-24f3d127b572",
      price: 125.0,
    },
    location: {
      id: "location-4",
      name: "Location D",
      Site: "site-4",
      parkingSpaces: [],
      lockerSpaces: [],
      events: [],
    },
  },
];

async function insertData(modelName: string, data: any) {
  const trace = startTrace(`insertData: ${modelName}`);
  try {
    trace.push("Sending insert request to API", {modelName, data});
    const response = await axios.post(`${API_BASE_URL}/insert`, {
      idToken,
      data: {
        modelName,
        insData: data,
      },
    });
    log(LogLevel.INFO, `Inserted ${modelName}:`, {responseData: response.data, traceId: trace.traceId});
  } catch (error: any) {
    log(LogLevel.ERROR, `Error inserting ${modelName}:`, error.response?.data || error.message, {trace: trace.getStack()});
  }
}

async function insertCompanies() {
  const trace = startTrace("insertCompanies");
  for (const {company, site, location} of companies) {
    try {
      const coordinates = await getCoordinates(site.Address);
      if (coordinates) {
        (site as Site).coordinates = coordinates;
      }
      await insertData("Company", company);
      await insertData("Site", site);
      await insertData("Location", location);
    } catch (error: any) {
      log(LogLevel.ERROR, "Error processing company entry:", error, {trace: trace.getStack()});
    }
  }
}

insertCompanies();
