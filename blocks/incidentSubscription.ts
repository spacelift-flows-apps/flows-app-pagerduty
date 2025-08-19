import { AppBlock, events, kv, http } from "@slflows/sdk/v1";
import {
  createWebhookSubscription,
  deleteWebhookSubscription,
  getWebhookSubscription,
} from "../utils/pagerDutyClient";
import { pagerDutyWebhookEventSchema } from "../utils/schemas";

export const incidentSubscription: AppBlock = {
  name: "Incident Subscription",
  description:
    "Creates a webhook subscription for a PagerDuty service to receive incident notifications",
  category: "Subscriptions",

  config: {
    serviceId: {
      name: "Service ID",
      description: "The PagerDuty service ID to monitor for incidents",
      type: "string",
      required: true,
    },
    urgencies: {
      name: "Urgencies Filter",
      description:
        "Filter by incident urgency levels (if empty, all urgencies are included)",
      type: {
        type: "array",
        items: {
          type: "string",
          enum: ["high", "low"],
        },
      },
      required: false,
    },
    statuses: {
      name: "Statuses Filter",
      description:
        "Filter by incident statuses (if empty, all statuses are included)",
      type: {
        type: "array",
        items: {
          type: "string",
          enum: ["triggered", "acknowledged", "resolved"],
        },
      },
      required: false,
    },
  },

  signals: {
    webhookUrl: {
      name: "Webhook URL",
      description: "The URL where PagerDuty sends webhook notifications",
    },
    subscriptionId: {
      name: "Subscription ID",
      description: "The ID of the webhook subscription",
    },
  },

  async onSync(input) {
    const { apiKey } = input.app.config;
    const { serviceId } = input.block.config;

    if (!apiKey) {
      return {
        newStatus: "failed",
        customStatusDescription: "PagerDuty API key not configured",
      };
    }

    try {
      // Check if webhook subscription already exists
      const storedSubscriptionId = await kv.block.get("subscriptionId");

      if (!storedSubscriptionId?.value) {
        // Create new webhook subscription
        console.log(`Creating webhook subscription for service ${serviceId}`);

        const webhookUrl = input.block.http?.url;
        if (!webhookUrl) {
          return {
            newStatus: "failed",
            customStatusDescription: "Block HTTP URL not available",
          };
        }

        // Generate and store webhook secret
        const webhookSecret = generateWebhookSecret();
        await kv.block.set({
          key: "webhookSecret",
          value: webhookSecret,
        });

        const webhookSubscription = await createWebhookSubscription(
          serviceId as string,
          webhookUrl,
          webhookSecret,
          apiKey as string,
        );

        // Store the subscription ID
        await kv.block.set({
          key: "subscriptionId",
          value: webhookSubscription.id,
        });

        return {
          newStatus: "in_progress",
          customStatusDescription:
            "Webhook subscription created, verifying setup",
          nextScheduleDelay: 5, // Check again in 5 seconds
          signalUpdates: {
            webhookUrl: webhookUrl,
            subscriptionId: webhookSubscription.id,
          },
        };
      }

      // Verify existing webhook subscription is still active
      try {
        const subscription = await getWebhookSubscription(
          storedSubscriptionId.value,
          apiKey as string,
        );

        if (subscription.active) {
          return {
            newStatus: "ready",
            signalUpdates: {
              webhookUrl: input.block.http?.url || null,
              subscriptionId: storedSubscriptionId.value,
            },
          };
        } else {
          return {
            newStatus: "failed",
            customStatusDescription: "Webhook subscription is inactive",
          };
        }
      } catch (error: any) {
        console.error("Error verifying webhook subscription:", error.message);
        return {
          newStatus: "failed",
          customStatusDescription: "Verifying webhook subscription failed",
        };
      }
    } catch (error: any) {
      console.error("Error in incident subscription sync:", error.message);
      return {
        newStatus: "failed",
        customStatusDescription: `Webhook setup failed`,
      };
    }
  },

  async onDrain(input) {
    const { apiKey } = input.app.config;

    if (!apiKey) {
      // If no API key, just clean up local state
      await kv.block.delete(["subscriptionId", "webhookSecret"]);
      return {
        newStatus: "drained",
        signalUpdates: {
          webhookUrl: null,
          subscriptionId: null,
        },
      };
    }

    try {
      const storedSubscriptionId = await kv.block.get("subscriptionId");

      if (storedSubscriptionId?.value) {
        // Delete the webhook subscription
        await deleteWebhookSubscription(
          storedSubscriptionId.value,
          apiKey as string,
        );
      }

      // Clean up local storage
      await kv.block.delete(["subscriptionId", "webhookSecret"]);

      return {
        newStatus: "drained",
        signalUpdates: {
          webhookUrl: null,
          subscriptionId: null,
        },
      };
    } catch (error: any) {
      console.error("Error draining incident subscription:", error.message);
      return {
        newStatus: "draining_failed",
        customStatusDescription: `Cleanup failed`,
      };
    }
  },

  http: {
    async onRequest(input) {
      try {
        const { request } = input;

        // Validate webhook secret for security
        const authHeader = request.headers["Authorization"];
        const storedSecret = await kv.block.get("webhookSecret");

        if (!authHeader || !storedSecret?.value) {
          await http.respond(request.requestId, {
            statusCode: 401,
            body: { error: "Missing authentication" },
          });
          return;
        }

        // Extract Bearer token
        const expectedToken = `Bearer ${storedSecret.value}`;
        if (authHeader !== expectedToken) {
          await http.respond(request.requestId, {
            statusCode: 401,
            body: { error: "Invalid webhook authentication" },
          });
          return;
        }

        console.log("Received webhook request:", JSON.stringify(request.body));

        // Parse webhook payload from PagerDuty
        const webhookPayload = request.body;

        // PagerDuty webhook format includes event object
        if (!webhookPayload.event || !webhookPayload.event.event_type) {
          await http.respond(request.requestId, {
            statusCode: 400,
            body: { error: "Invalid webhook payload format" },
          });
          return;
        }

        // Always respond quickly to PagerDuty
        await http.respond(request.requestId, {
          statusCode: 200,
          body: { status: "received" },
        });

        // Process the event if it's an incident event
        if (webhookPayload.event.event_type?.startsWith("incident.")) {
          await processIncidentEvent(webhookPayload.event, input.block.config);
        }
      } catch (error: any) {
        console.error("Error processing webhook:", error.message);

        // Try to respond with error if we haven't already
        try {
          await http.respond(input.request.requestId, {
            statusCode: 500,
            body: { error: "Webhook processing failed" },
          });
        } catch (respondError) {
          // Response may have already been sent
        }
      }
    },
  },

  outputs: {
    default: {
      name: "Incident Event",
      description:
        "Emitted when an incident event matches the subscription filters",
      default: true,
      type: pagerDutyWebhookEventSchema,
    },
  },
};

/**
 * Processes an incident event from the webhook and applies filters
 */
async function processIncidentEvent(event: any, blockConfig: any) {
  const incident = event.data;

  if (!incident) {
    return; // Skip if no incident data
  }

  // Apply urgency filter
  if (blockConfig.urgencies && blockConfig.urgencies.length > 0) {
    if (!blockConfig.urgencies.includes(incident.urgency)) {
      return; // Skip - doesn't match urgency filter
    }
  }

  // Apply status filter
  if (blockConfig.statuses && blockConfig.statuses.length > 0) {
    if (!blockConfig.statuses.includes(incident.status)) {
      return; // Skip - doesn't match status filter
    }
  }

  // Emit the raw event data
  await events.emit(event);
}

/**
 * Generates a secure random webhook secret
 */
function generateWebhookSecret(): string {
  // Generate 32 random bytes and convert to hex string
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  return Array.from(randomBytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
