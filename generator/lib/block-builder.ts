import { OpenAPIV3 } from "openapi-types";
import { BlockConfig, FieldOverride } from "./config-parser.js";
import { OpenAPIOperation } from "./openapi-loader.js";
import { TypeConverter, FieldConfig } from "./type-converter.js";
import { extractPathParams, toCamelCase } from "./utils.js";

export class BlockBuilder {
  private typeConverter: TypeConverter;
  private referenceTypes: Set<string>;
  private simplifiedFields: Map<string, string>; // field name -> reference type

  constructor(referenceTypes: string[] = []) {
    this.typeConverter = new TypeConverter();
    this.referenceTypes = new Set(referenceTypes);
    this.simplifiedFields = new Map();
  }

  async generateBlock(
    blockName: string,
    config: BlockConfig,
    operation: OpenAPIOperation
  ): Promise<string> {
    this.simplifiedFields.clear(); // Reset for each block
    const fields = this.extractAllFields(operation, config);
    const outputSchema = this.buildOutputSchema(operation, config);
    const blockCode = this.buildBlockCode(
      blockName,
      config,
      operation,
      fields,
      outputSchema
    );
    return blockCode;
  }

  private isReferenceType(schema: OpenAPIV3.SchemaObject): string | null {
    // First check if it's a direct object with a type field
    if (schema.type === "object" && schema.properties) {
      const typeField = schema.properties["type"] as OpenAPIV3.SchemaObject;
      if (
        typeField && 
        Array.isArray(typeField.enum) && 
        typeField.enum.length === 1 &&
        typeof typeField.enum[0] === "string" &&
        typeField.enum[0].endsWith("_reference")
      ) {
        return typeField.enum[0];
      }
    }
    
    // Also check allOf patterns (common in OpenAPI for composition)
    if (schema.allOf && Array.isArray(schema.allOf)) {
      // Look for a type field in any of the allOf schemas
      for (const subSchema of schema.allOf) {
        const sub = subSchema as OpenAPIV3.SchemaObject;
        if (sub.properties?.type) {
          const typeField = sub.properties.type as OpenAPIV3.SchemaObject;
          if (
            Array.isArray(typeField.enum) && 
            typeField.enum.length === 1 &&
            typeof typeField.enum[0] === "string" &&
            typeField.enum[0].endsWith("_reference")
          ) {
            return typeField.enum[0];
          }
        }
      }
    }
    
    return null;
  }

  private simplifySchemaReferences(schema: OpenAPIV3.SchemaObject, fieldPath: string): any {
    // Check if this is a reference type that should be simplified
    const referenceType = this.isReferenceType(schema);
    if (referenceType) {
      // Store the mapping for later expansion
      this.simplifiedFields.set(fieldPath, referenceType);
      // Return a proper JSON schema object for a string field
      return {
        type: "string",
        description: `ID of the ${referenceType.replace('_reference', '')}`
      };
    }

    // Handle arrays
    if (schema.type === "array" && schema.items) {
      const itemSchema = schema.items as OpenAPIV3.SchemaObject;
      
      // Special case: array of assignment objects with assignee references
      if (itemSchema.properties?.assignee) {
        const assigneeSchema = itemSchema.properties.assignee as OpenAPIV3.SchemaObject;
        const assigneeRefType = this.isReferenceType(assigneeSchema);
        if (assigneeRefType) {
          // Simplify to array of user IDs
          this.simplifiedFields.set(fieldPath, `assignment_${assigneeRefType}`);
          return {
            type: "array",
            items: { type: "string" },
            description: "Array of user IDs to assign to the incident"
          };
        }
      }
      
      // Regular array processing
      return {
        type: "array",
        items: this.simplifySchemaReferences(itemSchema, `${fieldPath}[]`)
      };
    }

    // Handle objects - recursively process properties
    if (schema.type === "object" && schema.properties) {
      const simplifiedProps: any = {};
      for (const [key, propSchema] of Object.entries(schema.properties)) {
        simplifiedProps[key] = this.simplifySchemaReferences(
          propSchema as OpenAPIV3.SchemaObject,
          `${fieldPath}.${key}`
        );
      }
      return {
        type: "object",
        properties: simplifiedProps,
        required: schema.required
      };
    }

    // For other types, use the type converter
    return this.typeConverter.openAPIToJSONSchema(schema);
  }

