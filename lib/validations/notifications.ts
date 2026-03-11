import { z } from "zod";

export const notificationSchema = z.object({
  id: z.string(),
  type: z.enum(["SYSTEM", "SECURITY", "JOB"]),
  message: z.string(),
  severity: z.enum(["LOW", "HIGH"]),
  isRead: z.boolean(),
  createdAt: z.coerce.date(),
});
export type NotificationRecord = z.infer<typeof notificationSchema>;

export const notificationsResponseSchema = z.object({
  notifications: z.array(notificationSchema),
  count: z.number().int().min(0),
});
export type NotificationsResponse = z.infer<typeof notificationsResponseSchema>;
