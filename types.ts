export enum MessageRole {
  USER = 'user',
  MODEL = 'model'
}

export interface ChatMessage {
  role: MessageRole;
  text: string;
  dotCode?: string; // Optional: If the model generated a diagram in this turn
  timestamp: number;
}

export interface GraphResponse {
  explanation: string;
  dotCode: string;
}

// Schema for Gemini structured output
export interface GeminiFlowchartResponse {
  explanation: string;
  dotCode: string;
}