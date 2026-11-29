import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDB, LEARNER_STATE_KEY, queueMutation } from "../../lib/persistence/db";
import {
  migrateGuestToAccount,
  retryFailedSyncOperations,
  syncQueue,
} from "../../lib/persistence/sync";
import { INITIAL_LEARNER_STATE } from "../context/LearnerContext";
import { createInitialWordState } from "../../features/gamification/sm2";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  write: vi.fn(),
  rpc: vi.fn(),
  select: vi.fn(),
}));
vi.mock("../../lib/supabase/client", () => ({
  supabase: {
    auth: { getSession: mocks.session },
    rpc: mocks.rpc,
    from: (table: string) => ({
      select: () => ({ eq: () => mocks.select(table) }),
      update: () => ({ eq: mocks.write }),
      upsert: mocks.write,
      delete: () => ({ eq: mocks.write }),
    }),
  },
}));

beforeEach(async () => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({ data: { session: { user: { id: "alice" } } }, error: null });
  mocks.select.mockResolvedValue({ data: null, error: null });
  mocks.write.mockImplementation(async () => {
    // A real task boundary would close an IDB transaction held across this request.
    await new Promise((resolve) => setTimeout(resolve, 1));
    return { error: null };
  });
  const db = (await getDB())!;
  await db.clear("mutation_queue");
  await db.clear("sync_metadata");
  await db.clear("learner_state");
});

