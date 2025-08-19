import { AppBlock, events } from "@slflows/sdk/v1";
import { addIncidentNote as addIncidentNoteApi } from "../utils/pagerDutyClient";
import { pagerDutyNoteSchema } from "../utils/schemas";

export const addIncidentNote: AppBlock = {
  name: "Add Incident Note",
  description: "Adds a note to an existing PagerDuty incident",
  category: "Incident Management",

  inputs: {
    default: {
      config: {
        incidentId: {
          name: "Incident ID",
          description: "The PagerDuty incident ID to add a note to",
          type: "string",
          required: true,
        },
        note: {
          name: "Note Content",
          description: "The content of the note to add",
          type: "string",
          required: true,
        },
        fromEmail: {
          name: "From Email",
          description:
            "Email address of the user adding the note (for audit trail)",
          type: "string",
          required: true,
        },
      },
      async onEvent(input) {
        const { apiKey } = input.app.config;
        const { incidentId, note, fromEmail } = input.event.inputConfig;

        if (!apiKey) {
          throw new Error("PagerDuty API key not configured");
        }

        const createdNote = await addIncidentNoteApi(
          incidentId as string,
          note as string,
          fromEmail as string,
          apiKey as string,
        );

        // Emit the raw PagerDuty API response
        await events.emit(createdNote);
      },
    },
  },

  outputs: {
    default: {
      name: "Note Added",
      description:
        "Emitted when the note has been successfully added to the incident",
      default: true,
      possiblePrimaryParents: ["default"],
      type: pagerDutyNoteSchema,
    },
  },
};
