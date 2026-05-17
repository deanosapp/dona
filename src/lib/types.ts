export type CalendarEvent = {
  id: string;
  user_id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  recurrence: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Todo = {
  id: string;
  user_id: string;
  title: string;
  reminder_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ContextNote = {
  id: string;
  search_summary: string;
  body?: string;
  created_at: string;
  updated_at: string;
};

export type ToolResult = {
  ok: boolean;
  data?: unknown;
  error?: string;
};
