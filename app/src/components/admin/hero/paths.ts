/* eslint-disable @typescript-eslint/no-explicit-any -- hero content is a nested document whose shape follows the field list */
/** Read and write nested values by paths such as "stops.2.title". */
import type { Field } from "@/components/HomeHero/registry";

export function getIn(value: any, path: string): any {
  return path.split(".").reduce((current, key) => current?.[key], value);
}

/** A copy of `value` with one nested value replaced; the rest is shared. */
export function setIn<T>(value: T, path: string, next: unknown): T {
  const [key, ...rest] = path.split(".");
  const copy: any = Array.isArray(value) ? [...value] : { ...value };
  copy[key] = rest.length ? setIn(copy[key], rest.join("."), next) : next;
  return copy;
}

/** The field definition behind a path, following list indexes. */
export function fieldAt(fields: Field[], path: string): Field | undefined {
  const [key, ...rest] = path.split(".");
  const field = fields.find((f) => f.key === key);
  if (!field || !rest.length) return field;
  if (field.type === "strings") return { type: "text", key: rest[0], label: field.label, max: field.max };
  if (field.type !== "list") return undefined;
  return fieldAt(field.fields, rest.slice(1).join("."));
}

export const linkOk = (value: string) => !value || /^([/#?](?!\/)|https?:\/\/[^/])/i.test(value);
