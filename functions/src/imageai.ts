import {VertexAI} from "@google-cloud/vertexai";
import {startTrace, log, LogLevel} from "./logging";

const vertexAi = new VertexAI({project: "knex-client24", location: "us-central1"});
const model = "gemini-1.5-pro-001";
const generativeModel = vertexAi.preview.getGenerativeModel({
  model: model,
  generationConfig: {
    maxOutputTokens: 8192,
    temperature: 0.8,
    topP: 0.95,
  },
  safetySettings: [
  ],
});

const chat = generativeModel.startChat({});

/**
 * Generates content from an image.
 * @param {{ inlineData: { mimeType: string; data: string } }} image The image
 * @return {Promise<any>} The generated content.
 */
export async function generateContent(
  image: { inlineData: { mimeType: string; data: string } }
): Promise<any> {
  const trace = startTrace("generateContent");
  try {
    const text11 = {
      text: `please provide details of this car in this JSON format:
{
  "year": number,
  "manufacturer": "string",
  "color": "string",
  "plate": "string"
}`,
    };

    const message = [
      {inlineData: image.inlineData},
      {text: text11.text},
    ];

    trace.push("Sending message to generative model");
    const streamResult = await chat.sendMessageStream(
      message as (string | { text: string })[]
    );
    trace.push("Received response from generative model");

    const responseContent = (await streamResult.response).candidates?.[0]?.content;
    trace.push("Extracted content from response", {responseContent});

    return responseContent;
  } catch (error: any) {
    log(LogLevel.ERROR, "Error generating content from image:", error, {trace: trace.getStack()});
    throw error;
  }
}
