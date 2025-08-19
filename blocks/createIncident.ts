import { AppBlock, events } from "@slflows/sdk/v1";
import { createIncident as createIncidentApi } from "../utils/pagerDutyClient";
import { pagerDutyIncidentSchema } from "../utils/schemas";

export const createIncident: AppBlock = {
  name: "Create Incident",
  description: "Creates a new PagerDuty incident",
  category: "Incident Management",

  inputs: {
    default: {
      config: {
        serviceId: {
          name: "Service ID",
          description: "The PagerDuty service ID to create the incident for",
          type: "string",
          required: true,
        },
        title: {
          name: "Incident Title",
          description: "Title/summary of the incident",
          type: "string",
          required: true,
        },
        description: {
          name: "Description",
          description: "Detailed description of the incident",
          type: "string",
          required: false,
        },
        urgency: {
          name: "Urgency",
          description: "Incident urgency level",
          type: {
            type: "string",
            enum: ["high", "low"],
          },
          required: false,
        },
        escalationPolicyId: {
          name: "Escalation Policy ID",
          description: "Override the service's default escalation policy",
          type: "string",
          required: false,
        },
        assignments: {
          name: "Assign to Users",
          description: "Array of user emails to assign the incident to",
          type: {
            type: "array",
            items: {
              type: "string",
            },
          },
          required: false,
        },
        fromEmail: {
          name: "From Email",
          description:
            "Email address of the user creating the incident (for audit trail)",
          type: "string",
          required: true,
        },
      },
      async onEvent(input) {
        const { apiKey } = input.app.config;
        const {
          serviceId,
          title,
          description,
          urgency,
          escalationPolicyId,
          assignments,
          fromEmail,
        } = input.event.inputConfig;

        if (!apiKey) {
          throw new Error("PagerDuty API key not configured");
        }

        const incidentData = {
          serviceId: serviceId as string,
          title: title as string,
          description: description as string | undefined,
          urgency: urgency as "high" | "low" | undefined,
          escalationPolicyId: escalationPolicyId as string | undefined,
          assignments: assignments as string[] | undefined,
        };

        const createdIncident = await createIncidentApi(
          incidentData,
          fromEmail as string,
          apiKey as string,
        );

        // Emit the raw PagerDuty API response
        await events.emit(createdIncident);
      },
    },
  },

  outputs: {
    default: {
      name: "Incident Created",
      description: "Emitted when the incident has been successfully created",
      default: true,
      possiblePrimaryParents: ["default"],
      type: pagerDutyIncidentSchema,
    },
  },
};
