import { EventEmitter } from "node:events";

type RunEventPayload = {
  type: string;
  runId: string;
  payload: Record<string, unknown>;
};

const emitter = new EventEmitter();
emitter.setMaxListeners(100);

export function publishRunEvent(runId: string, type: string, payload: Record<string, unknown>): void {
  emitter.emit(`run:${runId}`, {
    type,
    runId,
    payload
  } satisfies RunEventPayload);
}

export function subscribeToRunEvents(runId: string, listener: (event: RunEventPayload) => void): () => void {
  const eventName = `run:${runId}`;
  emitter.on(eventName, listener);

  return () => {
    emitter.off(eventName, listener);
  };
}
