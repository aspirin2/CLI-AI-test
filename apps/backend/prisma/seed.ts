import { PrismaClient, RunStatus, TaskStatus } from "@prisma/client";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

type DemoTask = {
  assignedAgentId: string;
  status: TaskStatus;
  goal: string;
  constraints: string[];
  doneDefinition: string[];
};

type DemoArtifact = {
  type: string;
  title: string;
  content: string;
  metadata: Record<string, unknown>;
  createdByAgentId: string | null;
  isFinal?: boolean;
};

type DemoMessage = {
  agentId: string;
  visibleText: string;
  internalEnvelope: Record<string, unknown>;
};

type DemoEvent = {
  eventType: string;
  payload: Record<string, unknown>;
};

type DemoApproval = {
  stage: string;
  status: string;
  comment: string;
  decidedBy: string;
};

type DemoEvidence = {
  sourceType: string;
  sourceRef: string;
  quoteOrSummary: string;
  confidenceScore: number;
};

type DemoRun = {
  id: string;
  title: string;
  userPrompt: string;
  normalizedIntent: string;
  status: RunStatus;
  currentStage: string;
  tasks: DemoTask[];
  artifacts: DemoArtifact[];
  messages: DemoMessage[];
  events: DemoEvent[];
  approvals: DemoApproval[];
  evidence: DemoEvidence[];
};

type DemoRunFile = {
  runs: DemoRun[];
};

type SampleUseCase = {
  id: string;
  sources: Array<{ ref: string; summary: string; confidence: number }>;
};

type SampleDataFile = {
  useCases: SampleUseCase[];
};

type CaptureSeedFile = {
  recommendedRunOrder: string[];
  focusPanels: string[];
  notes: string[];
};

const prisma = new PrismaClient();

const agents = [
  { id: "akari", name: "灯", role: "intake", personaStyle: "柔らかく導入" },
  { id: "tsuzuri", name: "綴", role: "planner", personaStyle: "整理して順序化" },
  { id: "fukuro", name: "梟", role: "researcher", personaStyle: "短く事実重視" },
  { id: "ren", name: "錬", role: "tooling", personaStyle: "実行結果中心" },
  { id: "shiori", name: "栞", role: "evidence", personaStyle: "穏やかで厳密" },
  { id: "tsumugi", name: "紡", role: "synthesizer", personaStyle: "伝わる言葉で統合" },
  { id: "kusabi", name: "楔", role: "critic", personaStyle: "短く鋭い建設指摘" }
] as const;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function readJsonFile<T>(relativePath: string): Promise<T> {
  const filePath = path.resolve(__dirname, relativePath);
  const body = await readFile(filePath, "utf8");
  return JSON.parse(body) as T;
}

function buildSampleEvidenceMap(sampleData: SampleDataFile): Map<string, DemoEvidence[]> {
  return new Map(
    sampleData.useCases.map((useCase) => [
      useCase.id,
      useCase.sources.map((source) => ({
        sourceType: "mock_document",
        sourceRef: source.ref,
        quoteOrSummary: source.summary,
        confidenceScore: source.confidence
      }))
    ])
  );
}

async function seedRun(runTemplate: DemoRun, sampleEvidenceMap: Map<string, DemoEvidence[]>, captureSeed: CaptureSeedFile): Promise<void> {
  const run = await prisma.run.create({
    data: {
      title: runTemplate.title,
      userPrompt: runTemplate.userPrompt,
      normalizedIntent: runTemplate.normalizedIntent,
      status: runTemplate.status,
      currentStage: runTemplate.currentStage
    }
  });

  await prisma.task.createMany({
    data: runTemplate.tasks.map((task) => ({
      runId: run.id,
      assignedAgentId: task.assignedAgentId,
      status: task.status,
      goal: task.goal,
      constraints: task.constraints,
      doneDefinition: task.doneDefinition,
      inputArtifactIds: [],
      outputArtifactIds: []
    }))
  });

  let finalArtifactId: string | null = null;
  for (const artifact of runTemplate.artifacts) {
    const created = await prisma.artifact.create({
      data: {
        runId: run.id,
        type: artifact.type,
        title: artifact.title,
        content: artifact.content,
        metadata: {
          ...artifact.metadata,
          captureHint: {
            recommendedRunOrder: captureSeed.recommendedRunOrder,
            focusPanels: captureSeed.focusPanels,
            notes: captureSeed.notes
          }
        },
        createdByAgentId: artifact.createdByAgentId
      }
    });

    if (artifact.isFinal) {
      finalArtifactId = created.id;
    }
  }

  await prisma.message.createMany({
    data: runTemplate.messages.map((message) => ({
      runId: run.id,
      agentId: message.agentId,
      visibleText: message.visibleText,
      internalEnvelope: message.internalEnvelope
    }))
  });

  const mergedEvidence = [
    ...runTemplate.evidence,
    ...(sampleEvidenceMap.get(runTemplate.id) ?? [])
  ];

  await prisma.evidence.createMany({
    data: mergedEvidence.map((item) => ({
      runId: run.id,
      sourceType: item.sourceType,
      sourceRef: item.sourceRef,
      quoteOrSummary: item.quoteOrSummary,
      confidenceScore: item.confidenceScore
    }))
  });

  await prisma.eventLog.createMany({
    data: runTemplate.events.map((eventItem) => ({
      runId: run.id,
      eventType: eventItem.eventType,
      payload: eventItem.payload
    }))
  });

  if (runTemplate.approvals.length > 0) {
    await prisma.approval.createMany({
      data: runTemplate.approvals.map((approval) => ({
        runId: run.id,
        stage: approval.stage,
        status: approval.status,
        comment: approval.comment,
        decidedBy: approval.decidedBy
      }))
    });
  }

  if (finalArtifactId !== null) {
    await prisma.run.update({
      where: { id: run.id },
      data: { finalArtifactId }
    });
  }
}

async function main(): Promise<void> {
  const demoData = await readJsonFile<DemoRunFile>("../../../data/demo/initial-runs.json");
  const sampleData = await readJsonFile<SampleDataFile>("../../../data/sample/use-cases.json");
  const captureSeed = await readJsonFile<CaptureSeedFile>("../../../data/capture/screenshot-seed.json");

  for (const agent of agents) {
    await prisma.agent.upsert({
      where: { id: agent.id },
      update: agent,
      create: agent
    });
  }

  await prisma.run.deleteMany({
    where: {
      title: {
        startsWith: "[Seed]"
      }
    }
  });

  const sampleEvidenceMap = buildSampleEvidenceMap(sampleData);

  for (const runTemplate of demoData.runs) {
    await seedRun(runTemplate, sampleEvidenceMap, captureSeed);
  }

  console.log("Seed complete:", demoData.runs.map((run) => run.title).join(", "));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
