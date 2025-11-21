"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.inferredFilters = void 0;
const storage_1 = require("@google-cloud/storage");
const storage = new storage_1.Storage();
let OpenAPISpec = null;
function loadOpenAPISpec() {
    return __awaiter(this, void 0, void 0, function* () {
        if (!OpenAPISpec) {
            const bucketName = 'knex-client24.appspot.com';
            const fileName = 'openapi.json';
            try {
                const [fileContents] = yield storage.bucket(bucketName).file(fileName).download();
                OpenAPISpec = JSON.parse(fileContents.toString('utf-8'));
            }
            catch (error) {
                console.error('Error loading OpenAPI spec:', error);
                throw new Error('Failed to load OpenAPI specification');
            }
        }
    });
}
function createStringFilter(format) {
    return (value) => {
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
function createNumberFilter(type) {
    return (value) => {
        if (typeof value !== 'number') {
            return { error: `Not a valid ${type}` };
        }
        if (type === 'integer' && !Number.isInteger(value)) {
            return { error: "Not a valid Integer" };
        }
        return { data: value };
    };
}
function createBooleanFilter() {
    return (value) => {
        if (typeof value !== 'boolean') {
            return { error: "Not a valid Boolean" };
        }
        return { data: value };
    };
}
function createArrayFilter(itemsType) {
    return (value) => {
        if (!Array.isArray(value)) {
            return { error: "Not a valid Array" };
        }
        const errors = [];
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
function createObjectFilter(properties) {
    return (value) => {
        if (typeof value !== 'object' || value === null) {
            return { error: "Not a valid Object" };
        }
        const errors = [];
        const filteredData = {};
        for (const [key, filter] of Object.entries(properties)) {
            if (value.hasOwnProperty(key)) {
                const result = filter(value[key]);
                if (result.error) {
                    errors.push(`Property '${key}': ${result.error}`);
                }
                else {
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
function createEmailFilter() {
    return (value) => {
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
function createPhoneNumberFilter() {
    return (value) => {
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
function createNameFilter() {
    return (value) => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String for Name" };
        }
        if (value.length < 2) {
            return { error: "Name too short" };
        }
        return { data: value };
    };
}
function createGPSCoordinatesFilter() {
    return (value) => {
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
exports.inferredFilters = {};
function generateInferredFilters(propSchema, inferredFilters) {
    var _a;
    let filter = null;
    // Define a mapping for keywords and their synonyms to filter creation functions
    const keywordFilterMap = {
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
        // Add more keywords and synonyms as needed
    };
    // Enhance context awareness by checking specific phrases or patterns
    const contextPatterns = [
        { pattern: /\bemail\b|\be-mail\b|\bmail\b/i, filterFunc: createEmailFilter },
        { pattern: /\bphone\b|\btelephone\b|\bmobile\b/i, filterFunc: createPhoneNumberFilter },
        { pattern: /\bname\b|\bfullname\b|\bfull name\b/i, filterFunc: createNameFilter },
        { pattern: /\blocation\b|\bcoordinates\b|\bgeo\b|\bgps\b/i, filterFunc: createGPSCoordinatesFilter },
        // Add more context-aware patterns as needed
    ];
    // Check description for specific filter requirements using keyword map
    const description = (propSchema.description || '').toLowerCase();
    // First, try context-aware pattern matching
    for (const { pattern, filterFunc } of contextPatterns) {
        if (pattern.test(description)) {
            filter = filterFunc();
            break;
        }
    }
    // If no context pattern matched, fall back to keyword matching
    if (!filter) {
        for (const keyword in keywordFilterMap) {
            if (description.includes(keyword)) {
                filter = keywordFilterMap[keyword]();
                break;
            }
        }
    }
    // If no specific filter was assigned, use the default based on type
    if (!filter) {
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
                if (propSchema.items && typeof propSchema.items === 'object') {
                    const refSchemaName = (_a = propSchema.items.$ref) === null || _a === void 0 ? void 0 : _a.split('/').pop();
                    if (refSchemaName && inferredFilters[refSchemaName]) {
                        filter = createArrayFilter(inferredFilters[refSchemaName]);
                    }
                }
                break;
            case 'object':
                if (propSchema.$ref) {
                    const refSchemaName = propSchema.$ref.split('/').pop();
                    if (refSchemaName && inferredFilters[refSchemaName]) {
                        filter = inferredFilters[refSchemaName];
                    }
                }
                else if (propSchema.properties) {
                    filter = createObjectFilter(propSchema.properties);
                }
                break;
        }
    }
    return filter;
}
// Initialize filters when the module is imported
generateInferredFilters().catch(error => {
    console.error('Failed to generate inferred filters:', error);
});
exports.default = exports.inferredFilters;
