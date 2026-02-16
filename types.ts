
export interface RecognitionResult {
  label: string;
  confidence: number;
  type: 'alphabet' | 'number' | 'unknown';
  timestamp: number;
}

export interface HistoryItem {
  id: string;
  text: string;
  timestamp: number;
}

export type ViewMode = 'demo' | 'architecture' | 'learning';

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
