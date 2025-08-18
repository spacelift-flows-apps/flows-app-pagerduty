# PagerDuty Block Generator Implementation Design

## Overview

This document describes the implementation design for an automated block generator for the PagerDuty Flows app. The generator reads the PagerDuty OpenAPI specification and a configuration file to produce TypeScript block definitions that integrate with the Flows SDK.

## Architecture

### Component Structure

```
generator/
├── generate.ts              # Main entry point
├── config.yaml             # Generation configuration
├── openapiv3.json          # PagerDuty OpenAPI spec
├── implementation-design.md # This document
├── lib/
│   ├── openapi-loader.ts   # OpenAPI spec loading using @apidevtools/swagger-parser
│   ├── config-parser.ts    # Config YAML parsing and validation
│   ├── type-converter.ts   # OpenAPI to TypeScript/JSON Schema conversion
│   ├── block-builder.ts    # Block code generation
│   └── utils.ts            # Utility functions (naming, etc.)
└── tests/
    ├── fixtures/            # Test OpenAPI specs and configs
    └── generator.test.ts    # Test suite
```

### Dependencies

```json
{
  "devDependencies": {
    "@apidevtools/swagger-parser": "^10.1.0",  // OpenAPI parsing and dereferencing
    "openapi-types": "^12.1.3",                // TypeScript types for OpenAPI
    "yaml": "^2.3.4",                           // YAML config parsing
    "tsx": "^4.7.0",                            // TypeScript execution
    "prettier": "^3.6.2"                        // Code formatting
  }
}
```

## Implementation Details

### 1. Main Generator (generate.ts)

```typescript
interface GeneratorOptions {
  configPath: string;
  specPath: string;
  outputDir: string;
  verbose?: boolean;
}

class BlockGenerator {
  private openapi: OpenAPILoader;
  
  async generate(options: GeneratorOptions): Promise<void> {
    // 1. Load and dereference OpenAPI spec
    this.openapi = new OpenAPILoader();
    await this.openapi.load(options.specPath);
    
    // 2. Load and parse config
    const config = await this.loadConfig(options.configPath);
    
    // 3. Generate blocks for each config entry
    for (const [blockName, blockConfig] of Object.entries(config.blocks)) {
      const operation = this.openapi.findOperation(blockConfig.operationId);
      if (!operation) {
        throw new Error(`Operation ${blockConfig.operationId} not found in OpenAPI spec`);
      }
      
      const block = await this.generateBlock(
        blockName,
        blockConfig,
        operation
      );
      await this.writeBlock(block, options.outputDir);
    }
    
    // 4. Update blocks index
    await this.updateBlocksIndex(options.outputDir);
  }
}
```

### 2. OpenAPI Loader (openapi-loader.ts)

**Key Responsibilities:**
- Load and validate OpenAPI 3.0 specification using @apidevtools/swagger-parser
- Automatically dereference all $ref pointers
- Extract operation details (path, method, parameters, schemas)
- Provide clean interface to access operations and schemas

```typescript
import SwaggerParser from "@apidevtools/swagger-parser";
import { OpenAPIV3 } from "openapi-types";

interface OpenAPIOperation {
  operationId: string;
  path: string;
  method: string;
  summary?: string;
  description?: string;
  parameters: OpenAPIV3.ParameterObject[];
  requestBody?: OpenAPIV3.RequestBodyObject;
  responses: Record<string, OpenAPIV3.ResponseObject>;
}

class OpenAPILoader {
  private spec: OpenAPIV3.Document;
  
  async load(specPath: string): Promise<void> {
    // Dereference all $ref pointers for easier access
    this.spec = await SwaggerParser.dereference(specPath) as OpenAPIV3.Document;
  }
  
  findOperation(operationId: string): OpenAPIOperation | undefined {
    // Search through all paths and methods to find operation by ID
    for (const [path, pathItem] of Object.entries(this.spec.paths)) {
      for (const [method, operation] of Object.entries(pathItem)) {
        if (operation.operationId === operationId) {
          return {
            operationId,
            path,
            method,
            summary: operation.summary,
            description: operation.description,
            parameters: operation.parameters || [],
            requestBody: operation.requestBody,
            responses: operation.responses
          };
        }
      }
    }
  }
  
  getSchema(schemaPath: string): OpenAPIV3.SchemaObject {
    // Extract schema from dereferenced spec
    // Since spec is already dereferenced, we can directly access nested properties
  }
}
```

### 3. Config Parser (config-parser.ts)

