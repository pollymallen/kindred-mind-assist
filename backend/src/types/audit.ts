// Action types
export type EmailAction =
  | 'reply'
  | 'forward'
  | 'label'
  | 'calendar'
  | 'task'
  | 'skip';

export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type PatternType = 'sender' | 'subject' | 'combined';

// Action metadata interfaces
export interface ReplyMetadata {
  draft: string;
  tone?: 'professional' | 'friendly';
}

export interface ForwardMetadata {
  to: string[];
  note?: string;
}

export interface LabelMetadata {
  labels: string[];
  removeFromInbox?: boolean;
}

export interface CalendarMetadata {
  title: string;
  startTime: string;
  endTime: string;
  location?: string;
  description?: string;
}

export interface TaskMetadata {
  title: string;
  description?: string;
  dueDate?: string;
  project?: string;
  taskManager: 'asana' | 'todoist' | 'none';
}

export type ActionMetadata =
  | ReplyMetadata
  | ForwardMetadata
  | LabelMetadata
  | CalendarMetadata
  | TaskMetadata
  | null;

// AI action recommendation
export interface ActionRecommendation {
  action: EmailAction;
  confidence: ConfidenceLevel;
  reason: string;
  metadata?: ActionMetadata;

  // Additional AI suggestions
  priority?: 'high' | 'medium' | 'low';
  suggestedLabels?: string[];
}

// Audit log entry
export interface ActionAuditLog {
  id: number;
  userId: number;

  // Email details
  emailId: string;
  emailThreadId?: string;
  emailFrom: string;
  emailSubject: string;
  emailSnippet?: string;

  // AI recommendation
  aiAction: EmailAction;
  aiConfidence: ConfidenceLevel;
  aiReason?: string;
  aiMetadata?: ActionMetadata;

  // Actual action taken
  actualAction: EmailAction;
  actualMetadata?: ActionMetadata;

  // User interaction
  userOverrode: boolean;
  userFeedback?: string;

  // Execution tracking
  executedAt: string;
  undonoAt?: string;
  undoMetadata?: any;

  createdAt: string;
}

// User action pattern
export interface UserActionPattern {
  id: number;
  userId: number;

  // Pattern matching
  patternType: PatternType;
  patternValue: string;

  // Action to take
  action: EmailAction;
  actionConfig?: ActionMetadata;

  // Learning data
  autoExecute: boolean;
  confirmationCount: number;
  lastConfirmedAt?: string;

  createdAt: string;
  updatedAt: string;
}

// Request/response types for API
export interface CreateAuditLogRequest {
  emailId: string;
  emailThreadId?: string;
  emailFrom: string;
  emailSubject: string;
  emailSnippet?: string;
  aiRecommendation: ActionRecommendation;
  actualAction: EmailAction;
  actualMetadata?: ActionMetadata;
  userOverrode: boolean;
  userFeedback?: string;
}

export interface CreatePatternRequest {
  patternType: PatternType;
  patternValue: string;
  action: EmailAction;
  actionConfig?: ActionMetadata;
  autoExecute?: boolean;
}
