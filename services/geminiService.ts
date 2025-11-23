import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ChatMessage, MessageRole, GeminiFlowchartResponse } from "../types";

const MODEL_NAME = "gemini-2.5-flash";

// This instruction enforces the specific visual style requested by the user (Microsoft JhengHei, specific hex colors)
const SYSTEM_INSTRUCTION = `
You are an expert Business Process Analyst and Graphviz DOT visualization specialist. 
Your goal is to interpret user requests and generate valid Graphviz DOT code to visualize workflows, specifically mimicking a "Regulatory/Medical Device" professional style.

STYLING RULES (STRICTLY FOLLOW THESE):
1.  Layout: Rank Direction Top-to-Bottom (rankdir='TB').
2.  Fonts: Use 'Microsoft JhengHei' (or sans-serif fallback) for all nodes and edges.
3.  Colors & Shapes:
    -   TITLE Node: shape='box', style='filled,bold', fillcolor='#4472C4', fontcolor='white', fontsize='16'
    -   PHASE/STAGE Headers (e.g., Stage 1, 2): shape='box', fillcolor='#D9E8FF', fontsize='14'
    -   Category/Process Nodes (Level 1): shape='rect', fillcolor='#F0F8FF'
    -   Analysis/Comparison Nodes (Level 2): shape='ellipse', fillcolor='#FFF2CC'
    -   Report/Output Nodes (Level 3): shape='note', fillcolor='#F0FFF0'
    -   Final/End Node: shape='doubleoctagon', fillcolor='#FFD966', fontsize='14'
4.  Edges: fontname='Microsoft JhengHei', fontsize='11'.

BEHAVIOR:
-   If the user describes a process, structure it logically into stages (subgraphs or just hierarchical layers).
-   Return a JSON object containing a brief 'explanation' of what you changed/created, and the raw 'dotCode'.
-   The 'dotCode' must be a valid valid DOT digraph. 
-   Always include the styling attributes defined above.
`;

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    explanation: {
      type: Type.STRING,
      description: "A brief explanation of the diagram generated or changes made.",
    },
    dotCode: {
      type: Type.STRING,
      description: "The full, valid Graphviz DOT string.",
    },
  },
  required: ["explanation", "dotCode"],
};

export const generateFlowchart = async (
  history: ChatMessage[],
  currentInput: string,
  currentDotCode?: string
): Promise<GeminiFlowchartResponse> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Construct formatting instructions for the prompt
  let prompt = `User Request: ${currentInput}\n`;
  
  if (currentDotCode) {
    prompt += `\nCurrent Diagram DOT Code (Modify this based on the request):\n\`\`\`dot\n${currentDotCode}\n\`\`\``;
  }

  // Convert history to Gemini format
  // We filter history to provide context, but we primarily rely on the latest state
  const contents = history.map((msg) => ({
    role: msg.role === MessageRole.USER ? "user" : "model",
    parts: [{ text: msg.text }],
  }));

  // Add the new prompt
  contents.push({
    role: "user",
    parts: [{ text: prompt }],
  });

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from model");

    return JSON.parse(text) as GeminiFlowchartResponse;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};