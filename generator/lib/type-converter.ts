import { OpenAPIV3 } from "openapi-types";
import { FieldOverride } from "./config-parser.js";

export interface FieldConfig {
  name: string;
  description?: string;
  type: any; // JSON Schema
  required: boolean;
  defaultValue?: any;
}

export class TypeConverter {
  openAPIToJSONSchema(schema: OpenAPIV3.SchemaObject, isFieldConfig = false): any {
    // Convert OpenAPI schema to JSON Schema compatible with Flows SDK
    const jsonSchema: any = { ...schema };

    // Remove OpenAPI-specific properties that aren't supported by Flows SDK
    delete jsonSchema.discriminator;
    delete jsonSchema.xml;
    delete jsonSchema.externalDocs;
    delete jsonSchema.example;
    delete jsonSchema.deprecated;
    delete jsonSchema.readOnly;
    delete jsonSchema.writeOnly;
    delete jsonSchema.format; // Flows SDK doesn't support format
    delete jsonSchema.uniqueItems; // Flows SDK doesn't support uniqueItems
    
    // Only keep default for field configs, not nested schemas
    if (!isFieldConfig) {
      delete jsonSchema.default;
    }

    // Handle nullable fields
    if (jsonSchema.nullable) {
      delete jsonSchema.nullable;
      // Flows SDK doesn't support type arrays, so just keep the non-null type
      // We could add a description note about it being nullable
      if (jsonSchema.description) {
        jsonSchema.description += " (nullable)";
      } else {
        jsonSchema.description = "Nullable field";
      }
    }

    // Recursively convert nested schemas
    if (jsonSchema.properties) {
      const convertedProps: any = {};
      for (const [key, value] of Object.entries(jsonSchema.properties)) {
        convertedProps[key] = this.openAPIToJSONSchema(
          value as OpenAPIV3.SchemaObject
        );
      }
      jsonSchema.properties = convertedProps;
    }

    if (jsonSchema.items) {
      jsonSchema.items = this.openAPIToJSONSchema(
        jsonSchema.items as OpenAPIV3.SchemaObject
      );
    }

    if (jsonSchema.additionalProperties && typeof jsonSchema.additionalProperties === "object") {
      jsonSchema.additionalProperties = this.openAPIToJSONSchema(
        jsonSchema.additionalProperties as OpenAPIV3.SchemaObject
      );
    }

    // Handle allOf by merging schemas (simplified approach)
    if (jsonSchema.allOf && Array.isArray(jsonSchema.allOf)) {
      const merged: any = { type: "object", properties: {}, required: [] };
      
      for (const subSchema of jsonSchema.allOf) {
        const converted = this.openAPIToJSONSchema(subSchema);
        if (converted.properties) {
          Object.assign(merged.properties, converted.properties);
        }
        if (converted.required) {
          merged.required.push(...converted.required);
        }
        if (converted.type && !merged.type) {
          merged.type = converted.type;
        }
        if (converted.description && !merged.description) {
          merged.description = converted.description;
        }
      }
      
      // Remove duplicate required fields
      merged.required = [...new Set(merged.required)];
      
      return merged;
    }

    // For oneOf/anyOf, just use "object" type as Flows SDK doesn't support these
    if (jsonSchema.oneOf || jsonSchema.anyOf) {
      return {
        type: "object",
        description: jsonSchema.description || "Union type (simplified to object)"
      };
    }

    return jsonSchema;
  }

  shouldExcludeField(schema: OpenAPIV3.SchemaObject): boolean {
    // Check if field is single-value enum or other exclusion
    if (Array.isArray(schema.enum) && schema.enum.length === 1) {
      return true; // Auto-fill single-value enums
    }
    return false;
  }

  convertFieldName(name: string): string {
    // snake_case → Title Case
    return name
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  extractFieldsFromSchema(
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
        if (this.shouldExcludeField(schemaObj)) continue;

        const override = fieldOverrides[key] || {};

        fields.set(key, {
          name: override.name || this.convertFieldName(key),
          description: override.description || schemaObj.description,
          type: this.openAPIToJSONSchema(schemaObj),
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

  extractAutoFilledFields(
    schema: OpenAPIV3.SchemaObject
  ): Map<string, any> {
    const autoFilled = new Map<string, any>();

    if (schema.type === "object" && schema.properties) {
      for (const [key, propSchema] of Object.entries(schema.properties)) {
        const schemaObj = propSchema as OpenAPIV3.SchemaObject;

        // Auto-fill single-value enums
        if (Array.isArray(schemaObj.enum) && schemaObj.enum.length === 1) {
          autoFilled.set(key, schemaObj.enum[0]);
        }
      }
    }

    return autoFilled;
  }
}