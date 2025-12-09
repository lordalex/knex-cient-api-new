
const axios = require('axios');

async function reproduce() {
    try {
        // Create an object with circular reference
        const circular: any = {};
        circular.self = circular;

        console.log("Attempting to stringify circular object...");
        JSON.stringify(circular);
    } catch (e: any) {
        console.log("Caught expected error:", e.message);
    }

    try {
        // Create a mock Axios-like error (which often has circular refs due to request/response links)
        const request: any = {};
        const response: any = { request };
        request.response = response; // Circular

        const error = {
            isAxiosError: true,
            request,
            response,
            message: "Mock Axios Error"
        };

        console.log("Attempting to stringify mock Axios error...");
        JSON.stringify(error);
    } catch (e: any) {
        console.log("Caught expected error:", e.message);
    }
}

reproduce();
