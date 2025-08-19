/**
 * Block Registry for PagerDuty App
 *
 * This file exports all blocks as a dictionary for easy registration.
 *
 * Usage in main.ts:
 *   import { blocks } from "./blocks/index.ts";
 *   export const app: App = {
 *     blocks: Object.values(blocks)
 *   };
 */

import { incidentSubscription } from "./incidentSubscription";
import { createIncident } from "./createIncident";
import { getIncident } from "./getIncident";
import { updateIncidentStatus } from "./updateIncidentStatus";
import { addIncidentNote } from "./addIncidentNote";
import { listIncidents } from "./listIncidents";
import { getOnCall } from "./getOnCall";

/**
 * Dictionary of all available blocks
 * Key: block identifier (for programmatic access)
 * Value: block definition
 */
export const blocks = {
  // Subscription blocks
  incidentSubscription: incidentSubscription,

  // Incident management blocks
  createIncident: createIncident,
  getIncident: getIncident,
  updateIncidentStatus: updateIncidentStatus,
  addIncidentNote: addIncidentNote,
  listIncidents: listIncidents,

  // Query blocks
  getOnCall: getOnCall,
} as const;

// Named exports for individual blocks (optional, for external imports)
export {
  incidentSubscription,
  createIncident,
  getIncident,
  updateIncidentStatus,
  addIncidentNote,
  listIncidents,
  getOnCall,
};
