import { VertexAI } from '@google-cloud/vertexai';

const vertex_ai = new VertexAI({ project: 'knex-client24', location: 'us-central1' });
const model = 'gemini-1.5-pro-001';
const generativeModel = vertex_ai.preview.getGenerativeModel({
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

export async function generateContent(image: { inlineData: { mimeType: string; data: string } }): Promise<any> {
  const text1_1 = {
    text: `please provide details of this car in this JSON format:
{
  "year": number,
  "manufacturer": "string",
  "color": "string",
  "plate": "string"
}`,
  };

  const message = [
    { inlineData: image.inlineData },
    { text: text1_1.text },
  ];

  const streamResult = await chat.sendMessageStream(message as (string | { text: string })[]);

  // Ensure response and candidates exist before accessing
  const responseContent = (await streamResult.response).candidates?.[0]?.content;

    return responseContent;
}