  private extractFieldsFromSchemaWithReferenceSimplification(
    schema: OpenAPIV3.SchemaObject,
    excludeList: string[] = [],
    fieldOverrides: Record<string, FieldOverride> = {}
  ): Map<string, FieldConfig> {
    const fields = new Map<string, FieldConfig>();

    if (schema.type === "object" && schema.properties) {
      for (const [key, propSchema] of Object.entries(schema.properties)) {
        const schemaObj = propSchema as OpenAPIV3.SchemaObject;

        // Skip excluded fields
        if (excludeList.includes(key)) continue;

        // Skip single-value enums (they'll be auto-filled)
        if (this.typeConverter.shouldExcludeField(schemaObj)) continue;

        const override = fieldOverrides[key] || {};

        // Simplify the schema, handling reference types
        const simplifiedType = this.simplifySchemaReferences(schemaObj, key);
        
        // If it was simplified, use the simplified description
        const description = typeof simplifiedType === 'object' && simplifiedType.description
          ? simplifiedType.description
          : (override.description || schemaObj.description);
        
        fields.set(key, {
          name: override.name || this.typeConverter.convertFieldName(key),
          description: description,
          type: simplifiedType,
          required:
            override.required !== undefined
              ? override.required
              : schema.required?.includes(key) || false,
          defaultValue: schemaObj.default,
        });
      }
    }

    return fields;
  }

  private extractAllFields(
    operation: OpenAPIOperation,
    config: BlockConfig
  ): Map<string, FieldConfig> {
    const allFields = new Map<string, FieldConfig>();

    // 1. Extract path parameters
    const pathParams = extractPathParams(operation.path);
    for (const param of pathParams) {
      const paramSchema = operation.parameters?.find(
        (p) => p.in === "path" && p.name === param
      );
      
      allFields.set(param, {
        name: this.typeConverter.convertFieldName(param),
        description: paramSchema?.description || `The ${param} parameter`,
        type: paramSchema?.schema
          ? this.typeConverter.openAPIToJSONSchema(
              paramSchema.schema as OpenAPIV3.SchemaObject
            )
          : "string",
        required: true, // Path params are always required
      });
    }

    // 2. Extract query parameters
    for (const param of operation.parameters || []) {
      if (param.in === "query") {
        // Sanitize parameter names for JavaScript
        const sanitizedName = param.name.replace(/[\[\]]/g, "");
        allFields.set(sanitizedName, {
          name: this.typeConverter.convertFieldName(param.name),
          description: param.description,
          type: param.schema
            ? this.typeConverter.openAPIToJSONSchema(
                param.schema as OpenAPIV3.SchemaObject
              )
            : "string",
          required: param.required || false,
          originalName: param.name, // Store original name for API calls
        } as FieldConfig & { originalName?: string });
      }
    }

    // 3. Extract request body fields
    if (operation.requestBody) {
      const requestBody = operation.requestBody as OpenAPIV3.RequestBodyObject;
      const content = requestBody.content?.["application/json"];
      
      if (content?.schema) {
        let schema = content.schema as OpenAPIV3.SchemaObject;
        
        // Handle requestBodySubpath
        if (config.requestBodySubpath && schema.properties) {
          const subpathSchema = schema.properties[config.requestBodySubpath];
          if (subpathSchema && typeof subpathSchema === "object") {
            schema = subpathSchema as OpenAPIV3.SchemaObject;
          }
        }

        const bodyFields = this.extractFieldsFromSchemaWithReferenceSimplification(
          schema,
          config.excludeFields || [],
          config.fieldOverrides || {}
        );

        // Merge body fields
        for (const [key, field] of bodyFields) {
          allFields.set(key, field);
        }
      }
    }

    return allFields;
  }

