import { copyFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function extractRegistryIds(source) {
  const match = source.match(/const toolRegistry:\s*Record<string,\s*ComponentType>\s*=\s*\{([\s\S]*?)\n\};/);
  if (!match) throw new Error("Could not find toolRegistry in src/tools/registry.tsx");

  return [...match[1].matchAll(/^\s*(?:"([a-z0-9-]+)"|([a-zA-Z_$][\w$]*))\s*:/gm)]
    .map((entry) => entry[1] ?? entry[2]);
}

function extractToolMetadata(source) {
  const gradeToolsSource = source.match(/export const tools:\s*MathTool\[\]\s*=\s*\[([\s\S]*?)\n\];/)?.[1];
  const commonToolsSource = source.match(/const commonToolTemplates:[\s\S]*?=\s*\[([\s\S]*?)\n\];/)?.[1];
  if (!gradeToolsSource || !commonToolsSource) {
    throw new Error("Could not find grade/common tool data in src/data/tools.ts");
  }

  const gradeTools = [...gradeToolsSource.matchAll(/\{\s*id:\s*"([a-z0-9-]+)"\s*,\s*gradeId:\s*(\d+)/g)]
    .map((entry) => ({ id: entry[1], gradeId: Number(entry[2]) }));
  const commonToolIds = [...commonToolsSource.matchAll(/\bid:\s*"([a-z0-9-]+)"/g)]
    .map((entry) => entry[1]);

  if (!gradeTools.length || !commonToolIds.length) {
    throw new Error("No grade or common tool IDs were found in src/data/tools.ts");
  }
  return { gradeTools, commonToolIds };
}

export function getStaticRoutes(registrySource, toolsSource) {
  const registryIds = extractRegistryIds(registrySource);
  const { gradeTools, commonToolIds } = extractToolMetadata(toolsSource);
  const sourceIds = new Set([...gradeTools.map(({ id }) => id), ...commonToolIds]);
  const missingMetadata = registryIds.filter((id) => !sourceIds.has(id));
  if (missingMetadata.length) {
    throw new Error(`Tool registry IDs missing from src/data/tools.ts: ${missingMetadata.join(", ")}`);
  }

  const routes = new Set(["/board", "/samasarv"]);
  for (const id of registryIds) routes.add(`/tool/${id}`);

  const gradeIds = [...new Set(gradeTools.map(({ gradeId }) => gradeId))].sort((a, b) => a - b);
  for (const gradeId of gradeIds) {
    const idsForGrade = new Set([
      ...gradeTools.filter((tool) => tool.gradeId === gradeId).map((tool) => tool.id),
      ...commonToolIds,
    ]);
    for (const id of idsForGrade) routes.add(`/grade/${gradeId}/tool/${id}`);
  }
  return [...routes].sort();
}

export async function generateRouteIndexes(distDir, routes) {
  const sourceIndex = path.join(distDir, "index.html");
  const source = await readFile(sourceIndex, "utf8");
  if (!source.includes("/sama-board-source/assets/")) {
    throw new Error("dist/index.html does not contain the expected GitHub Pages asset base");
  }

  for (const route of routes) {
    if (!/^\/(?:board|samasarv|tool\/[a-z0-9-]+|grade\/[1-6]\/tool\/[a-z0-9-]+)$/.test(route)) {
      throw new Error(`Refusing to generate an unsupported static route: ${route}`);
    }
    const outputDir = path.join(distDir, ...route.slice(1).split("/"));
    await mkdir(outputDir, { recursive: true });
    await copyFile(sourceIndex, path.join(outputDir, "index.html"));
  }
  return routes.length;
}

async function main() {
  const [registrySource, toolsSource] = await Promise.all([
    readFile(path.join(projectRoot, "src/tools/registry.tsx"), "utf8"),
    readFile(path.join(projectRoot, "src/data/tools.ts"), "utf8"),
  ]);
  const routes = getStaticRoutes(registrySource, toolsSource);
  const count = await generateRouteIndexes(path.join(projectRoot, "dist"), routes);
  console.log(`Generated ${count} GitHub Pages route index files.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