describe("account sync queue", () => {
  it("uploads specialist checkpoints with their stable operation ID", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    const payload = {
      track: "conversation" as const,
      lessonId: "unit-01",
      state: {
        status: "in-progress" as const,
        currentStage: 0,
        completedStages: ["warmup" as const],
        notes: "My reflection",
        updatedAt: "2026-10-23T10:00:00Z",
      },
    };
    await queueMutation("specialist_progress", payload);
    const [operation] = await db.getAll("mutation_queue");
    mocks.rpc.mockResolvedValue({ data: payload.state, error: null });
    await syncQueue();
    expect(mocks.rpc).toHaveBeenCalledWith("save_specialist_progress", {
      operation_id: operation.id,
      expected_user: "alice",
      track_name: "conversation",
      lesson_id: "unit-01",
      progress_state: payload.state,
    });
    expect(await db.count("mutation_queue")).toBe(0);
  });
  it("keeps specialist data queued with a visible setup failure until the backend is ready", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await queueMutation("specialist_progress", {
      track: "business",
      lessonId: "unit-01",
      state: {
        status: "in-progress",
        currentStage: 0,
        completedStages: [],
        updatedAt: "2026-10-23T10:00:00Z",
      },
    });
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST202" } });
    await syncQueue();
    expect((await db.getAll("mutation_queue"))[0]).toMatchObject({
      status: "failed",
      lastErrorCategory: "backend_required",
    });
    mocks.rpc.mockResolvedValue({ data: {}, error: null });
    await retryFailedSyncOperations();
    expect(await db.count("mutation_queue")).toBe(0);
  });
  it("safely retries a previously quarantined accessibility payload repaired by the shared schema", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await queueMutation("update_accessibility", {
      ...INITIAL_LEARNER_STATE.accessibility,
      autoPlayAudio: false,
    });
    const [operation] = await db.getAll("mutation_queue");
    await db.put("mutation_queue", {
      ...operation,
      status: "failed",
      lastErrorCategory: "validation",
    });
    await syncQueue();
    expect(mocks.write).toHaveBeenCalledOnce();
    expect(await db.count("mutation_queue")).toBe(0);
  });
  it("completes writes across network waits and serializes overlapping flushes", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await queueMutation("add_xp", { xp: 20 });
    await Promise.all([syncQueue(), syncQueue()]);
    expect(mocks.write).toHaveBeenCalledOnce();
    expect(await db.count("mutation_queue")).toBe(0);
  });
  it("retains failed operations and stops before newer snapshots", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await queueMutation("add_xp", { xp: 20 });
    await queueMutation("add_xp", { xp: 30 });
    mocks.write.mockResolvedValue({ error: new Error("offline") });
    await expect(syncQueue()).rejects.toThrow("offline");
    expect(mocks.write).toHaveBeenCalledOnce();
    const ops = await db.getAll("mutation_queue");
    expect(ops).toHaveLength(2);
    expect(ops.reduce((n, op) => n + op.retryCount, 0)).toBe(1);
    expect(ops.find((op) => op.retryCount === 1)?.lastErrorCategory).toBe("transient");
  });
  it("quarantines malformed local payloads without blocking newer valid work", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await db.put("mutation_queue", {
      id: "malformed",
      ownerId: "alice",
      payloadVersion: 1,
      type: "add_xp",
      payload: { xp: -1 },
      createdAt: "2026-09-01T00:00:00.000Z",
      status: "pending",
      retryCount: 0,
    });
    await queueMutation("add_xp", { xp: 30 });

    await syncQueue();

    expect(mocks.write).toHaveBeenCalledOnce();
    const remaining = await db.getAll("mutation_queue");
    expect(remaining).toHaveLength(1);
    expect(remaining[0]).toMatchObject({
      id: "malformed",
      status: "failed",
      lastErrorCategory: "validation",
      retryCount: 1,
    });
  });
  it("stops retrying an authorization failure while preserving the operation", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await queueMutation("add_xp", { xp: 20 });
    mocks.write.mockResolvedValue({ error: { code: "42501" } });

    await syncQueue();
    await syncQueue();

    expect(mocks.write).toHaveBeenCalledOnce();
    expect((await db.getAll("mutation_queue"))[0]).toMatchObject({
      status: "failed",
      lastErrorCategory: "authorization",
      retryCount: 1,
    });

    mocks.write.mockResolvedValue({ error: null });
    const summary = await retryFailedSyncOperations();
    expect(summary).toEqual({ pending: 0, failed: 0, retryableFailed: 0 });
    expect(mocks.write).toHaveBeenCalledTimes(2);
    expect(await db.count("mutation_queue")).toBe(0);
  });
  it("syncs assessment XP and word memory with its dedicated payload", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await queueMutation("assessment_completed", {
      xp: 25,
      wordMemory: { apple: createInitialWordState("apple") },
    });

    await syncQueue();

    expect(mocks.write).toHaveBeenCalledTimes(2);
    expect(await db.count("mutation_queue")).toBe(0);
  });
  it("does not upload guest or other-account operations", async () => {
    await queueMutation("add_xp", { xp: 20 });
    await syncQueue();
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "bob" }, "account");
    await syncQueue();
    expect(mocks.write).not.toHaveBeenCalled();
    expect(await db.count("mutation_queue")).toBe(1);
  });
  it("recovers operations interrupted while syncing", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await db.put("mutation_queue", {
      id: "interrupted",
      ownerId: "alice",
      type: "add_xp",
      payload: { xp: 30 },
      createdAt: "2026-09-04",
      status: "syncing",
      retryCount: 0,
    });
    await syncQueue();
    expect(await db.count("mutation_queue")).toBe(0);
  });
  it("pauses safely when the session expires before a queued write", async () => {
    const db = (await getDB())!;
    await db.put("sync_metadata", { ownerId: "alice" }, "account");
    await queueMutation("add_xp", { xp: 30 });
    mocks.session
      .mockResolvedValueOnce({
        data: { session: { user: { id: "alice" } } },
        error: null,
      })
      .mockResolvedValueOnce({ data: { session: null }, error: null });

    await syncQueue();

    expect(mocks.write).not.toHaveBeenCalled();
    expect(await db.count("mutation_queue")).toBe(1);
    expect((await db.getAll("mutation_queue"))[0].status).toBe("pending");
  });
});