**Config Schema:**
```yaml
blocks:
  blockName:
    operationId: string           # Required: OpenAPI operation ID
    description: string           # Optional: Override description
    category: string             # Optional: Block category
    requestBodySubpath: string   # Optional: Extract nested object
    excludeFields: string[]      # Optional: Fields to exclude
    fieldOverrides:              # Optional: Field customizations
      fieldName:
        name: string            # Display name
        description: string     # Field description
        required: boolean       # Override required status
    outputSchema:               # Optional: Custom output schema
      source: "response"       # or "custom"
      statusCode: 200          # Which response to use
      extractPath: string      # JSON path to extract
```

### 4. Type Converter (type-converter.ts)

**Conversion Rules:**

| OpenAPI Type | JSON Schema Type | TypeScript Type |
|-------------|------------------|-----------------|
| string | string | string |
| integer | number | number |
| number | number | number |
| boolean | boolean | boolean |
| array | array | T[] |
| object | object | Record<string, any> or interface |
| null | null | null |

**Special Handling:**
- **Enums with single value**: Automatically set, not exposed as config
- **Required fields**: Mapped to `required: true` in config
- **Nullable fields**: Handled with union types
- **Format hints**: date-time → string with description
- **Nested objects**: Flattened or preserved based on depth

```typescript
import { OpenAPIV3 } from "openapi-types";

class TypeConverter {
  openAPIToJSONSchema(schema: OpenAPIV3.SchemaObject): any {
    // Convert OpenAPI schema to JSON Schema
    // Since schemas are already dereferenced, this is straightforward
    const jsonSchema: any = { ...schema };
    
    // Remove OpenAPI-specific properties
    delete jsonSchema.discriminator;
    delete jsonSchema.xml;
    delete jsonSchema.externalDocs;
    delete jsonSchema.example;
    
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
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  
  extractFieldsFromSchema(
    schema: OpenAPIV3.SchemaObject,
    excludeList: string[] = []
  ): Map<string, FieldConfig> {
    // Extract fields from object schema, handling nested properties
    const fields = new Map();
    
    if (schema.type === 'object' && schema.properties) {
      for (const [key, propSchema] of Object.entries(schema.properties)) {
        if (excludeList.includes(key)) continue;
        if (this.shouldExcludeField(propSchema as OpenAPIV3.SchemaObject)) continue;
        
        fields.set(key, {
          name: this.convertFieldName(key),
          description: (propSchema as any).description,
          type: this.openAPIToJSONSchema(propSchema as OpenAPIV3.SchemaObject),
          required: schema.required?.includes(key) || false
        });
      }
    }
    
    return fields;
  }
}
```

### 5. Block Builder (block-builder.ts)

**Generated Block Structure:**
```typescript
import { AppBlock, events } from "@slflows/sdk/v1";

export const blockName: AppBlock = {
  name: "Human Readable Name",
  description: "Block description from config or OpenAPI",
  category: "Category Name",
  
  inputs: {
    default: {
      name: "Execute",
      description: "Trigger the operation",
      config: {
        // All fields as input config
        fieldName: {
          name: "Field Display Name",
          description: "Field description",
          type: "string", // or complex type
          required: true/false,
        }
      },
      async onEvent(input) {
        const { apiKey, baseUrl } = input.app.config;
        const config = input.event.inputConfig;
        
        // Build request
        const url = buildUrl(baseUrl, path, pathParams);
        const headers = {
          "Authorization": `Token token=${apiKey}`,
          "Content-Type": "application/json",
          "Accept": "application/vnd.pagerduty+json;version=2"
        };
        
        // Handle request body
        const body = buildRequestBody(config);
        
        // Make API call
        const response = await fetch(url, {
          method: method,
          headers,
          body: JSON.stringify(body)
        });
        
        if (!response.ok) {
          const error = await response.text();
          throw new Error(`PagerDuty API error: ${error}`);
        }
        
        const data = await response.json();
        await events.emit(data);
      }
    }
  },
  
  outputs: {
    default: {
      name: "Response",
      description: "API response data",
      default: true,
      type: responseSchema // Generated from OpenAPI
    }
  }
};
```

**Key Generation Features:**
- Path parameter interpolation
- Request body construction with subpath extraction
- Automatic exclusion of single-value enums
- Field name transformation (snake_case → Title Case)
- Comprehensive error handling
- Type-safe output schemas

### 6. Special Cases Handling

#### Path Parameters
```typescript
// OpenAPI: /incidents/{id}
// Becomes config field:
{
  id: {
    name: "Incident ID",
    description: "The ID of the incident",
    type: "string",
    required: true
  }
}

// In onEvent:
const url = `${baseUrl}/incidents/${config.id}`;
```

