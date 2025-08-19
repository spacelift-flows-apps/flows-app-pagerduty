import { AppBlock, events } from "@slflows/sdk/v1";
import { getOnCallUsers } from "../utils/pagerDutyClient";
import { pagerDutyOnCallSchema } from "../utils/schemas";

export const getOnCall: AppBlock = {
  name: "Get On-Call Users",
  description:
    "Gets current on-call user(s) for an escalation policy or schedule",
  category: "Query",

  inputs: {
    default: {
      config: {
        escalationPolicyId: {
          name: "Escalation Policy ID",
          description: "The escalation policy ID to get on-call users for",
          type: "string",
          required: false,
        },
        scheduleId: {
          name: "Schedule ID",
          description:
            "The schedule ID to get on-call users for (provide either this or escalationPolicyId)",
          type: "string",
          required: false,
        },
      },
      async onEvent(input) {
        const { apiKey } = input.app.config;
        const { escalationPolicyId, scheduleId } = input.event.inputConfig;

        if (!apiKey) {
          throw new Error("PagerDuty API key not configured");
        }

        if (!escalationPolicyId && !scheduleId) {
          throw new Error(
            "Either escalationPolicyId or scheduleId must be provided",
          );
        }

        const onCallData = await getOnCallUsers(
          apiKey as string,
          escalationPolicyId as string | undefined,
          scheduleId as string | undefined,
        );

        // Emit the raw PagerDuty API response (array of on-call objects)
        await events.emit(onCallData);
      },
    },
  },

  outputs: {
    default: {
      name: "On-Call Users",
      description:
        "Current on-call users with their contact information and schedules",
      default: true,
      possiblePrimaryParents: ["default"],
      type: pagerDutyOnCallSchema,
    },
  },
};