describe("guest migration", () => {
  it("reuses its receipt and canonical state after a failed response", async () => {
    const db = (await getDB())!;
    const local = structuredClone(INITIAL_LEARNER_STATE);
    local.learnerProgress.xp = 20;
    await db.put("learner_state", local, LEARNER_STATE_KEY);
    await queueMutation("add_xp", { xp: 20 });
    mocks.rpc.mockResolvedValueOnce({ error: { message: "network" }, data: null });
    await expect(migrateGuestToAccount("alice")).rejects.toThrow("local progress is safe");
    expect((await db.get("learner_state", LEARNER_STATE_KEY))?.learnerProgress.xp).toBe(20);
    const merged = structuredClone(local);
    merged.learnerProgress.xp = 120;
    mocks.rpc.mockResolvedValue({ error: null, data: merged });
    await migrateGuestToAccount("alice");
    expect(mocks.rpc.mock.calls[0]).toEqual(mocks.rpc.mock.calls[1]);
    expect((await db.get("learner_state", LEARNER_STATE_KEY))?.learnerProgress.xp).toBe(120);
    expect(await db.count("mutation_queue")).toBe(0);
    await migrateGuestToAccount("alice");
    expect(mocks.rpc).toHaveBeenCalledTimes(3);
    expect(mocks.rpc).toHaveBeenLastCalledWith("get_specialist_progress", {
      expected_user: "alice",
    });
  });
  it("preserves progress earned while the migration request is in flight", async () => {
    const db = (await getDB())!;
    const local = structuredClone(INITIAL_LEARNER_STATE);
    local.learnerProgress.xp = 20;
    await db.put("learner_state", local, LEARNER_STATE_KEY);
    mocks.rpc.mockImplementation(async () => {
      const newer = structuredClone(local);
      newer.learnerProgress.xp = 30;
      await db.put("learner_state", newer, LEARNER_STATE_KEY);
      await queueMutation("add_xp", { xp: 30 });
      const remote = structuredClone(local);
      remote.learnerProgress.xp = 120;
      return { data: remote, error: null };
    });
    await migrateGuestToAccount("alice");
    expect((await db.get("learner_state", LEARNER_STATE_KEY))?.learnerProgress.xp).toBe(130);
    expect((await db.getAll("mutation_queue"))[0].payload).toEqual({ xp: 130 });
  });
  it("rejects an incomplete migration response without replacing local progress", async () => {
    const db = (await getDB())!;
    const local = structuredClone(INITIAL_LEARNER_STATE);
    local.learnerProgress.xp = 45;
    await db.put("learner_state", local, LEARNER_STATE_KEY);
    mocks.rpc.mockResolvedValue({ error: null, data: { learnerProgress: { xp: 999 } } });

    await expect(migrateGuestToAccount("alice")).rejects.toThrow("response was incomplete");

    expect((await db.get("learner_state", LEARNER_STATE_KEY))?.learnerProgress.xp).toBe(45);
    expect((await db.get("sync_metadata", "account"))?.migration).toBeDefined();
  });

  it("pulls and merges remote core progress and newer word memory for an already-linked account", async () => {
    const db = (await getDB())!;
    const local = structuredClone(INITIAL_LEARNER_STATE);
    local.learnerProgress.xp = 40;
    local.wordMemory = {
      apple: {
        ...createInitialWordState("apple"),
        exposures: 1,
        lastSeenAt: "2026-10-01T10:00:00.000Z",
      },
    };
    await db.put("learner_state", local, LEARNER_STATE_KEY);
    await db.put("sync_metadata", { ownerId: "alice" }, "account");

    mocks.rpc.mockResolvedValue({ error: null, data: {} });
    mocks.select.mockImplementation(async (table: string) => {
      if (table === "profiles") {
        return {
          data: [
            {
              xp: 95,
              streak: 4,
              days_active: 5,
              sessions_completed: 3,
              last_studied_date: "2026-10-15",
            },
          ],
          error: null,
        };
      }
      if (table === "word_memory") {
        return {
          data: [
            {
              word_id: "apple",
              state: {
                ...createInitialWordState("apple"),
                exposures: 5,
                mastery: "familiar",
                lastSeenAt: "2026-10-15T12:00:00.000Z",
              },
            },
          ],
          error: null,
        };
      }
      return { data: [], error: null };
    });

    await migrateGuestToAccount("alice");
    const updated = await db.get("learner_state", LEARNER_STATE_KEY);
    expect(updated?.learnerProgress.xp).toBe(95);
    expect(updated?.learnerProgress.streak).toBe(4);
    expect(updated?.wordMemory.apple?.exposures).toBe(5);
    expect(updated?.wordMemory.apple?.mastery).toBe("familiar");
  });
});
