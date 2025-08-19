import { AppBlock, events } from "@slflows/sdk/v1";
import { listIncidents as listIncidentsApi } from "../utils/pagerDutyClient";
import { pagerDutyIncidentsListSchema } from "../utils/schemas";

export const listIncidents: AppBlock = {
  name: "List Incidents",
  description: "Lists PagerDuty incidents with optional filters",
  category: "Query",

  inputs: {
    default: {
      config: {
        serviceIds: {
          name: "Service IDs",
          description: "Filter by specific service IDs",
          type: {
            type: "array",
            items: {
              type: "string",
            },
          },
          required: false,
        },
        statuses: {
          name: "Statuses",
          description: "Filter by incident statuses",
          type: {
            type: "array",
            items: {
              type: "string",
              enum: ["triggered", "acknowledged", "resolved"],
            },
          },
          required: false,
        },
        urgencies: {
          name: "Urgencies",
          description: "Filter by urgency levels",
          type: {
            type: "array",
            items: {
              type: "string",
              enum: ["high", "low"],
            },
          },
          required: false,
        },
        since: {
          name: "Since",
          description:
            "List incidents created after this date (ISO 8601 format)",
          type: "string",
          required: false,
        },
        until: {
          name: "Until",
          description:
            "List incidents created before this date (ISO 8601 format)",
          type: "string",
          required: false,
        },
        limit: {
          name: "Limit",
          description:
            "Maximum number of incidents to return (default: 25, max: 100)",
          type: "number",
          required: false,
          default: 25,
        },
      },
      async onEvent(input) {
        const { apiKey } = input.app.config;
        const { serviceIds, statuses, urgencies, since, until, limit } =
          input.event.inputConfig;

        if (!apiKey) {
          throw new Error("PagerDuty API key not configured");
        }

        const filters = {
          serviceIds: serviceIds as string[] | undefined,
          statuses: statuses as string[] | undefined,
          urgencies: urgencies as string[] | undefined,
          since: since as string | undefined,
          until: until as string | undefined,
          limit: (limit as number | undefined) || 25,
        };

        const incidents = await listIncidentsApi(filters, apiKey as string);

        // Emit the raw PagerDuty API response (array of incidents)
        await events.emit(incidents);
      },
    },
  },

  outputs: {
    default: {
      name: "Incidents List",
      description: "List of incidents matching the specified filters",
      default: true,
      possiblePrimaryParents: ["default"],
      type: pagerDutyIncidentsListSchema,
    },
  },
};
