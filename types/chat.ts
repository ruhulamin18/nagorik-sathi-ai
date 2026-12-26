export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
  isError?: boolean;
  failedQuery?: string;
}

export interface ChatRequestMessage {
  role: ChatRole;
  content: string;
}

export interface ChatApiRequest {
  messages: ChatRequestMessage[];
}

export interface ChatApiResponse {
  reply: string;
  model: string;
  trackedCaseNumber?: string;
}

export interface ChatApiErrorResponse {
  error: string;
  code?:
    | 'MISSING_API_KEY'
    | 'INVALID_API_KEY'
    | 'MODEL_NOT_FOUND'
    | 'RATE_LIMIT'
    | 'INVALID_REQUEST'
    | 'TIMEOUT'
    | 'UPSTREAM_ERROR';
}

export interface PublicCaseStatusSummary {
  caseNumber: string;
  title: string;
  departmentName: string;
  status: string;
  statusBn: string;
  wardId: string;
  updatedAt: string;
}
