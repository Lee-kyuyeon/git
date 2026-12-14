/** Chat pipelines return messages, while text pipelines return a string. */
export function assistantModelText(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return undefined;
  const last: unknown = value[value.length - 1];
  if (!last || typeof last !== 'object') return undefined;
  const message = last as { role?: unknown; content?: unknown };
  return message.role === 'assistant' && typeof message.content === 'string' ? message.content : undefined;
}
