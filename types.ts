export enum AssistantState {
  IDLE = 'IDLE',
  LISTENING = 'LISTENING',
  THINKING = 'THINKING',
  SPEAKING = 'SPEAKING',
  ERROR = 'ERROR'
}

export interface WebAppFile {
  id: string;
  name: string;
  html: string;
  css: string;
  js: string;
  createdAt: number;
}

export interface GeneratedImage {
  id: string;
  prompt: string;
  base64: string;
  createdAt: number;
}

export interface GeneratedVideo {
  id: string;
  prompt: string;
  uri: string;
  createdAt: number;
}

export interface ExecutionLog {
  id: string;
  command: string;
  status: 'pending' | 'success' | 'error';
  timestamp: number;
}

export interface VisualizerProps {
  state: AssistantState;
  audioActive: boolean;
}