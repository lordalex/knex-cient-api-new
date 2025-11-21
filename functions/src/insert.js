"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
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
exports.searchDataFunction = exports.insertDataFunction = exports.updateData = exports.insertData = exports.searchData = exports.isError = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const storage_1 = require("@google-cloud/storage");
const inferred_filters_1 = require("./inferred-filters");
admin.initializeApp();
const db = admin.firestore();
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
function isError(testObject) {
    return testObject.error !== undefined;
}
exports.isError = isError;
function isValidSchemaName(name) {
    return OpenAPISpec !== null && name in OpenAPISpec.components.schemas;
}
function getRequiredFields(schemaName) {
    if (OpenAPISpec && isValidSchemaName(schemaName)) {
        const schema = OpenAPISpec.components.schemas[schemaName];
        return schema.required || [];
    }
    return [];
}
function selectModel(modelName) {
    if (OpenAPISpec && isValidSchemaName(modelName)) {
        return OpenAPISpec.components.schemas[modelName];
    }
    throw new Error(`Invalid model name: ${modelName}`);
}
function searchData(modelName, searchCriteria) {
    return __awaiter(this, void 0, void 0, function* () {
        yield loadOpenAPISpec();
        yield (0, inferred_filters_1.generateInferredFilters)();
        const model = selectModel(modelName);
        const requiredFields = getRequiredFields(modelName);
        let query = db.collection(modelName);
        for (const field of requiredFields) {
            if (searchCriteria[field]) {
                query = query.where(field, '==', searchCriteria[field]);
            }
        }
        const snapshot = yield query.get();
        return snapshot.docs.map(doc => (Object.assign({ id: doc.id }, doc.data())));
    });
}
exports.searchData = searchData;
function insertData(modelName, data) {
    return __awaiter(this, void 0, void 0, function* () {
        yield loadOpenAPISpec();
        yield (0, inferred_filters_1.generateInferredFilters)();
        const model = selectModel(modelName);
        const status = { status: 'VALID', result: '', message: '' };
        const docRefs = {};
        const schemaFilter = inferred_filters_1.inferredFilters[modelName];
        if (!schemaFilter) {
            console.log("Filter not found for schema:", modelName);
            return { error: `Filter not found for schema: ${modelName}` };
        }
        const result = schemaFilter(data);
        if (result.error) {
            status.status = 'Invalid Data';
            status.message = result.error;
            return { error: result.error };
        }
        try {
            const docRef = yield db.collection(modelName).add(result.data);
            docRefs[modelName] = docRef;
            console.log(`Document written with ID: ${docRef.id}`);
        }
        catch (e) {
            console.error("Error adding document: ", e);
            return { error: `Error adding document to ${modelName}: ${e}` };
        }
        return { data, status, docRefs };
    });
}
exports.insertData = insertData;
function updateData(modelName, data) {
    return __awaiter(this, void 0, void 0, function* () {
        yield loadOpenAPISpec();
        yield (0, inferred_filters_1.generateInferredFilters)();
        const model = selectModel(modelName);
        const status = { status: 'VALID', result: '', message: '' };
        // Ensure the data contains an ID for the update
        if (!data._id) {
            return { error: "Missing '_id' field for the update operation" };
        }
        const docRef = db.collection(modelName).doc(data._id);
        try {
            // Update the document with the provided data
            yield docRef.set(data, { merge: true });
            status.result = 'Document updated successfully';
            status.message = `Document with ID ${data._id} was updated.`;
            return {
                data,
                status,
                docRefs: { [data._id]: docRef }
            };
        }
        catch (error) {
            console.error('Error updating document:', error);
            return { error: 'Failed to update the document' };
        }
    });
}
exports.updateData = updateData;
exports.insertDataFunction = functions.https.onRequest((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield loadOpenAPISpec();
        yield (0, inferred_filters_1.generateInferredFilters)();
        const { modelName, data } = req.body;
        if (!modelName || !data) {
            res.status(400).json({ error: "modelName and data are required in the request body" });
            return;
        }
        const result = yield insertData(modelName, data);
        if (isError(result)) {
            res.status(400).json({ error: result.error });
        }
        else {
            res.status(200).json({
                message: 'Data inserted successfully',
                result: result
            });
        }
    }
    catch (error) {
        console.error("Error in insertDataFunction: ", error);
        res.status(500).json({ error: "Internal server error" });
    }
}));
exports.searchDataFunction = functions.https.onRequest((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield loadOpenAPISpec();
        yield (0, inferred_filters_1.generateInferredFilters)();
        const { modelName, searchCriteria } = req.body;
        if (!modelName || !searchCriteria) {
            res.status(400).json({ error: "modelName and searchCriteria are required in the request body" });
            return;
        }
        const result = yield searchData(modelName, searchCriteria);
        res.status(200).json({
            message: 'Search completed successfully',
            result: result
        });
    }
    catch (error) {
        console.error("Error in searchDataFunction: ", error);
        res.status(500).json({ error: "Internal server error" });
    }
}));
