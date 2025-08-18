// Generated block for createIncident
// This file is auto-generated. Do not edit manually.

import { AppBlock, events } from "@slflows/sdk/v1";

export const createIncident: AppBlock = {
  name: "Create a new incident in PagerDuty.",
  description: "Create a new incident in PagerDuty.",
  category: "General",
  
  inputs: {
    default: {
      name: "Execute",
      description: "Trigger the createIncident operation",
      config: {
    title: {
      "name": "Title",
      "description": "A succinct description of the nature, symptoms, cause, or effect of the incident.",
      "type": {
        "type": "string",
        "description": "A succinct description of the nature, symptoms, cause, or effect of the incident."
      },
      "required": true
    },
    service: {
      "name": "Service",
      "type": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "summary": {
            "type": "string",
            "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
          },
          "type": {
            "type": "string",
            "enum": [
              "service_reference"
            ]
          },
          "self": {
            "type": "string",
            "description": "the API show URL at which the object is accessible (nullable)"
          },
          "html_url": {
            "type": "string",
            "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
          }
        },
        "required": [
          "type",
          "id"
        ]
      },
      "required": true
    },
    priority: {
      "name": "Priority",
      "type": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "summary": {
            "type": "string",
            "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
          },
          "type": {
            "type": "string",
            "enum": [
              "priority_reference"
            ]
          },
          "self": {
            "type": "string",
            "description": "the API show URL at which the object is accessible (nullable)"
          },
          "html_url": {
            "type": "string",
            "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
          }
        },
        "required": [
          "type",
          "id"
        ]
      },
      "required": false
    },
    urgency: {
      "name": "Urgency",
      "description": "The urgency of the incident",
      "type": {
        "type": "string",
        "description": "The urgency of the incident",
        "enum": [
          "high",
          "low"
        ]
      },
      "required": false
    },
    body: {
      "name": "Body",
      "type": {
        "type": "object",
        "properties": {
          "details": {
            "type": "object",
            "description": "Additional incident details."
          }
        },
        "required": [
          "type"
        ]
      },
      "required": false
    },
    incident_key: {
      "name": "Incident Key",
      "description": "A string which identifies the incident. Sending subsequent requests referencing the same service and with the same incident_key will result in those requests being rejected if an open incident matches that incident_key.",
      "type": {
        "type": "string",
        "description": "A string which identifies the incident. Sending subsequent requests referencing the same service and with the same incident_key will result in those requests being rejected if an open incident matches that incident_key."
      },
      "required": false
    },
    assignments: {
      "name": "Assignments",
      "description": "Assign the incident to these assignees. Cannot be specified if an escalation policy is given.",
      "type": {
        "type": "array",
        "description": "Assign the incident to these assignees. Cannot be specified if an escalation policy is given.",
        "items": {
          "properties": {
            "assignee": {
              "type": "object",
              "properties": {
                "id": {
                  "type": "string"
                },
                "summary": {
                  "type": "string",
                  "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                },
                "type": {
                  "type": "string",
                  "enum": [
                    "user_reference"
                  ]
                },
                "self": {
                  "type": "string",
                  "description": "the API show URL at which the object is accessible (nullable)"
                },
                "html_url": {
                  "type": "string",
                  "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                }
              },
              "required": [
                "type",
                "id"
              ]
            }
          }
        }
      },
      "required": false
    },
    incident_type: {
      "name": "Incident Type",
      "type": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "name": {
            "type": "string",
            "description": "The name of the Incident Type."
          }
        }
      },
      "required": false
    },
    escalation_policy: {
      "name": "Escalation Policy",
      "type": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "summary": {
            "type": "string",
            "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
          },
          "type": {
            "type": "string",
            "enum": [
              "escalation_policy_reference"
            ]
          },
          "self": {
            "type": "string",
            "description": "the API show URL at which the object is accessible (nullable)"
          },
          "html_url": {
            "type": "string",
            "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
          }
        },
        "required": [
          "type",
          "id"
        ]
      },
      "required": false
    },
    conference_bridge: {
      "name": "Conference Bridge",
      "type": {
        "type": "object",
        "properties": {
          "conference_number": {
            "type": "string",
            "description": "The phone number of the conference call for the conference bridge. Phone numbers should be formatted like +1 415-555-1212,,,,1234#, where a comma (,) represents a one-second wait and pound (#) completes access code input."
          },
          "conference_url": {
            "type": "string",
            "description": "An URL for the conference bridge. This could be a link to a web conference or Slack channel."
          }
        }
      },
      "required": false
    },
      },
      async onEvent(input) {
        const { apiKey, baseUrl } = input.app.config;
        const config = input.event.inputConfig;
        
        // Build URL with path parameters
        let url = `${baseUrl}/incidents`;
        
        
        
        // Build headers
        const headers = {
          "Authorization": `Token token=${apiKey}`,
          "Content-Type": "application/json",
          "Accept": "application/vnd.pagerduty+json;version=2"
        };
        
        // Build request body
        const body: any = {
          type: "incident",
          title: config.title,
          service: config.service,
          priority: config.priority,
          urgency: config.urgency,
          body: config.body,
          incident_key: config.incident_key,
          assignments: config.assignments,
          incident_type: config.incident_type,
          escalation_policy: config.escalation_policy,
          conference_bridge: config.conference_bridge,
        };

        // Remove undefined values
        Object.keys(body).forEach(key => body[key] === undefined && delete body[key]);

        // Wrap in subpath
        const requestBody = { incident: body };

        
        // Make API call
        const response = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          let errorMessage = `PagerDuty API error (status ${response.status}): ${errorText}`;
          
          try {
            const errorJson = JSON.parse(errorText);
            if (errorJson.error?.message) {
              errorMessage = `PagerDuty API error: ${errorJson.error.message}`;
            } else if (errorJson.error?.errors) {
              const errors = errorJson.error.errors.map((e: any) => e.message || e).join(", ");
              errorMessage = `PagerDuty API errors: ${errors}`;
            }
          } catch {
            // Use text error message
          }
          
          throw new Error(errorMessage);
        }
        
        const data = await response.json();
        await events.emit(data);
      }
    }
  },
  
  outputs: {
    default: {
      name: "Response",
      description: "The API response",
      default: true,
      type: {
        "type": "object",
        "properties": {
          "incident": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "summary": {
                "type": "string",
                "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
              },
              "type": {
                "type": "string",
                "description": "A string that determines the schema of the object. This must be the standard name for the entity, suffixed by `_reference` if the object is a reference."
              },
              "self": {
                "type": "string",
                "description": "the API show URL at which the object is accessible (nullable)"
              },
              "html_url": {
                "type": "string",
                "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
              },
              "incident_number": {
                "type": "integer",
                "description": "The number of the incident. This is unique across your account."
              },
              "title": {
                "type": "string",
                "description": "A succinct description of the nature, symptoms, cause, or effect of the incident."
              },
              "created_at": {
                "type": "string",
                "description": "The time the incident was first triggered."
              },
              "updated_at": {
                "type": "string",
                "description": "The time the incident was last modified."
              },
              "status": {
                "type": "string",
                "description": "The current status of the incident.",
                "enum": [
                  "triggered",
                  "acknowledged",
                  "resolved"
                ]
              },
              "incident_key": {
                "type": "string",
                "description": "The incident's de-duplication key."
              },
              "service": {
                "type": "object",
                "description": "The service the incident is on. If the `include[]=services` query parameter is provided, the full service definition will be returned."
              },
              "assignments": {
                "type": "array",
                "description": "List of all assignments for this incident. This list will be empty if the `Incident.status` is `resolved`. Returns a user reference for each assignment. Full user definitions will be returned if the `include[]=assignees` query parameter is provided.",
                "items": {
                  "type": "object",
                  "properties": {
                    "at": {
                      "type": "string",
                      "description": "Time at which the assignment was created."
                    },
                    "assignee": {
                      "type": "object",
                      "description": "Union type (simplified to object)"
                    }
                  },
                  "required": [
                    "at",
                    "assignee"
                  ]
                }
              },
              "assigned_via": {
                "type": "string",
                "description": "How the current incident assignments were decided.  Note that `direct_assignment` incidents will not escalate up the attached `escalation_policy`",
                "enum": [
                  "escalation_policy",
                  "direct_assignment"
                ]
              },
              "last_status_change_at": {
                "type": "string",
                "description": "The time the status of the incident last changed. If the incident is not currently acknowledged or resolved, this will be the incident's `updated_at`."
              },
              "resolved_at": {
                "type": "string",
                "description": "The time the incident became \"resolved\" or `null` if the incident is not resolved."
              },
              "first_trigger_log_entry": {
                "type": "object",
                "description": "The first log entry on the incident. The log entry will be of type `TriggerLogEntry` and will represent information about how the incident was triggered. If the `include[]=first_trigger_log_entries` query parameter is provided, the full log entry definition will be returned."
              },
              "alert_counts": {
                "type": "object",
                "properties": {
                  "triggered": {
                    "type": "integer",
                    "description": "The count of triggered alerts grouped into this incident"
                  },
                  "resolved": {
                    "type": "integer",
                    "description": "The count of resolved alerts grouped into this incident"
                  },
                  "all": {
                    "type": "integer",
                    "description": "The total count of alerts grouped into this incident"
                  }
                }
              },
              "is_mergeable": {
                "type": "boolean",
                "description": "Whether the incident is mergeable. Only incidents that have alerts, or that are manually created can be merged."
              },
              "incident_type": {
                "description": "The incident type of the incident.",
                "type": "object",
                "properties": {
                  "name": {
                    "type": "string",
                    "description": "The name of the Incident Type."
                  }
                }
              },
              "escalation_policy": {
                "type": "object",
                "description": "The escalation policy attached to the service that the incident is on. If the `include[]=escalation_policies` query parameter is provided, the full escalation policy definition will be returned."
              },
              "teams": {
                "type": "array",
                "description": "The teams involved in the incident’s lifecycle. If the `include[]=teams` query parameter is provided, the full team definitions will be returned.",
                "items": {
                  "type": "object",
                  "description": "Union type (simplified to object)"
                }
              },
              "pending_actions": {
                "type": "array",
                "description": "The list of pending_actions on the incident. A pending_action object contains a type of action which can be escalate, unacknowledge, resolve or urgency_change. A pending_action object contains at, the time at which the action will take place. An urgency_change pending_action will contain to, the urgency that the incident will change to.",
                "items": {
                  "description": "An incident action is a pending change to an incident that will automatically happen at some future time.",
                  "type": "object",
                  "properties": {
                    "type": {
                      "type": "string",
                      "enum": [
                        "unacknowledge",
                        "escalate",
                        "resolve",
                        "urgency_change"
                      ]
                    },
                    "at": {
                      "type": "string"
                    },
                    "to": {
                      "description": "The urgency that the incident will change to. This field is only present when the type is `urgency_change`.",
                      "type": "string",
                      "enum": [
                        "high"
                      ]
                    }
                  },
                  "required": [
                    "type",
                    "at"
                  ]
                }
              },
              "acknowledgements": {
                "type": "array",
                "description": "List of all acknowledgements for this incident. This list will be empty if the `Incident.status` is `resolved` or `triggered`. If the `include[]=acknowledgers` query parameter is provided, the full user or service definitions will be returned for each acknowledgement entry.",
                "items": {
                  "type": "object",
                  "properties": {
                    "at": {
                      "type": "string",
                      "description": "Time at which the acknowledgement was created."
                    },
                    "acknowledger": {
                      "type": "object",
                      "description": "Union type (simplified to object)"
                    }
                  },
                  "required": [
                    "at",
                    "acknowledger"
                  ]
                }
              },
              "alert_grouping": {
                "description": "Describes the alert grouping state of this incident. Will be null if the incident has no alerts.",
                "type": "object",
                "properties": {
                  "grouping_type": {
                    "type": "string",
                    "enum": [
                      "basic",
                      "advanced",
                      "rules"
                    ]
                  },
                  "started_at": {
                    "type": "string"
                  },
                  "ended_at": {
                    "type": "string"
                  },
                  "alert_grouping_active": {
                    "type": "boolean"
                  }
                }
              },
              "last_status_change_by": {
                "type": "object",
                "description": "The entity that last changed the status of the incident. If the `include[]=agents` query parameter is provided, the full user/service/integration definition will be returned."
              },
              "priority": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "summary": {
                    "type": "string",
                    "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                  },
                  "type": {
                    "type": "string",
                    "description": "A string that determines the schema of the object. This must be the standard name for the entity, suffixed by `_reference` if the object is a reference."
                  },
                  "self": {
                    "type": "string",
                    "description": "the API show URL at which the object is accessible (nullable)"
                  },
                  "html_url": {
                    "type": "string",
                    "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                  },
                  "name": {
                    "type": "string",
                    "description": "The user-provided short name of the priority."
                  },
                  "description": {
                    "type": "string",
                    "description": "The user-provided description of the priority."
                  }
                },
                "required": []
              },
              "resolve_reason": {
                "type": "object",
                "properties": {
                  "type": {
                    "type": "string",
                    "description": "The reason the incident was resolved. The only reason currently supported is merge.",
                    "enum": [
                      "merge_resolve_reason"
                    ]
                  },
                  "incident": {
                    "type": "object",
                    "properties": {
                      "id": {
                        "type": "string"
                      },
                      "summary": {
                        "type": "string",
                        "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                      },
                      "type": {
                        "type": "string",
                        "enum": [
                          "incident_reference"
                        ]
                      },
                      "self": {
                        "type": "string",
                        "description": "the API show URL at which the object is accessible (nullable)"
                      },
                      "html_url": {
                        "type": "string",
                        "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                      }
                    },
                    "required": [
                      "type",
                      "id"
                    ]
                  }
                }
              },
              "conference_bridge": {
                "type": "object",
                "properties": {
                  "conference_number": {
                    "type": "string",
                    "description": "The phone number of the conference call for the conference bridge. Phone numbers should be formatted like +1 415-555-1212,,,,1234#, where a comma (,) represents a one-second wait and pound (#) completes access code input."
                  },
                  "conference_url": {
                    "type": "string",
                    "description": "An URL for the conference bridge. This could be a link to a web conference or Slack channel."
                  }
                },
                "required": []
              },
              "incidents_responders": {
                "description": "The responders on the incident. Only returned if the account has access to the [responder requests](https://support.pagerduty.com/docs/add-responders) feature.",
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "state": {
                      "type": "string",
                      "description": "The status of the responder being added to the incident"
                    },
                    "user": {
                      "type": "object",
                      "properties": {
                        "id": {
                          "type": "string"
                        },
                        "summary": {
                          "type": "string",
                          "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                        },
                        "type": {
                          "type": "string",
                          "enum": [
                            "user_reference"
                          ]
                        },
                        "self": {
                          "type": "string",
                          "description": "the API show URL at which the object is accessible (nullable)"
                        },
                        "html_url": {
                          "type": "string",
                          "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                        }
                      },
                      "required": [
                        "type",
                        "id"
                      ]
                    },
                    "incident": {
                      "type": "object",
                      "properties": {
                        "id": {
                          "type": "string"
                        },
                        "summary": {
                          "type": "string",
                          "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                        },
                        "type": {
                          "type": "string",
                          "enum": [
                            "incident_reference"
                          ]
                        },
                        "self": {
                          "type": "string",
                          "description": "the API show URL at which the object is accessible (nullable)"
                        },
                        "html_url": {
                          "type": "string",
                          "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                        }
                      },
                      "required": [
                        "type",
                        "id"
                      ]
                    },
                    "updated_at": {
                      "type": "string"
                    },
                    "message": {
                      "type": "string",
                      "description": "The message sent with the responder request"
                    },
                    "requester": {
                      "type": "object",
                      "properties": {
                        "id": {
                          "type": "string"
                        },
                        "summary": {
                          "type": "string",
                          "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                        },
                        "type": {
                          "type": "string",
                          "enum": [
                            "user_reference"
                          ]
                        },
                        "self": {
                          "type": "string",
                          "description": "the API show URL at which the object is accessible (nullable)"
                        },
                        "html_url": {
                          "type": "string",
                          "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                        }
                      },
                      "required": [
                        "type",
                        "id"
                      ]
                    },
                    "requested_at": {
                      "type": "string"
                    }
                  }
                }
              },
              "responder_requests": {
                "description": "Previous responder requests made on this incident. Only returned if the account has access to the [responder requests](https://support.pagerduty.com/docs/add-responders) feature.",
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "incident": {
                      "type": "object",
                      "properties": {
                        "id": {
                          "type": "string"
                        },
                        "summary": {
                          "type": "string",
                          "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                        },
                        "type": {
                          "type": "string",
                          "enum": [
                            "incident_reference"
                          ]
                        },
                        "self": {
                          "type": "string",
                          "description": "the API show URL at which the object is accessible (nullable)"
                        },
                        "html_url": {
                          "type": "string",
                          "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                        }
                      },
                      "required": [
                        "type",
                        "id"
                      ]
                    },
                    "requester": {
                      "type": "object",
                      "properties": {
                        "id": {
                          "type": "string"
                        },
                        "summary": {
                          "type": "string",
                          "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                        },
                        "type": {
                          "type": "string",
                          "enum": [
                            "user_reference"
                          ]
                        },
                        "self": {
                          "type": "string",
                          "description": "the API show URL at which the object is accessible (nullable)"
                        },
                        "html_url": {
                          "type": "string",
                          "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                        }
                      },
                      "required": [
                        "type",
                        "id"
                      ]
                    },
                    "requested_at": {
                      "type": "string",
                      "description": "The time the request was made"
                    },
                    "message": {
                      "type": "string",
                      "description": "The message sent with the responder request"
                    },
                    "responder_request_targets": {
                      "type": "array",
                      "description": "The array of targets the responder request is being sent to",
                      "items": {
                        "type": "object",
                        "properties": {
                          "type": {
                            "type": "string",
                            "description": "The type of target (either a user or an escalation policy)"
                          },
                          "id": {
                            "type": "string",
                            "description": "The id of the user or escalation policy"
                          },
                          "summary": {
                            "type": "string"
                          },
                          "incident_responders": {
                            "type": "array",
                            "description": "An array of responders associated with the specified incident",
                            "items": {
                              "type": "object",
                              "properties": {
                                "state": {
                                  "type": "string",
                                  "description": "The status of the responder being added to the incident"
                                },
                                "user": {
                                  "type": "object",
                                  "properties": {
                                    "id": {
                                      "type": "string"
                                    },
                                    "summary": {
                                      "type": "string",
                                      "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                                    },
                                    "type": {
                                      "type": "string",
                                      "enum": [
                                        "user_reference"
                                      ]
                                    },
                                    "self": {
                                      "type": "string",
                                      "description": "the API show URL at which the object is accessible (nullable)"
                                    },
                                    "html_url": {
                                      "type": "string",
                                      "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                                    }
                                  },
                                  "required": [
                                    "type",
                                    "id"
                                  ]
                                },
                                "incident": {
                                  "type": "object",
                                  "properties": {
                                    "id": {
                                      "type": "string"
                                    },
                                    "summary": {
                                      "type": "string",
                                      "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                                    },
                                    "type": {
                                      "type": "string",
                                      "enum": [
                                        "incident_reference"
                                      ]
                                    },
                                    "self": {
                                      "type": "string",
                                      "description": "the API show URL at which the object is accessible (nullable)"
                                    },
                                    "html_url": {
                                      "type": "string",
                                      "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                                    }
                                  },
                                  "required": [
                                    "type",
                                    "id"
                                  ]
                                },
                                "updated_at": {
                                  "type": "string"
                                },
                                "message": {
                                  "type": "string",
                                  "description": "The message sent with the responder request"
                                },
                                "requester": {
                                  "type": "object",
                                  "properties": {
                                    "id": {
                                      "type": "string"
                                    },
                                    "summary": {
                                      "type": "string",
                                      "description": "A short-form, server-generated string that provides succinct, important information about an object suitable for primary labeling of an entity in a client. In many cases, this will be identical to `name`, though it is not intended to be an identifier. (nullable)"
                                    },
                                    "type": {
                                      "type": "string",
                                      "enum": [
                                        "user_reference"
                                      ]
                                    },
                                    "self": {
                                      "type": "string",
                                      "description": "the API show URL at which the object is accessible (nullable)"
                                    },
                                    "html_url": {
                                      "type": "string",
                                      "description": "a URL at which the entity is uniquely displayed in the Web app (nullable)"
                                    }
                                  },
                                  "required": [
                                    "type",
                                    "id"
                                  ]
                                },
                                "requested_at": {
                                  "type": "string"
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              },
              "urgency": {
                "type": "string",
                "enum": [
                  "high",
                  "low"
                ],
                "description": "The current urgency of the incident."
              },
              "body": {
                "type": "object",
                "properties": {
                  "details": {
                    "type": "object",
                    "description": "Additional incident details."
                  }
                },
                "required": [
                  "type"
                ]
              }
            },
            "required": []
          }
        },
        "required": [
          "incident"
        ]
      }
    }
  }
};
