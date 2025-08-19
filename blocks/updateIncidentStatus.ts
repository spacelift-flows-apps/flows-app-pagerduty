import { AppBlock, events } from "@slflows/sdk/v1";
import {
  updateIncidentStatus as updateIncidentStatusApi,
  reassignIncident,
} from "../utils/pagerDutyClient";
import { pagerDutyIncidentSchema } from "../utils/schemas";

export const updateIncidentStatus: AppBlock = {
  name: "Update Incident Status",
  description:
    "Updates the status of an existing PagerDuty incident (acknowledge, resolve, or reassign)",
  category: "Incident Management",

  inputs: {
    default: {
      config: {
        incidentId: {
          name: "Incident ID",
          description: "The PagerDuty incident ID to update",
          type: "string",
          required: true,
        },
        status: {
          name: "Status Action",
          description: "Action to perform on the incident",
          type: {
            type: "string",
            enum: ["acknowledged", "resolved", "reassigned"],
          },
          required: true,
        },
        assigneeEmail: {
          name: "Assignee Email",
          description:
            "Email of user to reassign to (required when status is 'reassigned')",
          type: "string",
          required: false,
        },
        resolution: {
          name: "Resolution Notes",
          description: "Resolution notes when resolving the incident",
          type: "string",
          required: false,
        },
        fromEmail: {
          name: "From Email",
          description:
            "Email address of the user performing the action (for audit trail)",
          type: "string",
          required: true,
        },
      },
      async onEvent(input) {
        const { apiKey } = input.app.config;
        const { incidentId, status, assigneeEmail, resolution, fromEmail } =
          input.event.inputConfig;

        if (!apiKey) {
          throw new Error("PagerDuty API key not configured");
        }

        // Validate required fields based on status
        if (status === "reassigned" && !assigneeEmail) {
          throw new Error(
            "assigneeEmail is required when status is 'reassigned'",
          );
        }

        let updatedIncident;

        if (status === "reassigned") {
          updatedIncident = await reassignIncident(
            incidentId as string,
            assigneeEmail as string,
            fromEmail as string,
            apiKey as string,
          );
        } else {
          updatedIncident = await updateIncidentStatusApi(
            incidentId as string,
            status as "acknowledged" | "resolved",
            fromEmail as string,
            apiKey as string,
            resolution as string | undefined,
          );
        }

        // Emit the raw PagerDuty API response
        await events.emit(updatedIncident);
      },
    },
  },

  outputs: {
    default: {
      name: "Incident Status Updated",
      description:
        "Emitted when the incident status has been successfully updated",
      default: true,
      possiblePrimaryParents: ["default"],
      type: pagerDutyIncidentSchema,
    },
  },
};
