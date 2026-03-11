import { z } from "zod";

export const logLevelSchema = z.enum(["INFO", "WARN", "ERROR"]);
export type LogLevel = z.infer<typeof logLevelSchema>;

export const logSchema = z.object({
  id: z.string(),
  level: logLevelSchema,
  method: z.string(),
  path: z.string(),
  status: z.number().int(),
  duration: z.number().int(),
  timestamp: z.coerce.date(),
  ip: z.string(),
  userId: z.string().nullable(),
  metadata: z.unknown().nullable(),
});
export type LogRecord = z.infer<typeof logSchema>;

export const logsResponseSchema = z.object({
  logs: z.array(logSchema),
  count: z.number().int().min(0),
});
export type LogsResponse = z.infer<typeof logsResponseSchema>;

export const logsSearchParamsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  level: logLevelSchema.optional(),
  status: z.coerce.number().int().optional(),
});
export type LogsSearchParams = z.infer<typeof logsSearchParamsSchema>;
