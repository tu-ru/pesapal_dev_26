import type { Database } from '../storage/types';

export interface ExecuteResult {
  success: boolean;
  data?: any;
  message?: string;
  error?: string;
  db?: Database;
}

export interface TableFormatOptions {
  maxWidth?: number;
  padding?: number;
  border?: boolean;
  colors?: boolean;
}
