import * as yaml from "yaml";
import * as fs from "fs/promises";

export interface FieldOverride {
  name?: string;
  description?: string;
  required?: boolean;
}

export interface BlockConfig {
  operationId: string;
  description?: string;
  category?: string;
  requestBodySubpath?: string;
  excludeFields?: string[];
  fieldOverrides?: Record<string, FieldOverride>;
  outputSchema?: {
    source: "response" | "custom";
    statusCode?: number;
    extractPath?: string;
  };
}

export interface GeneratorConfig {
  referenceTypes?: string[];
  blocks: Record<string, BlockConfig>;
}

export class ConfigParser {
  async loadConfig(configPath: string): Promise<GeneratorConfig> {
    const configContent = await fs.readFile(configPath, "utf-8");
    const config = yaml.parse(configContent) as GeneratorConfig;

    // Validate config structure
    if (!config.blocks || typeof config.blocks !== "object") {
      throw new Error("Config must have a 'blocks' object");
    }

    for (const [blockName, blockConfig] of Object.entries(config.blocks)) {
      if (!blockConfig.operationId) {
        throw new Error(
          `Block '${blockName}' must have an 'operationId' field`
        );
      }
    }

    return config;
  }
}