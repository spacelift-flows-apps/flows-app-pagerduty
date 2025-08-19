import { AppBlock, events } from "@slflows/sdk/v1";
import { getIncident as getIncidentApi } from "../utils/pagerDutyClient";
import { pagerDutyIncidentSchema } from "../utils/schemas";

export const getIncident: AppBlock = {
  name: "Get Incident",
  description:
    "Retrieves detailed information about a specific PagerDuty incident",
  category: "Query",

  inputs: {
    default: {
      config: {
        incidentId: {
          name: "Incident ID",
          description: "The PagerDuty incident ID to retrieve",
          type: "string",
          required: true,
        },
      },
      async onEvent(input) {
        const { apiKey } = input.app.config;
        const { incidentId } = input.event.inputConfig;

        if (!apiKey) {
          throw new Error("PagerDuty API key not configured");
        }

        const incident = await getIncidentApi(
          incidentId as string,
          apiKey as string,
        );

        // Emit the raw PagerDuty API response
        await events.emit(incident);
      },
    },
  },

  outputs: {
    default: {
      name: "Incident Details",
      description: "Complete incident information from PagerDuty API",
      default: true,
      possiblePrimaryParents: ["default"],
      type: pagerDutyIncidentSchema,
    },
  },
};
