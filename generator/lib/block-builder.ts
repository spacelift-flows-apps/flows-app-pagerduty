import { OpenAPIV3 } from "openapi-types";
import { BlockConfig } from "./config-parser.js";
import { OpenAPIOperation } from "./openapi-loader.js";
import { TypeConverter, FieldConfig } from "./type-converter.js";
import { extractPathParams, toCamelCase } from "./utils.js";

export class BlockBuilder {
  private typeConverter: TypeConverter;

  constructor() {
    this.typeConverter = new TypeConverter();
  }

  async generateBlock(
    blockName: string,
    config: BlockConfig,
    operation: OpenAPIOperation
  ): Promise<string> {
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

        const bodyFields = this.typeConverter.extractFieldsFromSchema(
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
      bodyConstruction += `          ${field}: config.${field},\n`;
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