  private buildOutputSchema(
    operation: OpenAPIOperation,
    config: BlockConfig
  ): any {
    // Default to 200/201 response
    const statusCode = config.outputSchema?.statusCode || 200;
    const altStatusCode = statusCode === 200 ? 201 : 200;
    
    let response =
      operation.responses[statusCode] ||
      operation.responses[altStatusCode] ||
      operation.responses["default"];

    if (!response) {
      return {
        type: "object",
        description: "API response",
      };
    }

    const content = (response as OpenAPIV3.ResponseObject).content?.[
      "application/json"
    ];
    if (!content?.schema) {
      return {
        type: "object",
        description: "API response",
      };
    }

    return this.typeConverter.openAPIToJSONSchema(
      content.schema as OpenAPIV3.SchemaObject
    );
  }

  private buildBlockCode(
    blockName: string,
    config: BlockConfig,
    operation: OpenAPIOperation,
    fields: Map<string, FieldConfig>,
    outputSchema: any
  ): string {
    const humanName = config.description || operation.summary || blockName;
    const category = config.category || "General";
    
    // Build config fields
    const configFields = Array.from(fields.entries())
      .map(([key, field]) => {
        const fieldDef = {
          name: field.name,
          description: field.description,
          type: field.type,
          required: field.required,
        };
        
        // Handle default values
        if (field.defaultValue !== undefined) {
          (fieldDef as any).default = field.defaultValue;
        }
        
        // Sanitize key for JavaScript (remove special characters like [])
        const sanitizedKey = key.replace(/[\[\]]/g, "");
        
        return `    ${sanitizedKey}: ${JSON.stringify(fieldDef, null, 2).replace(
          /\n/g,
          "\n    "
        )},`;
      })
      .join("\n");

    // Extract auto-filled fields from request body
    let autoFilledFields = new Map<string, any>();
    if (operation.requestBody) {
      const requestBody = operation.requestBody as OpenAPIV3.RequestBodyObject;
      const content = requestBody.content?.["application/json"];
      
      if (content?.schema) {
        let schema = content.schema as OpenAPIV3.SchemaObject;
        
        // Handle requestBodySubpath
        if (config.requestBodySubpath && schema.properties) {
          const subpathSchema = schema.properties[config.requestBodySubpath];
          if (subpathSchema && typeof subpathSchema === "object") {
            schema = subpathSchema as OpenAPIV3.SchemaObject;
          }
        }

        autoFilledFields = this.typeConverter.extractAutoFilledFields(schema);
      }
    }

    // Build request body construction
    const { bodyCode, bodyVar } = this.buildBodyConstruction(
      operation,
      config,
      fields,
      autoFilledFields
    );

    // Build URL construction
    const urlConstruction = this.buildUrlConstruction(operation.path);

    return `// Generated block for ${operation.operationId}
// This file is auto-generated. Do not edit manually.

import { AppBlock, events } from "@slflows/sdk/v1";

export const ${toCamelCase(blockName)}: AppBlock = {
  name: "${humanName}",
  description: "${
    config.description || operation.description || `${operation.operationId} operation`
  }",
  category: "${category}",
  
  inputs: {
    default: {
      name: "Execute",
      description: "Trigger the ${operation.operationId} operation",
      config: {
${configFields}
      },
      async onEvent(input) {
        const { apiKey, baseUrl } = input.app.config;
        const config = input.event.inputConfig;
        
        // Build URL with path parameters
        let url = ${urlConstruction};
        
        ${this.buildQueryParamsCode(operation)}
        
        // Build headers
        const headers = {
          "Authorization": \`Token token=\${apiKey}\`,
          "Content-Type": "application/json",
          "Accept": "application/vnd.pagerduty+json;version=2"
        };
        
        ${bodyCode}
        
        // Make API call
        const response = await fetch(url, {
          method: "${operation.method.toUpperCase()}",
          headers,${
            operation.requestBody ? `\n          body: JSON.stringify(${bodyVar})` : ""
          }
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          let errorMessage = \`PagerDuty API error (status \${response.status}): \${errorText}\`;
          
          try {
            const errorJson = JSON.parse(errorText);
            if (errorJson.error?.message) {
              errorMessage = \`PagerDuty API error: \${errorJson.error.message}\`;
            } else if (errorJson.error?.errors) {
              const errors = errorJson.error.errors.map((e: any) => e.message || e).join(", ");
              errorMessage = \`PagerDuty API errors: \${errors}\`;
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
      type: ${JSON.stringify(outputSchema, null, 2).replace(/\n/g, "\n      ")}
    }
  }
};
`;
  }

