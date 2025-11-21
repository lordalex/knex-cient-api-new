import { Storage } from '@google-cloud/storage';

export type FilterResult = {
    error?: string;
    data?: any;
};

type FilterFunction = (value: any, config?: any) => FilterResult;

export interface Filters {
    [key: string]: FilterFunction;
}

const storage = new Storage();
let OpenAPISpec: OpenAPISpecification | null = null;

interface OpenAPISpecification {
    components: {
        schemas: {
            [key: string]: OpenAPISchema;
        };
    };
}

interface OpenAPISchema {
    type: string;
    properties?: {
        [key: string]: OpenAPISchemaProperty;
    };
    required?: string[];
    description?: string;
    "x-description-i18n"?: { en: string; es: string; };
}

interface OpenAPISchemaProperty {
    type: string;
    format?: string;
    description?: string;
    items?: OpenAPISchemaProperty;
    $ref?: string;
    properties?: {
        [key: string]: OpenAPISchemaProperty;
    };
}

async function loadOpenAPISpec(): Promise<void> {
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

function createStringFilter(format?: string): FilterFunction {
    return (value: any): FilterResult => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String" };
        }
        if (format === 'date-time') {
            if (isNaN(Date.parse(value))) {
                return { error: "Not a valid date-time format" };
            }
        }
        return { data: value };
    };
}

function createNumberFilter(type: 'integer' | 'number'): FilterFunction {
    return (value: any): FilterResult => {
        if (typeof value !== 'number') {
            return { error: `Not a valid ${type}` };
        }
        if (type === 'integer' && !Number.isInteger(value)) {
            return { error: "Not a valid Integer" };
        }
        return { data: value };
    };
}

function createBooleanFilter(): FilterFunction {
    return (value: any): FilterResult => {
        if (typeof value !== 'boolean') {
            return { error: "Not a valid Boolean" };
        }
        return { data: value };
    };
}

function createArrayFilter(itemsType: FilterFunction): FilterFunction {
    return (value: any): FilterResult => {
        if (!Array.isArray(value)) {
            return { error: "Not a valid Array" };
        }
        const errors: string[] = [];
        const filteredData = value.map((item, index) => {
            const result = itemsType(item);
            if (result.error) {
                errors.push(`Item at index ${index}: ${result.error}`);
            }
            return result.data;
        });
        if (errors.length > 0) {
            return { error: errors.join(', ') };
        }
        return { data: filteredData };
    };
}

function createObjectFilter(properties: { [key: string]: FilterFunction }): FilterFunction {
    return (value: any): FilterResult => {
        if (typeof value !== 'object' || value === null) {
            return { error: "Not a valid Object" };
        }
        const errors: string[] = [];
        const filteredData: { [key: string]: any } = {};
        for (const [key, filter] of Object.entries(properties)) {
            if (value.hasOwnProperty(key)) {
                const result = filter(value[key]);
                if (result.error) {
                    errors.push(`Property '${key}': ${result.error}`);
                } else {
                    filteredData[key] = result.data;
                }
            }
        }
        if (errors.length > 0) {
            return { error: errors.join(', ') };
        }
        return { data: filteredData };
    };
}

function createEmailFilter(): FilterFunction {
    return (value: any): FilterResult => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String for Email" };
        }
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (regex.test(value)) {
            return { data: value };
        }
        return { error: "Not a valid Email Address" };
    };
}

function createPhoneNumberFilter(): FilterFunction {
    return (value: any): FilterResult => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String for Phone Number" };
        }
        const regex = /^\+(?:[0-9][ -]?){6,14}[0-9]$/;
        if (regex.test(value)) {
            return { data: value };
        }
        return { error: "Not a valid Phone Number" };
    };
}

function createNameFilter(): FilterFunction {
    return (value: any): FilterResult => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String for Name" };
        }
        if (value.length < 2) {
            return { error: "Name too short" };
        }
        return { data: value };
    };
}

function createGPSCoordinatesFilter(): FilterFunction {
    return (value: any): FilterResult => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String for GPS Coordinates" };
        }
        const [lat, lon] = value.split(',').map(Number);
        if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            return { error: "Invalid GPS Coordinates" };
        }
        return { data: value };
    };
}

/**
 * Filter for validating if the value is one of the allowed enum values.
 * @param allowedValues - Array of allowed enum values.
 * @returns A filter function that checks if the value is in the allowedValues.
 */
export function createEnumFilter(allowedValues: string[]): FilterFunction {
    return (value: any): FilterResult => {
        // Check if the value is within the allowed enum values
        if (!allowedValues.includes(value)) {
            return { error: `Invalid value: ${value}. Allowed values are: ${allowedValues.join(", ")}` };
        }
        // Return the valid value
        return { data: value };
    };
}

export const inferredFilters: Filters = {};

export function generateInferredFilters(propSchema: any) {
  let filter: FilterFunction | undefined;
    const keywordFilterMap: { [key: string]: () => any } = {
        'email': createEmailFilter,
        'e-mail': createEmailFilter,
        'mail': createEmailFilter,
        'phone': createPhoneNumberFilter,
        'telephone': createPhoneNumberFilter,
        'mobile': createPhoneNumberFilter,
        'name': createNameFilter,
        'fullname': createNameFilter,
        'full name': createNameFilter,
        'location': createGPSCoordinatesFilter,
        'coordinates': createGPSCoordinatesFilter,
        'geo': createGPSCoordinatesFilter,
        'gps': createGPSCoordinatesFilter,
    };
    const contextPatterns = [
        { pattern: /\bemail\b|\be-mail\b|\bmail\b/i, filterFunc: createEmailFilter },
        { pattern: /\bphone\b|\btelephone\b|\bmobile\b/i, filterFunc: createPhoneNumberFilter },
        { pattern: /\bname\b|\bfullname\b|\bfull name\b/i, filterFunc: createNameFilter },
        { pattern: /\blocation\b|\bcoordinates\b|\bgeo\b|\bgps\b/i, filterFunc: createGPSCoordinatesFilter },
    ];
    const description = (propSchema.description || '').toLowerCase();    
    for (const keyword in keywordFilterMap) {
        if (description.includes(keyword)) {
          filter = keywordFilterMap[keyword]();
          break;
        }
    }
  if (!filter) {
    if (propSchema.enum) {
      // If enum exists, create an enum filter
      filter = createEnumFilter(propSchema.enum);
    } else {
      // Default filter behavior based on property type
      switch (propSchema.type) {
      case 'string':
        filter = createStringFilter(propSchema.format);
        break;
      case 'integer':
      case 'number':
        filter = createNumberFilter(propSchema.type);
        break;
      case 'boolean':
        filter = createBooleanFilter();
        break;
      case 'array':
        if (propSchema.items) {
          filter = createArrayFilter(createStringFilter(propSchema.items.type)); // Example
        }
        break;
        // Add more cases as needed
      }
    }
  }
  return filter;
}

export default inferredFilters;

