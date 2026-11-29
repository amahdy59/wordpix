import { specialistSnapshotSchema, mergeSpecialistMap } from "./specialistProgress";
import { flushLearnerWrites, getLearnerSaveStatus } from "./learnerWrites";
import {
  getDB,
  getSyncQueueSummary,
  LEARNER_STATE_KEY,
  notifySyncQueueChanged,
  type SyncErrorCategory,
  type SyncOperation,
} from "./db";
import { supabase } from "../supabase/client";
import type { LearnerStateSchema, SessionRecord } from "../../app/context/LearnerContext";
import {
  normalizeWordLearningState,
  type WordLearningState,
} from "../../features/gamification/sm2";
import {
  SyncPayloadValidationError,
  validateMigrationResponse,
  validateSyncOperation,
} from "./syncValidation";

// Serialize timer, online and sign-in requests in this tab.
let activeSync: Promise<void> | undefined;
export function syncQueue(): Promise<void> {
  if (!activeSync)
    activeSync = flushQueue().finally(() => {
      activeSync = undefined;
    });
  return activeSync;
}

async function flushQueue() {
  const db = await getDB();
  if (!db) return;
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session) return;
  const metadata = await db.get("sync_metadata", "account");
  // Guest operations belong to a migration; never send them to an arbitrary account.
  if (metadata?.ownerId !== session.user.id || metadata.migration) return;
  // Reconsider only the previously rejected accessibility shape repaired by this release.
  for (const operation of await db.getAll("mutation_queue")) {
    if (
      operation.ownerId !== session.user.id ||
      operation.type !== "update_accessibility" ||
      operation.lastErrorCategory !== "validation"
    )
      continue;
    try {
      const repaired = validateSyncOperation(operation);
      await db.put("mutation_queue", {
        ...repaired,
        status: "pending",
        lastErrorCategory: undefined,
      });
    } catch {
      /* Truly invalid settings remain quarantined. */
    }
  }
  const pendingOps = (await db.getAll("mutation_queue"))
    .filter((op) => op.ownerId === session.user.id && op.status !== "failed")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const queuedOperation of pendingOps) {
    let op: SyncOperation;
    try {
      op = validateSyncOperation(queuedOperation);
    } catch (validationError) {
      await db.put("mutation_queue", {
        ...queuedOperation,
        status: "failed",
        retryCount: queuedOperation.retryCount + 1,
        lastSyncAttemptAt: new Date().toISOString(),
        lastErrorCategory: "validation",
      });
      notifySyncQueueChanged();
      continue;
    }
    const { data: current } = await supabase.auth.getSession();
    if (current.session?.user.id !== session.user.id) return;
    // Each IDB write completes before network I/O. Also retries interrupted 'syncing' entries.
    const lastSyncAttemptAt = new Date().toISOString();
    await db.put("mutation_queue", {
      ...op,
      status: "syncing",
      lastSyncAttemptAt,
      lastErrorCategory: undefined,
    });
    notifySyncQueueChanged();
    try {
      await processOperation(op, session.user.id);
      await db.delete("mutation_queue", op.id);
      notifySyncQueueChanged();
    } catch (error) {
      const category = classifySyncError(error);
      await db.put("mutation_queue", {
        ...op,
        status:
          category === "validation" ||
          category === "authorization" ||
          category === "backend_required"
            ? "failed"
            : "pending",
        retryCount: op.retryCount + 1,
        lastSyncAttemptAt,
        lastErrorCategory: category,
      });
      notifySyncQueueChanged();
      if (category === "validation") continue;
      if (
        category === "auth_required" ||
        category === "authorization" ||
        category === "backend_required"
      )
        return;
      throw error; // Preserve ordering: a failed older snapshot must not overwrite a newer one later.
    }
  }
}

export async function retryFailedSyncOperations() {
  const db = await getDB();
  if (!db) throw new Error("Local storage is unavailable. Your progress remains on this device.");
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session) throw new Error("Sign in again before retrying progress sync.");
  const metadata = await db.get("sync_metadata", "account");
  if (metadata?.ownerId !== session.user.id || metadata.migration) {
    throw new Error("Finish account migration before retrying progress sync.");
  }
  const operations = await db.getAll("mutation_queue");
  for (const operation of operations) {
    if (
      operation.ownerId === session.user.id &&
      operation.status === "failed" &&
      (operation.lastErrorCategory === "authorization" ||
        operation.lastErrorCategory === "backend_required")
    ) {
      await db.put("mutation_queue", {
        ...operation,
        status: "pending",
        lastErrorCategory: undefined,
      });
    }
  }
  notifySyncQueueChanged();
  await syncQueue();
  return getSyncQueueSummary();
}

