const UUID_SHAPE_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_SHAPE_PATTERN.test(value.trim());
}

export function requireUuid(value: string, context: string): string {
  const trimmed = value.trim();
  if (!isValidUuid(trimmed)) {
    throw new Error(`Invalid UUID for ${context}.`);
  }
  return trimmed;
}
