/**
 * Common JSON schemas for PagerDuty data structures
 * Shared across multiple blocks to avoid duplication
 */
import type { JsonSchema } from "@slflows/sdk/v1";

// PagerDuty incident object schema (used by createIncident, getIncident, updateIncidentStatus)
export const pagerDutyIncidentSchema: JsonSchema = {
  type: "object",
  description: "Raw PagerDuty incident object from API response",
  properties: {
    id: {
      type: "string",
      description: "Unique identifier for the incident",
    },
    type: {
      type: "string",
      description: "Resource type (usually 'incident')",
    },
    summary: {
      type: "string",
      description: "Brief summary of the incident",
    },
    self: {
      type: "string",
      description: "API URL for this incident",
    },
    html_url: {
      type: "string",
      description: "URL to view the incident in PagerDuty",
    },
    incident_number: {
      type: "number",
      description: "Human-readable incident number",
    },
    title: {
      type: "string",
      description: "Incident title",
    },
    created_at: {
      type: "string",
      description: "When the incident was created (ISO 8601)",
    },
    updated_at: {
      type: "string",
      description: "When the incident was last updated (ISO 8601)",
    },
    status: {
      type: "string",
      description: "Current incident status",
    },
    incident_key: {
      type: "string",
      description: "Incident deduplication key",
    },
    service: {
      type: "object",
      description: "Service associated with the incident",
      properties: {
        id: { type: "string" },
        type: { type: "string" },
        summary: { type: "string" },
        self: { type: "string" },
        html_url: { type: "string" },
      },
    },
    assignments: {
      type: "array",
      description: "Current assignees of the incident",
      items: {
        type: "object",
        properties: {
          at: { type: "string", description: "Assignment timestamp" },
          assignee: {
            type: "object",
            properties: {
              id: { type: "string" },
              type: { type: "string" },
              summary: { type: "string" },
              self: { type: "string" },
              html_url: { type: "string" },
            },
          },
        },
      },
    },
    acknowledgments: {
      type: "array",
      description: "Acknowledgment history",
      items: {
        type: "object",
        properties: {
          at: { type: "string", description: "Acknowledgment timestamp" },
          acknowledger: {
            type: "object",
            properties: {
              id: { type: "string" },
              type: { type: "string" },
              summary: { type: "string" },
              self: { type: "string" },
              html_url: { type: "string" },
            },
          },
        },
      },
    },
    last_status_change_at: {
      type: "string",
      description: "When the status last changed (ISO 8601)",
    },
    last_status_change_by: {
      type: "object",
      description: "User who last changed the status",
    },
    first_trigger_log_entry: {
      type: "object",
      description: "First trigger log entry",
    },
    escalation_policy: {
      type: "object",
      description: "Escalation policy for the incident",
      properties: {
        id: { type: "string" },
        type: { type: "string" },
        summary: { type: "string" },
        self: { type: "string" },
        html_url: { type: "string" },
      },
    },
    teams: {
      type: "array",
      description: "Teams associated with the incident",
      items: { type: "object" },
    },
    pending_actions: {
      type: "array",
      description: "Pending actions on the incident",
      items: { type: "object" },
    },
    urgency: {
      type: "string",
      description: "Incident urgency level",
    },
    priority: {
      description: "Incident priority (may be null)",
    },
    resolve_reason: {
      type: "string",
      description: "Resolution reason (may be null)",
    },
    alert_counts: {
      type: "object",
      description: "Alert counts by status",
    },
    body: {
      type: "object",
      description: "Incident body/description",
    },
    is_mergeable: {
      type: "boolean",
      description: "Whether this incident can be merged",
    },
    conference_bridge: {
      description: "Conference bridge information (may be null)",
    },
  },
  required: [
    "id",
    "type",
    "summary",
    "self",
    "html_url",
    "incident_number",
    "title",
    "created_at",
    "status",
    "service",
  ],
};

