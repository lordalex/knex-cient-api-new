import * as admin from "firebase-admin";

export interface Status {
  status: string;
  result: string;
  message: string;
}

export interface InsertedData {
  data: any;
  status: Status;
  docRefs: { [key: string]: admin.firestore.DocumentReference };
}

export interface ErrorData {
  error: string;
  trace?: string[];
}

export interface DocumentData {
  id: string;
  [key: string]: any;
}

export interface OpenAPISpecification {
    components: {
        schemas: {
            [key: string]: OpenAPISchema;
        };
    };
}

export interface OpenAPISchema {
    type: string;
    properties?: {
        [key: string]: OpenAPISchemaProperty;
    };
    required?: string[];
    description?: string;
    enum?: string[];
    items?: OpenAPISchemaProperty;
    format?: string;
    "x-description-i18n"?: { en: string; es: string; };
}

export interface OpenAPISchemaProperty {
    type: string;
    format?: string;
    description?: string;
    items?: OpenAPISchemaProperty;
    $ref?: string;
    enum?: string[];
    properties?: {
        [key: string]: OpenAPISchemaProperty;
    };
}

/**
 * Type guard to check if an object is an ErrorData.
 */
export function isError(testObject: any): testObject is ErrorData {
  return testObject && testObject.error !== undefined;
}
