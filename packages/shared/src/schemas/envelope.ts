import { z } from "zod";

export const envelopeSchema = z.object({
  runId: z.string().min(1),
  taskId: z.string().min(1),
  fromAgent: z.string().min(1),
  toAgent: z.string().min(1),
  intent: z.string().min(1),
  goal: z.string().min(1),
  constraints: z.array(z.string()),
  doneDefinition: z.array(z.string()),
  inputArtifacts: z.array(z.string()),
  priority: z.enum(["normal", "high"]),
  requiresHumanApproval: z.boolean()
});

export type Envelope = z.infer<typeof envelopeSchema>;