// PagerDuty webhook event schema (used by incidentSubscription)
export const pagerDutyWebhookEventSchema: JsonSchema = {
  type: "object",
  description: "Raw PagerDuty webhook event data",
  properties: {
    event_type: {
      type: "string",
      description: "Type of incident event (e.g., incident.triggered)",
    },
    id: {
      type: "string",
      description: "Unique identifier for the event",
    },
    occurred_at: {
      type: "string",
      description: "When the event occurred (ISO 8601)",
    },
    resource_type: {
      type: "string",
      description: "Type of resource (usually 'incident')",
    },
    agent: {
      type: "object",
      description: "User who triggered the event",
      properties: {
        html_url: { type: "string" },
        id: { type: "string" },
        self: { type: "string" },
        summary: { type: "string" },
        type: { type: "string" },
      },
    },
    client: {
      description: "Client information (may be null)",
    },
    data: {
      type: "object",
      description: "The incident data",
      properties: {
        id: {
          type: "string",
          description: "Incident ID",
        },
        number: {
          type: "number",
          description: "Human-readable incident number",
        },
        title: {
          type: "string",
          description: "Incident title",
        },
        status: {
          type: "string",
          description: "Incident status",
        },
        urgency: {
          type: "string",
          description: "Incident urgency",
        },
        created_at: {
          type: "string",
          description: "When the incident was created (ISO 8601)",
        },
        html_url: {
          type: "string",
          description: "URL to view the incident",
        },
        incident_key: {
          type: "string",
          description: "Incident deduplication key",
        },
        type: {
          type: "string",
          description: "Resource type",
        },
        self: {
          type: "string",
          description: "API URL for this incident",
        },
        assignees: {
          type: "array",
          description: "Current assignees",
          items: {
            type: "object",
            properties: {
              html_url: { type: "string" },
              id: { type: "string" },
              self: { type: "string" },
              summary: { type: "string" },
              type: { type: "string" },
            },
          },
        },
        service: {
          type: "object",
          description: "Service associated with incident",
          properties: {
            html_url: { type: "string" },
            id: { type: "string" },
            self: { type: "string" },
            summary: { type: "string" },
            type: { type: "string" },
          },
        },
        escalation_policy: {
          type: "object",
          description: "Escalation policy",
          properties: {
            html_url: { type: "string" },
            id: { type: "string" },
            self: { type: "string" },
            summary: { type: "string" },
            type: { type: "string" },
          },
        },
        teams: {
          type: "array",
          description: "Teams associated with incident",
          items: { type: "object" },
        },
        priority: {
          description: "Incident priority (may be null)",
        },
        incident_type: {
          type: "object",
          description: "Incident type information",
          properties: {
            name: { type: "string" },
          },
        },
        resolve_reason: {
          description: "Resolution reason (may be null)",
        },
        conference_bridge: {
          description: "Conference bridge info (may be null)",
        },
      },
      required: [
        "id",
        "number",
        "title",
        "status",
        "urgency",
        "created_at",
        "html_url",
      ],
    },
  },
  required: ["event_type", "id", "occurred_at", "resource_type", "data"],
};

// PagerDuty oncall schema
export const pagerDutyOnCallSchema: JsonSchema = {
  type: "array",
  description: "Raw PagerDuty oncall data from API response",
  items: {
    type: "object",
    properties: {
      user: {
        type: "object",
        description: "User currently on call",
        properties: {
          id: { type: "string" },
          type: { type: "string" },
          summary: { type: "string" },
          self: { type: "string" },
          html_url: { type: "string" },
          name: { type: "string" },
          email: { type: "string" },
        },
      },
      schedule: {
        type: "object",
        description: "Schedule information",
        properties: {
          id: { type: "string" },
          type: { type: "string" },
          summary: { type: "string" },
          self: { type: "string" },
          html_url: { type: "string" },
        },
      },
      escalation_policy: {
        type: "object",
        description: "Escalation policy",
        properties: {
          id: { type: "string" },
          type: { type: "string" },
          summary: { type: "string" },
          self: { type: "string" },
          html_url: { type: "string" },
        },
      },
      escalation_level: {
        type: "number",
        description: "Level in escalation policy",
      },
      start: {
        type: "string",
        description: "Start time of on-call period",
      },
      end: {
        type: "string",
        description: "End time of on-call period",
      },
    },
    required: ["user", "escalation_level"],
  },
};

// PagerDuty note schema
export const pagerDutyNoteSchema: JsonSchema = {
  type: "object",
  description: "Raw PagerDuty note object from API response",
  properties: {
    id: { type: "string", description: "Note ID" },
    type: { type: "string", description: "Resource type" },
    summary: { type: "string", description: "Note summary" },
    self: { type: "string", description: "API URL" },
    html_url: { type: "string", description: "Note URL in PagerDuty" },
    created_at: { type: "string", description: "Creation timestamp" },
    content: { type: "string", description: "Note content" },
    user: {
      type: "object",
      description: "User who created the note",
      properties: {
        id: { type: "string" },
        type: { type: "string" },
        summary: { type: "string" },
        self: { type: "string" },
        html_url: { type: "string" },
      },
    },
  },
  required: ["id", "type", "summary", "self", "created_at", "content"],
};

// PagerDuty incidents list schema
export const pagerDutyIncidentsListSchema: JsonSchema = {
  type: "array",
  description: "Array of PagerDuty incident objects",
  items: pagerDutyIncidentSchema,
};
