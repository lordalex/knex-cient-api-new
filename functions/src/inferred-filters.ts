import {Storage} from "@google-cloud/storage";
import {startTrace, log, LogLevel} from "./logging";
import {OpenAPISpecification, OpenAPISchemaProperty, OpenAPISchema} from "./types";

export type FilterResult = {
    error?: string;
    data?: any;
};

type FilterFunction = (value: any) => FilterResult;

export interface Filters {
    [key: string]: FilterFunction;
}

const storage = new Storage();
let openApiSpec: OpenAPISpecification | null = null;

export async function loadOpenAPISpec(): Promise<void> {
  const trace = startTrace("loadOpenAPISpec");
  if (!openApiSpec) {
    const bucketName = "knex-client24.appspot.com";
    const fileName = "openapi.json";

    try {
      trace.push(`Loading OpenAPI spec from gs://${bucketName}/${fileName}`);
      const [fileContents] =
        await storage.bucket(bucketName).file(fileName).download();
      openApiSpec = JSON.parse(
        fileContents.toString("utf-8")
      ) as OpenAPISpecification;
      trace.push("OpenAPI spec loaded successfully");
    } catch (error) {
      log(LogLevel.ERROR, "Error loading OpenAPI spec:", error, {trace: trace.getStack()});
      throw new Error("Failed to load OpenAPI specification");
    }
  } else {
    trace.push("OpenAPI spec already loaded");
  }
}

export function getOpenApiSpec(): OpenAPISpecification | null {
  return openApiSpec;
}

function createStringFilter(format?: string): FilterFunction {
  return (value: any): FilterResult => {
    if (typeof value !== "string") {
      return {error: `Expected String, got ${typeof value}`};
    }
    if (format === "date-time") {
      if (isNaN(Date.parse(value))) {
        return {error: `Invalid date-time format: ${value}`};
      }
    }
    return {data: value};
  };
}

function createNumberFilter(type: "integer" | "number"): FilterFunction {
  return (value: any): FilterResult => {
    if (typeof value !== "number") {
      return {error: `Expected ${type}, got ${typeof value}`};
    }
    if (type === "integer" && !Number.isInteger(value)) {
      return {error: `Expected Integer, got ${value}`};
    }
    return {data: value};
  };
}

function createBooleanFilter(): FilterFunction {
  return (value: any): FilterResult => {
    if (typeof value !== "boolean") {
      return {error: `Expected Boolean, got ${typeof value}`};
    }
    return {data: value};
  };
}

function createArrayFilter(itemsFilter: FilterFunction): FilterFunction {
  return (value: any): FilterResult => {
    if (!Array.isArray(value)) {
      return {error: `Expected Array, got ${typeof value}`};
    }
    const errors: string[] = [];
    const filteredData = value.map((item, index) => {
      const result = itemsFilter(item);
      if (result.error) {
        errors.push(`[${index}]: ${result.error}`);
      }
      return result.data;
    });
    if (errors.length > 0) {
      return {error: errors.join(", ")};
    }
    return {data: filteredData};
  };
}

function createObjectFilter(
  properties: { [key: string]: FilterFunction },
  required?: string[]
): FilterFunction {
  return (value: any): FilterResult => {
    if (typeof value !== "object" || value === null) {
      return {error: `Expected Object, got ${typeof value}`};
    }
    const errors: string[] = [];
    const filteredData: { [key: string]: any } = {};

    if (required) {
      for (const reqField of required) {
        if (!(reqField in value)) {
           errors.push(`Missing required property: '${reqField}'`);
        }
      }
    }

    for (const [key, filter] of Object.entries(properties)) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        const result = filter(value[key]);
        if (result.error) {
          errors.push(`Property '${key}': ${result.error}`);
        } else {
          filteredData[key] = result.data;
        }
      }
    }
    
    if (errors.length > 0) {
      return {error: errors.join("; ")};
    }
    
    // Merge filtered data with original to keep unknown properties (permissive)
    // or just return filteredData (strict). The system seems to rely on strict but 
    // let's ensure we return valid data.
    return {data: filteredData};
  };
}

