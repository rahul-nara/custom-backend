import { z } from "zod";

export const topSlowEndpointSchema = z.object({
  path: z.string(),
  avgDuration: z.number(),
  count: z.number().int(),
});
export type TopSlowEndpoint = z.infer<typeof topSlowEndpointSchema>;

export const reportsResponseSchema = z.object({
  successRate: z.number().min(0).max(100),
  p95LatencyMs: z.number().min(0),
  top5SlowestEndpoints: z.array(topSlowEndpointSchema).max(5),
});
export type ReportsResponse = z.infer<typeof reportsResponseSchema>;