export function classifySyncError(error: unknown): SyncErrorCategory {
  if (error instanceof SyncPayloadValidationError) return "validation";
  if (!error || typeof error !== "object") return "transient";
  const candidate = error as { code?: unknown; status?: unknown };
  const code = typeof candidate.code === "string" ? candidate.code : "";
  const status = typeof candidate.status === "number" ? candidate.status : undefined;
  if (code === "PGRST202" || code === "42883" || code === "42P01") return "backend_required";
  if (status === 401 || code === "PGRST301") return "auth_required";
  if (status === 403 || code === "42501") return "authorization";
  if (status === 400 || status === 422 || code === "22P02" || code === "23514") {
    return "validation";
  }
  return "transient";
}

/**
 * Executes a single operation against the Supabase backend.
 */
async function processOperation(op: SyncOperation, userId: string) {
  switch (op.type) {
    case "specialist_progress": {
      const { error } = await supabase.rpc("save_specialist_progress", {
        operation_id: op.id,
        expected_user: userId,
        track_name: op.payload.track,
        lesson_id: op.payload.lessonId,
        progress_state: op.payload.state,
        ...((op.payload.track === "pronunciation" || op.payload.track === "hadith") &&
        op.payload.previousSessions !== undefined
          ? { previous_sessions: op.payload.previousSessions }
          : {}),
      });
      if (error) throw error;
      break;
    }
    case "update_preferences": {
      const { error } = await supabase
        .from("profiles")
        .update({ preferences: op.payload, updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (error) throw error;
      break;
    }
    case "update_accessibility": {
      const { error } = await supabase
        .from("profiles")
        .update({ accessibility: op.payload, updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (error) throw error;
      break;
    }
    case "session_completed": {
      // 1. Insert session history
      const { error: sessionError } = await supabase.from("session_history").upsert(
        {
          user_id: userId,
          session_id: op.payload.sessionId, // For idempotency
          completed_at: op.payload.completedAt,
          score: op.payload.score,
          total_words: op.payload.totalWords,
          xp_breakdown: op.payload.xp,
        },
        { onConflict: "user_id,session_id", ignoreDuplicates: true }
      );
      if (sessionError) throw sessionError;

      // 2. Update profiles (xp, streak, daysActive)
      // Since this is a distributed system, we should either rely on Rpc/Edge functions or
      // just push the client's calculated state as the source of truth for now.
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          xp: op.payload.learnerProgress.xp,
          streak: op.payload.learnerProgress.streak,
          days_active: op.payload.learnerProgress.daysActive,
          last_studied_date: op.payload.learnerProgress.lastStudiedDate,
          sessions_completed: op.payload.learnerProgress.sessionsCompleted,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
      if (profileError) throw profileError;

      // 3. Batch upsert word memory for all words in a single request
      const nowIso = new Date().toISOString();
      const wordMemoryEntries = Object.entries(op.payload.wordMemory).map(([wordId, state]) => ({
        user_id: userId,
        word_id: wordId, // Composite primary key (user_id, word_id)
        state: state,
        updated_at: nowIso,
      }));
      if (wordMemoryEntries.length > 0) {
        const { error: wordError } = await supabase
          .from("word_memory")
          .upsert(wordMemoryEntries, { onConflict: "user_id,word_id" });
        if (wordError) throw wordError;
      }
      break;
    }
    case "assessment_completed": {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ xp: op.payload.xp, updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (profileError) throw profileError;

      const nowIso = new Date().toISOString();
      const wordMemoryEntries = Object.entries(op.payload.wordMemory).map(([wordId, state]) => ({
        user_id: userId,
        word_id: wordId,
        state,
        updated_at: nowIso,
      }));
      if (wordMemoryEntries.length > 0) {
        const { error: wordError } = await supabase
          .from("word_memory")
          .upsert(wordMemoryEntries, { onConflict: "user_id,word_id" });
        if (wordError) throw wordError;
      }
      break;
    }
    case "add_xp": {
      const { error } = await supabase
        .from("profiles")
        .update({
          xp: op.payload.xp,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
      if (error) throw error;
      break;
    }
    case "reset": {
      // Clear data from server
      const { error } = await supabase
        .from("profiles")
        .update({
          xp: 0,
          streak: 0,
          days_active: 0,
          sessions_completed: 0,
          last_studied_date: null,
        })
        .eq("id", userId);
      if (error) throw error;

      const { error: wordError } = await supabase
        .from("word_memory")
        .delete()
        .eq("user_id", userId);
      if (wordError) throw wordError;

      const { error: historyError } = await supabase
        .from("session_history")
        .delete()
        .eq("user_id", userId);
      if (historyError) throw historyError;

      const { error: specialistError } = await supabase.rpc("reset_specialist_progress", {
        expected_user: userId,
      });
      if (specialistError) throw specialistError;
      break;
    }
    default:
      throw new Error(`Unknown operation type: ${(op as SyncOperation).type}`);
  }
}

// Start a background sync loop
if (typeof window !== "undefined" && typeof process === "undefined") {
  // Sync every 30 seconds
  setInterval(() => {
    void syncQueue().catch(() => {
      /* Retry on the next cycle. */
    });
  }, 30000);

  // Also attempt sync when coming back online
  window.addEventListener("online", () => {
    void syncQueue().catch(() => {
      /* Keep queued data. */
    });
  });
}

/** A frozen payload and server receipt make retries safe after an uncertain response. */
export async function migrateGuestToAccount(userId: string) {
  await flushLearnerWrites();
  if (getLearnerSaveStatus() !== "saved")
    throw new Error(
      "Your latest progress has not been saved. Keep this page open and retry saving before syncing. · لم يُحفظ آخر تقدمك. أبقِ الصفحة مفتوحة وأعد الحفظ قبل المزامنة."
    );
  const db = await getDB();
  if (!db) throw new Error("Local storage is unavailable. Your progress has not been synced.");
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) throw error;
  if (session?.user.id !== userId) throw new Error("Sign in again before syncing progress.");
  if (activeSync) await activeSync;
  const tx = db.transaction(["sync_metadata", "learner_state", "mutation_queue"], "readwrite");
  let metadata = await tx.objectStore("sync_metadata").get("account");
  if (metadata && metadata.ownerId !== userId) {
    await tx.done;
    throw new Error(
      "This device's progress belongs to another account. Use that account to sync it."
    );
  }
  if (!metadata) {
    const state = await tx.objectStore("learner_state").get(LEARNER_STATE_KEY);
    if (!state) {
      await tx.done;
      throw new Error("Progress is still loading. Please try syncing again.");
    }
    const queue = await tx.objectStore("mutation_queue").getAll();
    metadata = {
      ownerId: userId,
      migration: { id: crypto.randomUUID(), state, queueIds: queue.map((op) => op.id) },
    };
    await tx.objectStore("sync_metadata").put(metadata, "account");
  }
  await tx.done;
  if (!metadata.migration) {
    await syncQueue();
    const { data, error: restoreError } = await supabase.rpc("get_specialist_progress", {
      expected_user: userId,
    });
    if (restoreError) throw restoreError;
    const remote = specialistSnapshotSchema.parse(data);
    const current = await db.get("learner_state", LEARNER_STATE_KEY);
    if (current) {
      const mergedCore = await pullRemoteCoreProgress(userId, current);
      await db.put(
        "learner_state",
        {
          ...mergedCore,
          pronunciationProgress: mergeSpecialistMap(
            remote.pronunciationProgress,
            mergedCore.pronunciationProgress
          ),
          hadithProgress: mergeSpecialistMap(remote.hadithProgress, mergedCore.hadithProgress),
          conversationProgress: mergeSpecialistMap(
            remote.conversationProgress,
            mergedCore.conversationProgress
          ),
          businessProgress: mergeSpecialistMap(
            remote.businessProgress,
            mergedCore.businessProgress
          ),
        },
        LEARNER_STATE_KEY
      );
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("wordpix:learner-state-replaced"));
    }
    return;
  }
  const snapshot = metadata.migration;
  const { data, error: migrationError } = await supabase.rpc("merge_guest_progress", {
    migration_id: snapshot.id,
    expected_user: userId,
    guest_state: snapshot.state,
  });
  if (migrationError)
    throw new Error(
      "Signed in, but progress sync could not finish. Your local progress is safe. Retry sync after the connection and database setup are ready."
    );
  // Treat the database boundary as untrusted before replacing any local data.
  const remote = validateMigrationResponse(data);
  const finish = db.transaction(["learner_state", "sync_metadata", "mutation_queue"], "readwrite");
  const latestMetadata = await finish.objectStore("sync_metadata").get("account");
  if (latestMetadata?.migration?.id !== snapshot.id) {
    await finish.done;
    return;
  }
  const current =
    (await finish.objectStore("learner_state").get(LEARNER_STATE_KEY)) ?? snapshot.state;
  const xpOffset = remote.learnerProgress.xp - snapshot.state.learnerProgress.xp;
  const sessionOffset =
    remote.learnerProgress.sessionsCompleted - snapshot.state.learnerProgress.sessionsCompleted;
  const wordMemory = { ...remote.wordMemory };
  for (const [id, state] of Object.entries(current.wordMemory)) {
    if (JSON.stringify(state) !== JSON.stringify(snapshot.state.wordMemory[id]))
      wordMemory[id] = state;
  }
  const history = new Map(remote.sessionHistory.map((record) => [record.sessionId, record]));
  current.sessionHistory.forEach((record) => history.set(record.sessionId, record));
  const operations = await finish.objectStore("mutation_queue").getAll();
  const resetDuringMigration = operations.some(
    (op) => op.type === "reset" && !snapshot.queueIds.includes(op.id)
  );
  if (!resetDuringMigration)
    await finish.objectStore("learner_state").put(
      {
        ...current,
        pronunciationProgress: mergeSpecialistMap(
          remote.pronunciationProgress,
          current.pronunciationProgress
        ),
        hadithProgress: mergeSpecialistMap(remote.hadithProgress, current.hadithProgress),
        conversationProgress: mergeSpecialistMap(
          remote.conversationProgress,
          current.conversationProgress
        ),
        businessProgress: mergeSpecialistMap(remote.businessProgress, current.businessProgress),
        wordMemory,
        sessionHistory: [...history.values()].sort((a, b) =>
          b.completedAt.localeCompare(a.completedAt)
        ),
        learnerProgress: {
          ...remote.learnerProgress,
          xp: current.learnerProgress.xp + xpOffset,
          sessionsCompleted: current.learnerProgress.sessionsCompleted + sessionOffset,
          completedSessionIds: [
            ...new Set([
              ...remote.learnerProgress.completedSessionIds,
              ...current.learnerProgress.completedSessionIds,
            ]),
          ],
          streak: Math.max(remote.learnerProgress.streak, current.learnerProgress.streak),
          daysActive: Math.max(
            remote.learnerProgress.daysActive,
            current.learnerProgress.daysActive
          ),
          lastStudiedDate:
            [remote.learnerProgress.lastStudiedDate, current.learnerProgress.lastStudiedDate]
              .filter(Boolean)
              .sort()
              .at(-1) ?? null,
        },
      },
      LEARNER_STATE_KEY
    );
  for (const op of operations) {
    if (snapshot.queueIds.includes(op.id)) await finish.objectStore("mutation_queue").delete(op.id);
    else {
      op.ownerId = userId;
      if (!resetDuringMigration && op.type === "add_xp") op.payload.xp += xpOffset;
      if (!resetDuringMigration && op.type === "session_completed") {
        op.payload.learnerProgress.xp += xpOffset;
        op.payload.learnerProgress.sessionsCompleted += sessionOffset;
      }
      await finish.objectStore("mutation_queue").put(op);
    }
  }
  await finish.objectStore("sync_metadata").put({ ownerId: userId }, "account");
  await finish.done;
  notifySyncQueueChanged();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("wordpix:learner-state-replaced"));
  }
}

async function pullRemoteCoreProgress(
  userId: string,
  current: LearnerStateSchema
): Promise<LearnerStateSchema> {
  const profilesTable = supabase.from("profiles") as unknown as {
    select?: (columns: string) => {
      eq: (col: string, val: string) => Promise<{ data: unknown; error: unknown }>;
    };
  };
  if (typeof profilesTable.select !== "function") return current;

  const wordMemoryTable = supabase.from("word_memory") as unknown as {
    select: (columns: string) => {
      eq: (col: string, val: string) => Promise<{ data: unknown; error: unknown }>;
    };
  };
  const sessionHistoryTable = supabase.from("session_history") as unknown as {
    select: (columns: string) => {
      eq: (col: string, val: string) => Promise<{ data: unknown; error: unknown }>;
    };
  };

  const [profileRes, wordsRes, sessionsRes] = await Promise.all([
    profilesTable
      .select("xp, streak, days_active, sessions_completed, last_studied_date")
      .eq("id", userId)
      .catch(() => ({ data: null, error: null })),
    wordMemoryTable
      .select("word_id, state")
      .eq("user_id", userId)
      .catch(() => ({ data: null, error: null })),
    sessionHistoryTable
      .select("session_id, completed_at, score, total_words, xp_breakdown")
      .eq("user_id", userId)
      .catch(() => ({ data: null, error: null })),
  ]);

  const profileRow = Array.isArray(profileRes.data)
    ? (profileRes.data[0] as Record<string, unknown> | undefined)
    : (profileRes.data as Record<string, unknown> | null | undefined);

  const mergedWordMemory: Record<string, WordLearningState> = { ...current.wordMemory };
  if (Array.isArray(wordsRes.data)) {
    for (const row of wordsRes.data as Array<{ word_id?: unknown; state?: unknown }>) {
      if (typeof row?.word_id !== "string" || !row.state || typeof row.state !== "object") continue;
      const remoteState = normalizeWordLearningState(
        row.word_id,
        row.state as Partial<WordLearningState>
      );
      const localState = mergedWordMemory[row.word_id];
      const remoteTime = remoteState.lastSeenAt ? Date.parse(remoteState.lastSeenAt) : 0;
      const localTime = localState?.lastSeenAt ? Date.parse(localState.lastSeenAt) : 0;
      if (!localState || remoteTime > localTime) {
        mergedWordMemory[row.word_id] = remoteState;
      }
    }
  }

  const historyMap = new Map<string, SessionRecord>(
    current.sessionHistory.map((record) => [record.sessionId, record])
  );
  if (Array.isArray(sessionsRes.data)) {
    for (const row of sessionsRes.data as Array<Record<string, unknown>>) {
      if (
        typeof row?.session_id === "string" &&
        typeof row?.completed_at === "string" &&
        typeof row?.score === "number" &&
        typeof row?.total_words === "number" &&
        row?.xp_breakdown &&
        typeof row.xp_breakdown === "object"
      ) {
        historyMap.set(row.session_id, {
          sessionId: row.session_id,
          completedAt: row.completed_at,
          score: row.score,
          totalWords: row.total_words,
          xp: row.xp_breakdown as SessionRecord["xp"],
        });
      }
    }
  }
  const mergedHistory = [...historyMap.values()]
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 50);
  const completedSessionIds = [
    ...new Set([...current.learnerProgress.completedSessionIds, ...historyMap.keys()]),
  ];

  const remoteXp = typeof profileRow?.xp === "number" ? profileRow.xp : 0;
  const remoteStreak = typeof profileRow?.streak === "number" ? profileRow.streak : 0;
  const remoteDaysActive = typeof profileRow?.days_active === "number" ? profileRow.days_active : 0;
  const remoteSessionsCompleted =
    typeof profileRow?.sessions_completed === "number" ? profileRow.sessions_completed : 0;
  const remoteLastStudied =
    typeof profileRow?.last_studied_date === "string" ? profileRow.last_studied_date : null;

  return {
    ...current,
    wordMemory: mergedWordMemory,
    sessionHistory: mergedHistory,
    learnerProgress: {
      ...current.learnerProgress,
      xp: Math.max(current.learnerProgress.xp, remoteXp),
      streak: Math.max(current.learnerProgress.streak, remoteStreak),
      daysActive: Math.max(current.learnerProgress.daysActive, remoteDaysActive),
      sessionsCompleted: Math.max(
        current.learnerProgress.sessionsCompleted,
        remoteSessionsCompleted,
        completedSessionIds.length
      ),
      completedSessionIds,
      lastStudiedDate:
        [current.learnerProgress.lastStudiedDate, remoteLastStudied]
          .filter(Boolean)
          .sort()
          .at(-1) ?? null,
    },
  };
}
