import { describe, expect, it } from "vitest";
import { envelopeSchema } from "./envelope";
describe("envelopeSchema", () => {
    it("accepts the required structured envelope payload", () => {
        const result = envelopeSchema.safeParse({
            runId: "run_1",
            taskId: "task_1",
            fromAgent: "planner",
            toAgent: "researcher",
            intent: "collect_pricing_facts",
            goal: "競合3社の価格情報を出典付きで集める",
            constraints: ["出典必須", "憶測禁止"],
            doneDefinition: ["最低3社", "各社1つ以上の出典"],
            inputArtifacts: ["artifact_1"],
            priority: "high",
            requiresHumanApproval: false
        });
        expect(result.success).toBe(true);
    });
    it("rejects an incomplete envelope payload", () => {
        const result = envelopeSchema.safeParse({
            runId: "run_1",
            taskId: "",
            fromAgent: "planner"
        });
        expect(result.success).toBe(false);
    });
});
