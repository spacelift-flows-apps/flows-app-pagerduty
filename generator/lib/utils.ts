export function toCamelCase(str: string): string {
  return str
    .split("_")
    .map((word, index) =>
      index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join("");
}

export function toTitleCase(str: string): string {
  return str
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function extractPathParams(path: string): string[] {
  const params: string[] = [];
  const regex = /\{([^}]+)\}/g;
  let match;
  while ((match = regex.exec(path)) !== null) {
    params.push(match[1]);
  }
  return params;
}

export function interpolatePath(path: string, params: Record<string, string>): string {
  let interpolated = path;
  for (const [key, value] of Object.entries(params)) {
    interpolated = interpolated.replace(`{${key}}`, value);
  }
  return interpolated;
}

export function formatCode(code: string): string {
  // Basic code formatting - in production, we'd use prettier programmatically
  return code;
}