import { defineApp } from "@slflows/sdk/v1";
import { blocks } from "./blocks/index";

export const app = defineApp({
  name: "PagerDuty",
  installationInstructions: `Subscribe to and manage PagerDuty incidents.

To install:
1. Add your PagerDuty API key (with full access permissions)
2. Start using the blocks in your flows for incident management
3. Each incident subscription block will create its own webhook integration on the specified Service automatically`,

  blocks,

  config: {
    apiKey: {
      name: "API Key",
      description:
        "Your PagerDuty API key",
      type: "string",
      required: true,
      sensitive: true,
    },
  },
});
