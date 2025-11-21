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
exports.api = void 0;
const storage_1 = require("@google-cloud/storage");
const url_1 = require("url");
const functions = __importStar(require("firebase-functions"));
const insert_1 = require("./insert");
function readFileContent(fileName) {
    return __awaiter(this, void 0, void 0, function* () {
        const storage = new storage_1.Storage();
        const bucketName = 'knex-client24.appspot.com';
        const file = storage.bucket(bucketName).file(fileName);
        try {
            const [exists] = yield file.exists();
            if (!exists) {
                return { error: `File ${fileName} not found` };
            }
            const [content] = yield file.download();
            return { file_content: content.toString('utf-8') };
        }
        catch (error) {
            return { error: `Error reading file content: ${error.toString()}` };
        }
    });
}
const htmlServerImplementation = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    const method = req.method || '';
    let contentType = 'text/html';
    let responseHtml = '';
    const headers = req.headers;
    const url = new URL(req.url || '', 'https://' + req.headers.host);
    const query = req.query;
    const parsedUrl = (0, url_1.parse)(req.url || '', true);
    const segments = ((_a = parsedUrl.pathname) === null || _a === void 0 ? void 0 : _a.split('/')) || [];
    const endpoint = segments[1] || '';
    let name = ((_b = parsedUrl.pathname) === null || _b === void 0 ? void 0 : _b.substring(parsedUrl.pathname.indexOf(segments[2] || ''))) || '';
    let content;
    if (method === 'POST') {
        content = req.body;
    }
    else if (method === 'GET') {
        content = query;
    }
    const { modelName, searchCriteria, data, location, id, status } = content; // Destructure with optional types
    if ((!modelName || !data) && endpoint != 'html') {
        res.status(400).json({ error: "modelName and data are required for this operation" });
        return;
    }
    if (endpoint === 'html') {
        if (!name.length) {
            name = "index.html";
        }
        contentType = "text/html";
        if (name.endsWith(".png"))
            contentType = "image/png";
        if (name.endsWith(".jpg"))
            contentType = "image/jpeg";
        if (name.endsWith(".gif"))
            contentType = "image/gif";
        if (name.endsWith(".css"))
            contentType = "text/css";
        if (name.endsWith(".js"))
            contentType = "application/javascript";
        try {
            const response = yield readFileContent(name);
            if ('file_content' in response) {
                responseHtml = response.file_content;
                res.status(200).contentType(contentType).send(responseHtml);
            }
            else {
                res.status(404).json(response);
            }
        }
        catch (err) {
            res.status(500).json({ error: err.toString() });
        }
    }
    else {
        let resp;
        let statusCode = 200;
        const errorCode = 400;
        if (content) {
            if (endpoint === 'insert') {
                resp = yield (0, insert_1.insertData)(modelName, data);
            }
            else if (endpoint === 'search') {
                resp = yield (0, insert_1.searchData)(modelName, searchCriteria);
            }
            else if (endpoint === 'update') {
                resp = yield (0, insert_1.updateData)(modelName, data);
            }
            else if (endpoint === 'setTicketStatus') {
                if (!id || !location) {
                    resp = { error: "ID and location are required for SetCarLocation" };
                    statusCode = errorCode;
                }
                else {
                    const ticketData = yield (0, insert_1.searchData)('Ticket', { id: id });
                    if (ticketData.length === 0) {
                        resp = { error: "Vehicle not found" };
                        statusCode = errorCode;
                    }
                    else {
                        const updatedData = Object.assign(Object.assign({}, ticketData[0]), { status: status });
                        resp = yield (0, insert_1.updateData)('vehicledata', updatedData);
                    }
                }
            }
            else if (endpoint === 'SetCarLocation') {
                if (!id || !location) {
                    resp = { error: "ID and location are required for SetCarLocation" };
                    statusCode = errorCode;
                }
                else {
                    const vehicleData = yield (0, insert_1.searchData)('VehicleData', { id: id });
                    if (vehicleData.length === 0) {
                        resp = { error: "Vehicle not found" };
                        statusCode = errorCode;
                    }
                    else {
                        const updatedData = Object.assign(Object.assign({}, vehicleData[0]), { location: location });
                        resp = yield (0, insert_1.updateData)('VehicleData', updatedData);
                    }
                }
            }
            else {
                resp = { error: "Unknown endpoint" };
                statusCode = errorCode;
            }
        }
        else {
            resp = { error: "No Data" };
            statusCode = errorCode;
        }
        if ((0, insert_1.isError)(resp)) {
            statusCode = errorCode;
        }
        res.status(statusCode).json(resp);
    }
});
exports.api = functions.https.onRequest(htmlServerImplementation);
