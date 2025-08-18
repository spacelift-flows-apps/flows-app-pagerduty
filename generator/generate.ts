#!/usr/bin/env tsx

import * as fs from "fs/promises";
import * as path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { OpenAPILoader } from "./lib/openapi-loader.js";
import { ConfigParser } from "./lib/config-parser.js";
import { BlockBuilder } from "./lib/block-builder.js";
import { toCamelCase } from "./lib/utils.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface GeneratorOptions {
  configPath: string;
  specPath: string;
  outputDir: string;
  verbose?: boolean;
}

class BlockGenerator {
  private openapi: OpenAPILoader;
  private configParser: ConfigParser;
  private blockBuilder!: BlockBuilder;

  constructor() {
    this.openapi = new OpenAPILoader();
    this.configParser = new ConfigParser();
  }

  async generate(options: GeneratorOptions): Promise<void> {
    console.log("🚀 Starting block generation...");

    // 1. Load and dereference OpenAPI spec
    console.log("📖 Loading OpenAPI specification...");
    await this.openapi.load(options.specPath);
    console.log("✅ OpenAPI spec loaded successfully");

    // 2. Load and parse config
    console.log("⚙️  Loading configuration...");
    const config = await this.configParser.loadConfig(options.configPath);
    console.log(`✅ Found ${Object.keys(config.blocks).length} blocks to generate`);

    // Initialize block builder with reference types
    this.blockBuilder = new BlockBuilder(config.referenceTypes || []);

    // 3. Ensure output directory exists
    console.log(`📁 Creating output directory: ${options.outputDir}`);
    await fs.mkdir(options.outputDir, { recursive: true });

    // 4. Generate blocks for each config entry
    const generatedBlocks: string[] = [];
    
    for (const [blockName, blockConfig] of Object.entries(config.blocks)) {
      console.log(`\n📝 Generating block: ${blockName}`);
      
      const operation = this.openapi.findOperation(blockConfig.operationId);
      if (!operation) {
        console.error(
          `❌ Operation ${blockConfig.operationId} not found in OpenAPI spec`
        );
        continue;
      }

      try {
        const blockCode = await this.blockBuilder.generateBlock(
          blockName,
          blockConfig,
          operation
        );
        
        const fileName = `${toCamelCase(blockName)}.gen.ts`;
        const filePath = path.join(options.outputDir, fileName);
        
        console.log(`   Writing to: ${filePath}`);
        await fs.writeFile(filePath, blockCode, "utf-8");
        generatedBlocks.push(toCamelCase(blockName));
        
        console.log(`✅ Generated ${fileName}`);
      } catch (error) {
        console.error(`❌ Failed to generate block ${blockName}:`, error);
      }
    }

    // 5. Update blocks index
    if (generatedBlocks.length > 0) {
      console.log("\n📋 Updating blocks index...");
      await this.updateBlocksIndex(generatedBlocks);
      console.log("✅ Blocks index updated");
    }

    console.log(`\n✨ Generation complete! Generated ${generatedBlocks.length} blocks.`);
  }

  private async updateBlocksIndex(generatedBlocks: string[]): Promise<void> {
    const indexPath = path.join(__dirname, "../blocks/index.ts");
    
    // Read existing index file
    let indexContent: string;
    try {
      indexContent = await fs.readFile(indexPath, "utf-8");
    } catch {
      // If index doesn't exist, create a basic one
      indexContent = `import { exampleBlock } from "./exampleBlock";

export const blocks = {
  example: exampleBlock,
} as const;

export { exampleBlock };
`;
    }

    // Check if we already have generated sections
    const hasGeneratedImports = indexContent.includes(
      "// START GENERATED IMPORTS"
    );
    const hasGeneratedExports = indexContent.includes(
      "// START GENERATED EXPORTS"
    );

    if (!hasGeneratedImports || !hasGeneratedExports) {
      // Add generated sections if they don't exist
      
      // Add imports after the existing imports
      const importLines = generatedBlocks
        .map(
          (block) =>
            `import { ${block} } from "./generated/${block}.gen.js";`
        )
        .join("\n");

      const generatedImportSection = `
// START GENERATED IMPORTS - DO NOT EDIT
${importLines}
// END GENERATED IMPORTS`;

      // Find where to insert imports (after last import statement)
      const lastImportIndex = indexContent.lastIndexOf("import ");
      if (lastImportIndex !== -1) {
        const endOfLastImport = indexContent.indexOf("\n", lastImportIndex);
        indexContent =
          indexContent.slice(0, endOfLastImport + 1) +
          generatedImportSection +
          indexContent.slice(endOfLastImport + 1);
      }

      // Add exports to the blocks object
      const exportLines = generatedBlocks
        .map((block) => `  ${block},`)
        .join("\n");

      // Find the blocks object and add generated exports
      const blocksIndex = indexContent.indexOf("export const blocks = {");
      if (blocksIndex !== -1) {
        const closingBrace = indexContent.indexOf("} as const", blocksIndex);
        if (closingBrace !== -1) {
          const beforeClose = indexContent.slice(0, closingBrace);
          const afterClose = indexContent.slice(closingBrace);
          
          indexContent = `${beforeClose}  // START GENERATED EXPORTS - DO NOT EDIT
${exportLines}
  // END GENERATED EXPORTS
${afterClose}`;
        }
      }
    } else {
      // Update existing generated sections
      
      // Update imports
      const importLines = generatedBlocks
        .map(
          (block) =>
            `import { ${block} } from "./generated/${block}.gen.js";`
        )
        .join("\n");

      indexContent = indexContent.replace(
        /\/\/ START GENERATED IMPORTS - DO NOT EDIT[\s\S]*?\/\/ END GENERATED IMPORTS/,
        `// START GENERATED IMPORTS - DO NOT EDIT
${importLines}
// END GENERATED IMPORTS`
      );

      // Update exports
      const exportLines = generatedBlocks
        .map((block) => `  ${block},`)
        .join("\n");

      indexContent = indexContent.replace(
        /\/\/ START GENERATED EXPORTS - DO NOT EDIT[\s\S]*?\/\/ END GENERATED EXPORTS/,
        `// START GENERATED EXPORTS - DO NOT EDIT
${exportLines}
  // END GENERATED EXPORTS`
      );
    }

    await fs.writeFile(indexPath, indexContent, "utf-8");
  }
}

// Main execution
async function main() {
  const generator = new BlockGenerator();

  const options: GeneratorOptions = {
    configPath: path.join(__dirname, "config.yaml"),
    specPath: path.join(__dirname, "openapiv3.json"),
    outputDir: path.join(__dirname, "../blocks/generated"),
    verbose: process.argv.includes("--verbose"),
  };

  try {
    await generator.generate(options);
    process.exit(0);
  } catch (error) {
    console.error("❌ Generation failed:", error);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}