export interface Message {
  id: number;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  artifact_type: 'html' | 'markdown' | null;
  artifact_content: string | null;
  created_at: string;
}

export interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  messages?: Message[];
}

export interface ProviderStatus {
  provider: string;
  available: boolean;
  error_message: string | null;
}
