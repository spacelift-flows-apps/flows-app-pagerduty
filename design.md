# PagerDuty App Design

## Overview

The PagerDuty app for Flows enables incident management automation by providing blocks for subscribing to incident notifications and managing incidents through PagerDuty's API. The app follows patterns established in the Slack app, using webhook subscriptions for real-time notifications and providing action blocks for incident operations.

## App Configuration Parameters

### 1. `apiKey` (required, sensitive)

- **Description**: PagerDuty API key for authenticating API requests
- **Type**: string
- **Notes**: Must have appropriate permissions for incident management operations. Used in Authorization header as `Token token={apiKey}`

### 2. `webhookSecret` (optional, sensitive)

- **Description**: Secret token for validating incoming webhooks
- **Type**: string
- **Default**: Auto-generated if not provided
- **Notes**: Used to verify webhook authenticity via query parameter validation

## Blocks

### Subscription Blocks

#### 1. `incidentSubscription`

**Description**: Subscribes to real-time incident notifications via PagerDuty webhooks

**Config Parameters**:

- **Block Config**:
  - `serviceIds` (string[], optional): Array of service IDs to monitor. If empty, monitors all services
  - `urgencies` (string[], optional): Filter by urgency levels ["high", "low"]
  - `statuses` (string[], optional): Filter by incident statuses ["triggered", "acknowledged", "resolved"]
  - `includeDetails` (boolean, optional, default: true): Include full incident details in output

**Outputs**:

- `default`: Incident events with status changes

**Implementation Notes**:

- The app finds this via a block listing, and sends events via internal messaging.

---

### Incident Management Blocks

#### 2. `createIncident`

**Description**: Creates a new PagerDuty incident

**Config Parameters**:

- **Input Config**:
  - `serviceId` (string, required): Service to create incident for
  - `title` (string, required): Incident title/summary
  - `description` (string, optional): Detailed incident description
  - `urgency` (string, optional): "high" or "low", defaults to service setting
  - `escalationPolicyId` (string, optional): Override default escalation policy
  - `assignments` (array, optional): Array of user emails to assign

**Outputs**:

- `default`: Created incident details including ID, URL, and status

---

#### 3. `updateIncidentStatus`

**Description**: Updates the status of an existing incident (acknowledge, resolve, reassign)

**Config Parameters**:

- **Input Config**:
  - `incidentId` (string, required): ID of incident to update
  - `status` (string, required): New status - "acknowledged", "resolved", or "reassigned"
  - `assigneeEmail` (string, optional): Required when status is "reassigned"
  - `resolution` (string, optional): Resolution notes when resolving

**Outputs**:

- `default`: Updated incident details

---

#### 4. `addIncidentNote`

**Description**: Adds a note to an existing incident

**Config Parameters**:

- **Input Config**:
  - `incidentId` (string, required): ID of incident to add note to
  - `note` (string, required): Note content to add

**Outputs**:

- `default`: Note creation confirmation with note ID

---

#### 5. `escalateIncident`

**Description**: Manually escalates an incident to the next level

**Config Parameters**:

- **Input Config**:
  - `incidentId` (string, required): ID of incident to escalate
  - `escalationLevel` (number, optional): Specific level to escalate to

**Outputs**:

- `default`: Escalation confirmation with new assignees

---

### Query Blocks

#### 6. `getIncident`

**Description**: Retrieves detailed information about a specific incident

**Config Parameters**:

- **Input Config**:
  - `incidentId` (string, required): ID of incident to retrieve

**Outputs**:

- `default`: Complete incident details including timeline, notes, and assignments

---

#### 8. `listIncidents`

**Description**: Lists incidents with optional filters

**Config Parameters**:

- **Input Config**:
  - `serviceIds` (string[], optional): Filter by service IDs
  - `statuses` (string[], optional): Filter by statuses
  - `urgencies` (string[], optional): Filter by urgencies
  - `since` (string, optional): ISO 8601 date to list incidents after
  - `until` (string, optional): ISO 8601 date to list incidents before
  - `limit` (number, optional, default: 25): Maximum incidents to return

**Outputs**:

- `default`: Array of incident summaries

---

#### 9. `getOnCall`

**Description**: Gets current on-call user(s) for an escalation policy or schedule

**Config Parameters**:

- **Input Config**:
  - `escalationPolicyId` (string, optional): Escalation policy ID
  - `scheduleId` (string, optional): Schedule ID (provide either this or escalationPolicyId)

**Outputs**:

- `default`: Current on-call users with contact information

---

#### 10. `getService`

**Description**: Retrieves service details and current status

**Config Parameters**:

- **Input Config**:
  - `serviceId` (string, required): Service ID to retrieve

**Outputs**:

- `default`: Service details including status, integrations, and escalation policy

## Implementation Notes

### Webhook Handling Pattern

The app will implement a pattern similar to the Slack app:

1. **App-level HTTP handler** receives all PagerDuty webhooks at `/webhooks`
2. **Validation**: Checks webhook secret (if configured) via query parameter
3. **Routing**: Lists subscription blocks and checks their config filters
4. **Distribution**: Sends filtered events to matching blocks via internal messaging

### Error Handling

- Errors should bubble up, not be caught. The platform will handle them (via retries and logging).

### Security Considerations

- API key and webhook secret stored as sensitive config