function createEmailFilter(): FilterFunction {
  return (value: any): FilterResult => {
    if (typeof value !== "string") {
      return {error: "Not a valid String for Email"};
    }
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (regex.test(value)) {
      return {data: value};
    }
    return {error: `Invalid Email Address: ${value}`};
  };
}

function createPhoneNumberFilter(): FilterFunction {
  return (value: any): FilterResult => {
    if (typeof value !== "string") {
      return {error: "Not a valid String for Phone Number"};
    }
    const regex = /^\+(?:[0-9][ -]?){6,14}[0-9]$/;
    if (regex.test(value)) {
      return {data: value};
    }
    return {error: `Invalid Phone Number: ${value}`};
  };
}

function createNameFilter(): FilterFunction {
  return (value: any): FilterResult => {
    if (typeof value !== "string") {
      return {error: "Not a valid String for Name"};
    }
    if (value.length < 2) {
      return {error: `Name too short: ${value}`};
    }
    return {data: value};
  };
}

function createGPSCoordinatesFilter(): FilterFunction {
  return (value: any): FilterResult => {
    if (typeof value !== "string") {
      return {error: "Not a valid String for GPS Coordinates"};
    }
    const [lat, lon] = value.split(",").map(Number);
    if (
      isNaN(lat) || isNaN(lon) ||
      lat < -90 || lat > 90 ||
      lon < -180 || lon > 180
    ) {
      return {error: `Invalid GPS Coordinates: ${value}`};
    }
    return {data: value};
  };
}

export function createEnumFilter(allowedValues: string[]): FilterFunction {
  return (value: any): FilterResult => {
    if (!allowedValues.includes(value)) {
      return {
        error: `Invalid value: ${value}. Allowed values: ${allowedValues.join(", ")}`,
      };
    }
    return {data: value};
  };
}

export const inferredFilters: Filters = {};

export function generateInferredFilters(propSchema: OpenAPISchema | OpenAPISchemaProperty): FilterFunction | undefined {
  let filter: FilterFunction | undefined;
  
  const keywordFilterMap: { [key: string]: () => any } = {
    "email": createEmailFilter,
    "e-mail": createEmailFilter,
    "phone": createPhoneNumberFilter,
    "name": createNameFilter,
    "fullname": createNameFilter,
    "location": createGPSCoordinatesFilter,
    "coordinates": createGPSCoordinatesFilter,
    "gps": createGPSCoordinatesFilter,
  };

  const description = (propSchema.description || "").toLowerCase();
  for (const keyword in keywordFilterMap) {
    if (Object.prototype.hasOwnProperty.call(keywordFilterMap, keyword)) {
      if (description.includes(keyword)) {
        filter = keywordFilterMap[keyword]();
        break;
      }
    }
  }

  if (!filter) {
    if (propSchema.enum) {
      filter = createEnumFilter(propSchema.enum);
    } else {
      switch (propSchema.type) {
      case "string":
        filter = createStringFilter(propSchema.format);
        break;
      case "integer":
        filter = createNumberFilter("integer");
        break;
      case "number":
        filter = createNumberFilter("number");
        break;
      case "boolean":
        filter = createBooleanFilter();
        break;
      case "array":
        if (propSchema.items) {
          const itemsFilter = generateInferredFilters(propSchema.items);
          if (itemsFilter) {
            filter = createArrayFilter(itemsFilter);
          }
        }
        break;
      case "object":
        if (propSchema.properties) {
          const propFilters: { [key: string]: FilterFunction } = {};
          for (const [key, subSchema] of Object.entries(propSchema.properties)) {
             const subFilter = generateInferredFilters(subSchema);
             if (subFilter) {
               propFilters[key] = subFilter;
             }
          }
          const req = (propSchema as any).required || [];
          filter = createObjectFilter(propFilters, req);
        } else {
            filter = (val: any) => ({ data: val });
        }
        break;
      }
    }
  }
  
  return filter;
}

export default inferredFilters;
