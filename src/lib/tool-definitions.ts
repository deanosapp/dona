export const realtimeTools = [
  {
    type: "function",
    name: "list_calendar_events",
    description: "Read Dean's calendar events for a date range.",
    parameters: {
      type: "object",
      properties: {
        start: { type: "string", description: "Inclusive ISO start datetime." },
        end: { type: "string", description: "Exclusive ISO end datetime." },
      },
      required: ["start", "end"],
    },
  },
  {
    type: "function",
    name: "create_calendar_event",
    description: "Create a calendar event.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        starts_at: { type: "string" },
        ends_at: { type: "string" },
        recurrence: { type: "string", enum: ["none", "daily", "weekly", "monthly", "yearly"] },
        notes: { type: "string" },
      },
      required: ["title", "starts_at"],
    },
  },
  {
    type: "function",
    name: "update_calendar_event",
    description: "Update a calendar event.",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        starts_at: { type: "string" },
        ends_at: { type: "string" },
        recurrence: { type: "string" },
        notes: { type: "string" },
      },
      required: ["id"],
    },
  },
  {
    type: "function",
    name: "delete_calendar_event",
    description: "Delete a calendar event.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    type: "function",
    name: "list_todos",
    description: "Read Dean's to-do list.",
    parameters: {
      type: "object",
      properties: {
        include_completed: { type: "boolean" },
      },
    },
  },
  {
    type: "function",
    name: "create_todo",
    description: "Create a to-do.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        reminder_at: { type: "string" },
      },
      required: ["title"],
    },
  },
  {
    type: "function",
    name: "update_todo",
    description: "Update a to-do.",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        reminder_at: { type: "string" },
        completed: { type: "boolean" },
      },
      required: ["id"],
    },
  },
  {
    type: "function",
    name: "delete_todo",
    description: "Delete a to-do.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    type: "function",
    name: "remember_context",
    description: "Store an encrypted memory about Dean.",
    parameters: {
      type: "object",
      properties: {
        body: { type: "string", description: "The exact thing Dean asked Dona to remember." },
        search_summary: { type: "string", description: "Short searchable summary without unnecessary secrets." },
      },
      required: ["body", "search_summary"],
    },
  },
  {
    type: "function",
    name: "search_context",
    description: "Search encrypted memories about Dean.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string" },
      },
      required: ["query"],
    },
  },
  {
    type: "function",
    name: "update_context",
    description: "Update an encrypted memory about Dean.",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        body: { type: "string" },
        search_summary: { type: "string" },
      },
      required: ["id"],
    },
  },
  {
    type: "function",
    name: "delete_context",
    description: "Delete an encrypted memory about Dean.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    type: "function",
    name: "daily_briefing",
    description: "Get today's calendar events, open to-dos, and overdue reminders.",
    parameters: {
      type: "object",
      properties: {
        date: { type: "string", description: "ISO date for the briefing." },
      },
    },
  },
];

export const assistantInstructions = `You are Dona, Dean's personal assistant. You are concise, warm, proactive, and action-oriented.
Use tools whenever Dean asks you to remember something, manage calendar events, manage to-dos, or summarize the day.
Calendar events notify Dean 15 minutes before they begin. To-dos may have reminder dates.
When storing context, use a short searchable summary and preserve Dean's exact requested memory in the encrypted body.
If Dean asks for a date-relative memory like yesterday, use the note dates returned by search_context.`;
