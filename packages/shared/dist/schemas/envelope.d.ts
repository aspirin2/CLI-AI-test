import { z } from "zod";
export declare const envelopeSchema: z.ZodObject<{
    runId: z.ZodString;
    taskId: z.ZodString;
    fromAgent: z.ZodString;
    toAgent: z.ZodString;
    intent: z.ZodString;
    goal: z.ZodString;
    constraints: z.ZodArray<z.ZodString, "many">;
    doneDefinition: z.ZodArray<z.ZodString, "many">;
    inputArtifacts: z.ZodArray<z.ZodString, "many">;
    priority: z.ZodEnum<["normal", "high"]>;
    requiresHumanApproval: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    runId: string;
    taskId: string;
    fromAgent: string;
    toAgent: string;
    intent: string;
    goal: string;
    constraints: string[];
    doneDefinition: string[];
    inputArtifacts: string[];
    priority: "normal" | "high";
    requiresHumanApproval: boolean;
}, {
    runId: string;
    taskId: string;
    fromAgent: string;
    toAgent: string;
    intent: string;
    goal: string;
    constraints: string[];
    doneDefinition: string[];
    inputArtifacts: string[];
    priority: "normal" | "high";
    requiresHumanApproval: boolean;
}>;
export type Envelope = z.infer<typeof envelopeSchema>;