#### Request Body Subpath
```typescript
// Config: requestBodySubpath: "incident"
// API expects: { incident: { title: "...", ... } }
// Config exposes: title, service_id, etc. directly

// In onEvent:
const body = config.requestBodySubpath 
  ? { [config.requestBodySubpath]: buildBody(config) }
  : buildBody(config);
```

#### Single-Value Enums
```typescript
// OpenAPI: type: { enum: ["incident"] }
// Automatically set, not exposed in config
const body = {
  type: "incident", // Hardcoded
  ...userProvidedFields
};
```

## Build Integration

### Package.json Scripts
```json
{
  "scripts": {
    "generate-blocks": "tsx generator/generate.ts",
    "prebuild": "npm run generate-blocks",
    "build": "npm run typecheck && npm run bundle",
    "clean-generated": "rm -rf blocks/generated"
  }
}
```

### Blocks Index Management
```typescript
// blocks/index.ts (generated section)
import { exampleBlock } from "./exampleBlock";

// START GENERATED BLOCKS - DO NOT EDIT
import { createIncident } from "./generated/createIncident.generated";
import { getIncident } from "./generated/getIncident.generated";
// END GENERATED BLOCKS

export const blocks = {
  example: exampleBlock,
  // START GENERATED EXPORTS - DO NOT EDIT
  createIncident,
  getIncident,
  // END GENERATED EXPORTS
} as const;
```

## Testing Strategy

### Unit Tests
- OpenAPI loader: Operation finding, schema extraction
- Config parser: YAML validation, override application
- Type converter: Type mapping, field name conversion, single-enum detection
- Block builder: Code generation, path parameter handling, request body wrapping

### Integration Tests
- Generate blocks from sample specs
- Compare against expected outputs
- Validate TypeScript compilation
- Test runtime behavior with mock API
- Verify @apidevtools/swagger-parser handles complex specs correctly

### Validation
```typescript
// Post-generation validation
async function validateGeneratedBlocks(dir: string): Promise<void> {
  // 1. TypeScript compilation check
  const { exitCode } = await exec("npm run typecheck");
  
  // 2. Check for required imports
  // 3. Validate block structure
  // 4. Ensure no duplicate block names
}
```

## Configuration Examples

### Simple GET Operation
```yaml
blocks:
  getIncident:
    operationId: getIncident
    description: Retrieve incident details by ID
    category: Incidents
```

### Complex POST with Nested Body
```yaml
blocks:
  createIncident:
    operationId: createIncident
    description: Create a new PagerDuty incident
    category: Incidents
    requestBodySubpath: incident
    excludeFields:
      # shouldn't need to be specified here, generator should detect this out of the box.
      - type  # Always "incident"
    fieldOverrides:
      urgency:
        name: "Priority Level"
        description: "Incident urgency (high or low)"
```

## Error Handling

### Generator Errors
- Invalid OpenAPI spec: Clear error with spec location
- Missing operation: List available operations
- Invalid config: Schema validation with helpful messages
- File write errors: Permission and path checks

### Generated Block Errors
- API authentication failures
- Invalid input validation
- Network errors with retry logic
- Response parsing with fallbacks

## Future Enhancements

1. **Pagination Support**: Auto-generate paginated list operations
2. **Webhook Blocks**: Generate subscription blocks for PagerDuty webhooks
3. **Batch Operations**: Combine multiple API calls efficiently
4. **Response Transformations**: Config-driven response shaping
5. **Custom Validators**: Field-level validation functions
6. **Rate Limiting**: Built-in rate limit handling
7. **Caching**: Optional response caching for read operations
8. **Incremental Generation**: Only regenerate changed blocks

## Benefits of Using @apidevtools/swagger-parser

1. **Automatic Reference Resolution**: The library handles all `$ref` pointers automatically, including circular references and external file references.
2. **Validation**: Built-in validation against OpenAPI 3.0 schema ensures spec correctness.
3. **Error Handling**: Comprehensive error messages for invalid specs or missing references.
4. **Performance**: Optimized parsing and caching of resolved references.
5. **Maintenance**: Actively maintained library that keeps up with OpenAPI specification updates.
6. **Simplicity**: Reduces our codebase by ~500 lines by eliminating custom parsing logic.

## Maintenance Considerations

- **Version Tracking**: Include OpenAPI spec version in generated files
- **Deprecation Handling**: Warn about deprecated operations
- **Breaking Changes**: Detect and report breaking API changes
- **Documentation Updates**: Auto-generate block documentation
- **Migration Support**: Handle schema evolution gracefully
- **Library Updates**: Keep @apidevtools/swagger-parser updated for latest OpenAPI support
