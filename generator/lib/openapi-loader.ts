import SwaggerParser from "@apidevtools/swagger-parser";
import { OpenAPIV3 } from "openapi-types";

export interface OpenAPIOperation {
  operationId: string;
  path: string;
  method: string;
  summary?: string;
  description?: string;
  parameters: OpenAPIV3.ParameterObject[];
  requestBody?: OpenAPIV3.RequestBodyObject;
  responses: Record<string, OpenAPIV3.ResponseObject>;
  security?: OpenAPIV3.SecurityRequirementObject[];
}

export class OpenAPILoader {
  private spec!: OpenAPIV3.Document;

  async load(specPath: string): Promise<void> {
    // Dereference all $ref pointers for easier access
    this.spec = (await SwaggerParser.dereference(
      specPath
    )) as OpenAPIV3.Document;
  }

  findOperation(operationId: string): OpenAPIOperation | undefined {
    // Search through all paths and methods to find operation by ID
    for (const [path, pathItem] of Object.entries(this.spec.paths || {})) {
      if (!pathItem || typeof pathItem === "string") continue;

      for (const method of [
        "get",
        "put",
        "post",
        "delete",
        "options",
        "head",
        "patch",
        "trace",
      ] as const) {
        const operation = pathItem[method];
        if (operation && operation.operationId === operationId) {
          return {
            operationId,
            path,
            method,
            summary: operation.summary,
            description: operation.description,
            parameters: (operation.parameters || []) as OpenAPIV3.ParameterObject[],
            requestBody: operation.requestBody as OpenAPIV3.RequestBodyObject,
            responses: operation.responses as Record<
              string,
              OpenAPIV3.ResponseObject
            >,
            security: operation.security,
          };
        }
      }
    }
    return undefined;
  }

  getSpec(): OpenAPIV3.Document {
    return this.spec;
  }
}