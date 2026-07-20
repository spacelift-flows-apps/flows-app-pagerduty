/**
 * PagerDuty API Client Utility
 *
 * Provides a reusable client for interacting with PagerDuty's REST API v2
 * Handles authentication, error handling, and common request patterns.
 */

const PAGERDUTY_API_BASE = "https://api.pagerduty.com";

export interface PagerDutyConfig {
  apiKey: string;
}

/**
 * Makes an authenticated request to the PagerDuty API
 *
 * @param endpoint - API endpoint (e.g., "/incidents")
 * @param options - Fetch options (method, body, etc.)
 * @param apiKey - PagerDuty API key
 * @returns Fetch response with ok property
 */
export async function callPagerDutyApi(
  endpoint: string,
  options: RequestInit = {},
  apiKey: string,
): Promise<Response> {
  const url = `${PAGERDUTY_API_BASE}${endpoint}`;

  const headers = {
    Authorization: `Token token=${apiKey}`,
    Accept: "application/vnd.pagerduty+json;version=2",
    "Content-Type": "application/json",
    ...options.headers,
  };

  return fetch(url, {
    ...options,
    headers,
  });
}

/**
 * Gets a single incident by ID
 */
export async function getIncident(
  incidentId: string,
  apiKey: string,
): Promise<any> {
  const response = await callPagerDutyApi(
    `/incidents/${incidentId}`,
    { method: "GET" },
    apiKey,
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Failed to get incident: ${JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  return data.incident;
}

/**
 * Lists incidents with optional filters
 */
export async function listIncidents(
  filters: {
    serviceIds?: string[];
    statuses?: string[];
    urgencies?: string[];
    since?: string;
    until?: string;
    limit?: number;
  },
  apiKey: string,
): Promise<any[]> {
  const params = new URLSearchParams();

  if (filters.serviceIds?.length) {
    filters.serviceIds.forEach((id) => params.append("service_ids[]", id));
  }
  if (filters.statuses?.length) {
    filters.statuses.forEach((status) => params.append("statuses[]", status));
  }
  if (filters.urgencies?.length) {
    filters.urgencies.forEach((urgency) =>
      params.append("urgencies[]", urgency),
    );
  }
  if (filters.since) {
    params.append("since", filters.since);
  }
  if (filters.until) {
    params.append("until", filters.until);
  }
  if (filters.limit) {
    params.append("limit", filters.limit.toString());
  }

  const endpoint = `/incidents${params.toString() ? `?${params.toString()}` : ""}`;
  const response = await callPagerDutyApi(endpoint, { method: "GET" }, apiKey);

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Failed to list incidents: ${JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  return data.incidents || [];
}

/**
 * Creates a new incident
 */
export async function createIncident(
  incidentData: {
    serviceId: string;
    title: string;
    description?: string;
    urgency?: "high" | "low";
    escalationPolicyId?: string;
    assignments?: string[];
  },
  fromEmail: string,
  apiKey: string,
): Promise<any> {
  const payload: any = {
    incident: {
      type: "incident",
      title: incidentData.title,
      service: {
        id: incidentData.serviceId,
        type: "service_reference",
      },
    },
  };

  if (incidentData.description) {
    payload.incident.body = {
      type: "incident_body",
      details: incidentData.description,
    };
  }

  if (incidentData.urgency) {
    payload.incident.urgency = incidentData.urgency;
  }

  if (incidentData.escalationPolicyId) {
    payload.incident.escalation_policy = {
      id: incidentData.escalationPolicyId,
      type: "escalation_policy_reference",
    };
  }

  if (incidentData.assignments?.length) {
    payload.incident.assignments = incidentData.assignments.map((email) => ({
      assignee: {
        id: email,
        type: "user_reference",
      },
    }));
  }

  const response = await callPagerDutyApi(
    "/incidents",
    {
      method: "POST",
      headers: {
        From: fromEmail,
      },
      body: JSON.stringify(payload),
    },
    apiKey,
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Failed to create incident: ${JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  return data.incident;
}

/**
 * Updates an incident's status
 */
export async function updateIncidentStatus(
  incidentId: string,
  status: "acknowledged" | "resolved",
  fromEmail: string,
  apiKey: string,
  resolution?: string,
): Promise<any> {
  const payload: any = {
    incident: {
      type: "incident",
      status: status,
    },
  };

  if (status === "resolved" && resolution) {
    payload.incident.resolution = resolution;
  }

  const response = await callPagerDutyApi(
    `/incidents/${incidentId}`,
    {
      method: "PUT",
      headers: {
        From: fromEmail,
      },
      body: JSON.stringify(payload),
    },
    apiKey,
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `Failed to update incident status: ${JSON.stringify(errorData)}`,
    );
  }

  const data = await response.json();
  return data.incident;
}

/**
 * Reassigns an incident to a different user
 */
export async function reassignIncident(
  incidentId: string,
  assigneeEmail: string,
  fromEmail: string,
  apiKey: string,
): Promise<any> {
  const payload = {
    incident: {
      type: "incident",
      assignments: [
        {
          assignee: {
            id: assigneeEmail,
            type: "user_reference",
          },
        },
      ],
    },
  };

  const response = await callPagerDutyApi(
    `/incidents/${incidentId}`,
    {
      method: "PUT",
      headers: {
        From: fromEmail,
      },
      body: JSON.stringify(payload),
    },
    apiKey,
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `Failed to reassign incident: ${JSON.stringify(errorData)}`,
    );
  }

  const data = await response.json();
  return data.incident;
}

/**
 * Adds a note to an incident
 */
export async function addIncidentNote(
  incidentId: string,
  note: string,
  fromEmail: string,
  apiKey: string,
): Promise<any> {
  const payload = {
    note: {
      content: note,
    },
  };

  const response = await callPagerDutyApi(
    `/incidents/${incidentId}/notes`,
    {
      method: "POST",
      headers: {
        From: fromEmail,
      },
      body: JSON.stringify(payload),
    },
    apiKey,
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `Failed to add incident note: ${JSON.stringify(errorData)}`,
    );
  }

  const data = await response.json();
  return data.note;
}

/**
 * Gets service information
 */
export async function getService(
  serviceId: string,
  apiKey: string,
): Promise<any> {
  const response = await callPagerDutyApi(
    `/services/${serviceId}`,
    { method: "GET" },
    apiKey,
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Failed to get service: ${JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  return data.service;
}

/**
 * Gets current on-call information for an escalation policy
 */
export async function getOnCallUsers(
  apiKey: string,
  escalationPolicyId?: string,
  scheduleId?: string,
): Promise<any[]> {
  const params = new URLSearchParams();

  if (escalationPolicyId) {
    params.append("escalation_policy_ids[]", escalationPolicyId);
  }
  if (scheduleId) {
    params.append("schedule_ids[]", scheduleId);
  }
  // Return full user objects (including email) instead of bare references.
  params.append("include[]", "users");

  const endpoint = `/oncalls${params.toString() ? `?${params.toString()}` : ""}`;
  const response = await callPagerDutyApi(endpoint, { method: "GET" }, apiKey);

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `Failed to get on-call users: ${JSON.stringify(errorData)}`,
    );
  }

  const data = await response.json();
  return data.oncalls || [];
}

/**
 * Creates a webhook subscription for a service
 */
export async function createWebhookSubscription(
  serviceId: string,
  webhookUrl: string,
  webhookSecret: string,
  apiKey: string,
): Promise<any> {
  const payload = {
    webhook_subscription: {
      type: "webhook_subscription",
      delivery_method: {
        type: "http_delivery_method",
        url: webhookUrl,
        custom_headers: [
          {
            name: "Authorization",
            value: `Bearer ${webhookSecret}`,
          },
        ],
      },
      description: "Flows Incident Subscription Webhook",
      events: [
        "incident.triggered",
        "incident.acknowledged",
        "incident.resolved",
        "incident.escalated",
        "incident.reopened",
        "incident.reassigned",
        "incident.unacknowledged",
      ],
      filter: {
        type: "service_reference",
        id: serviceId,
      },
    },
  };

  const response = await callPagerDutyApi(
    "/webhook_subscriptions",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    apiKey,
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `Failed to create webhook subscription: ${JSON.stringify(errorData)}`,
    );
  }

  const data = await response.json();
  return data.webhook_subscription;
}

/**
 * Deletes a webhook subscription
 */
export async function deleteWebhookSubscription(
  webhookSubscriptionId: string,
  apiKey: string,
): Promise<void> {
  const response = await callPagerDutyApi(
    `/webhook_subscriptions/${webhookSubscriptionId}`,
    { method: "DELETE" },
    apiKey,
  );

  // 404 means the webhook is already gone, which is fine
  if (response.ok || response.status === 404) {
    return;
  }

  const errorData = await response.json();
  throw new Error(
    `Failed to delete webhook subscription: ${JSON.stringify(errorData)}`,
  );
}

/**
 * Gets webhook subscription details
 */
export async function getWebhookSubscription(
  subscriptionId: string,
  apiKey: string,
): Promise<any> {
  const response = await callPagerDutyApi(
    `/webhook_subscriptions/${subscriptionId}`,
    { method: "GET" },
    apiKey,
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `Failed to get webhook subscription: ${JSON.stringify(errorData)}`,
    );
  }

  const data = await response.json();
  return data.webhook_subscription;
}
