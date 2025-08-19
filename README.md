# PagerDuty

## Description

App for integrating with PagerDuty incident management. Supports creating incidents, subscribing to incident events via webhooks, managing incident status, and querying on-call information.

## Configuration

The app requires a PagerDuty API key:

- `apiKey` - Your PagerDuty API key with full access permissions (required, sensitive)

## Blocks

### Subscription Blocks

- `incidentSubscription`
  - Description: Creates a webhook subscription for a PagerDuty service to receive real-time incident notifications. Automatically manages webhook lifecycle (creation/deletion).
  - Features: Configurable urgency and status filters, automatic webhook authentication, lifecycle management
  - Outputs: Emits raw PagerDuty webhook events when incidents match filters

### Incident Management Blocks

- `createIncident`
  - Description: Creates a new PagerDuty incident with title, description, urgency, and optional assignments

- `updateIncidentStatus`
  - Description: Updates incident status (acknowledge, resolve) or reassigns to different user

- `addIncidentNote`
  - Description: Adds a note/comment to an existing incident for documentation and communication

### Query Blocks

- `getIncident`
  - Description: Retrieves detailed information about a specific incident by ID

- `listIncidents`
  - Description: Lists incidents with comprehensive filtering options (service, status, urgency, date range, limit)

- `getOnCall`
  - Description: Gets current on-call users for an escalation policy or schedule