  private buildUrlConstruction(
    path: string
  ): string {
    const pathParams = extractPathParams(path);
    
    if (pathParams.length === 0) {
      return `\`\${baseUrl}${path}\``;
    }

    let urlTemplate = path;
    for (const param of pathParams) {
      urlTemplate = urlTemplate.replace(`{${param}}`, `\${config.${param}}`);
    }

    return `\`\${baseUrl}${urlTemplate}\``;
  }

  private buildQueryParamsCode(operation: OpenAPIOperation): string {
    const queryParams = operation.parameters?.filter(p => p.in === "query") || [];
    
    if (queryParams.length === 0) {
      return "";
    }

    let code = "// Add query parameters\n";
    code += "        const queryParams = new URLSearchParams();\n";
    
    for (const param of queryParams) {
      const sanitizedName = param.name.replace(/[\[\]]/g, "");
      const originalName = param.name;
      
      code += `        if (config.${sanitizedName} !== undefined) {\n`;
      
      // Handle array parameters differently
      if (param.name.endsWith("[]")) {
        code += `          if (Array.isArray(config.${sanitizedName})) {\n`;
        code += `            config.${sanitizedName}.forEach(value => queryParams.append("${originalName}", value));\n`;
        code += `          } else {\n`;
        code += `            queryParams.append("${originalName}", String(config.${sanitizedName}));\n`;
        code += `          }\n`;
      } else {
        code += `          queryParams.append("${originalName}", String(config.${sanitizedName}));\n`;
      }
      
      code += `        }\n`;
    }
    
    code += "        const queryString = queryParams.toString();\n";
    code += "        if (queryString) {\n";
    code += "          url += `?${queryString}`;\n";
    code += "        }\n";
    
    return code;
  }

  private buildBodyConstruction(
    operation: OpenAPIOperation,
    config: BlockConfig,
    fields: Map<string, FieldConfig>,
    autoFilledFields: Map<string, any>
  ): { bodyCode: string; bodyVar: string } {
    if (!operation.requestBody) {
      return { bodyCode: "", bodyVar: "undefined" };
    }

    const pathParams = extractPathParams(operation.path);
    const bodyFields = Array.from(fields.keys()).filter(
      (key) => !pathParams.includes(key)
    );

    if (bodyFields.length === 0 && autoFilledFields.size === 0) {
      return { bodyCode: "", bodyVar: "undefined" };
    }

    let bodyConstruction = "// Build request body\n        const body: any = {\n";

    // Add auto-filled fields first
    for (const [key, value] of autoFilledFields) {
      bodyConstruction += `          ${key}: ${JSON.stringify(value)},\n`;
    }

    // Add user-provided fields
    for (const field of bodyFields) {
      // Check if this field was simplified from a reference type
      const referenceType = this.simplifiedFields.get(field);
      if (referenceType) {
        if (referenceType.startsWith("assignment_")) {
          // Special case: assignments array
          const actualRefType = referenceType.replace("assignment_", "");
          bodyConstruction += `          ${field}: config.${field} ? config.${field}.map((id: string) => ({ assignee: { type: "${actualRefType}", id } })) : undefined,\n`;
        } else {
          // Regular reference type expansion
          bodyConstruction += `          ${field}: config.${field} ? { type: "${referenceType}", id: config.${field} } : undefined,\n`;
        }
      } else {
        bodyConstruction += `          ${field}: config.${field},\n`;
      }
    }

    bodyConstruction += "        };\n";

    // Remove undefined values
    bodyConstruction += "\n        // Remove undefined values\n";
    bodyConstruction +=
      "        Object.keys(body).forEach(key => body[key] === undefined && delete body[key]);\n";

    // Handle requestBodySubpath
    if (config.requestBodySubpath) {
      bodyConstruction += `\n        // Wrap in subpath\n`;
      bodyConstruction += `        const requestBody = { ${
        config.requestBodySubpath
      }: body };\n`;
      return { bodyCode: bodyConstruction, bodyVar: "requestBody" };
    }

    return { bodyCode: bodyConstruction, bodyVar: "body" };
  }
}