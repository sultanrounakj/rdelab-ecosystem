import { getSupabaseClient } from './supabaseClient.js';
import {
  configureEconomySync,
  flushEconomySync,
  getDailySeed,
  getState,
  initializeEconomy,
} from './economyStore.js';

const PROFILE_COLUMNS = [
  'user_id',
  'username',
  'gems_balance',
  'gems_spent_total',
  'xp_total',
  'rank_tier',
  'streak_days',
  'last_streak_date',
  'is_pro_pass',
  'pro_expires_at',
  'adaptive_state',
  'updated_at',
].join(',');
const WING_COLUMNS = 'wing_key,level,build_ends_at';
const GAME_COLUMNS = 'game_slug,best_score,highest_level,last_daily_seed,stats';
const GAME_DEFINITIONS = [
  { slug: 'cipher-vault', stateKey: 'cipherVault', best: 'bestEndlessLevel', level: 'endlessLevel' },
  { slug: 'circuit-lab', stateKey: 'circuitLab', best: 'gridsCompleted', level: 'level' },
  { slug: 'memory-matrix', stateKey: 'memoryMatrix', best: 'bestRound', level: 'endlessRound' },
  { slug: 'numera-sprint', stateKey: 'numeraSprint', best: 'highScore', level: 'bestCombo' },
  { slug: 'word-forge', stateKey: 'wordForge', best: 'bestScore', level: 'endlessRound' },
  { slug: 'pulse-drift', stateKey: 'pulseDrift', best: 'bestScore', level: 'bestCombo' },
];
const WING_KEYS = [
  'logic-core',
  'cipher-vault',
  'circuit-grid',
  'neural-archive',
  'quantum-observatory',
  'grand-spire',
];
const SAVE_DEBOUNCE_MS = 350;
const AUTH_BOOTSTRAP_TIMEOUT_MS = 600;
const GEM_OUTBOX_PREFIX = 'rdelab.brain-tycoon.gem-outbox.v1:';

let client;
let cloudUserId = null;
let username = null;
let startupPromise;
let activeIdentity = Symbol('not initialized');
let pendingAuthSession;
let hasPendingAuthSession = false;
let authListenerReady = false;
let authSubscription;
let pendingProfileWrites = new Map();
let profileWriteTimer;
let profileWriteQueue = Promise.resolve();
const pendingGemTransactions = new Map();

function outboxKey(playerId) {
  return `${GEM_OUTBOX_PREFIX}${encodeURIComponent(playerId)}`;
}

function readGemOutbox(playerId) {
  const saved = window.localStorage.getItem(outboxKey(playerId));
  if (!saved) return [];
  const entries = JSON.parse(saved);
  if (!Array.isArray(entries) || entries.some((entry) => (
    !entry
    || typeof entry.referenceId !== 'string'
    || typeof entry.reason !== 'string'
    || !Number.isSafeInteger(entry.delta)
    || entry.delta === 0
  ))) {
    throw new Error('Saved Gem sync queue is invalid. Clear this game’s saved sync data and try again.');
  }
  return entries;
}

function writeGemOutbox(playerId, entries) {
  if (entries.length) window.localStorage.setItem(outboxKey(playerId), JSON.stringify(entries));
  else window.localStorage.removeItem(outboxKey(playerId));
  pendingGemTransactions.set(playerId, entries);
}

async function applyGemTransaction(entry) {
  const { data, error } = await client.rpc('apply_gem_delta', {
    p_delta: entry.delta,
    p_reason: entry.reason,
    p_reference_id: entry.referenceId,
  });
  if (error) throw error;
  if (!data?.length) throw new Error('Gem ledger RPC returned no balance result.');
}

function isRetryableSyncError(error) {
  if (!error || typeof error !== 'object') return true;
  if ('code' in error && typeof error.code === 'string' && /^[0-9A-Z]{5}$/.test(error.code)) return false;
  return true;
}

async function flushPendingGemTransactions(playerId = cloudUserId) {
  if (!playerId || playerId !== cloudUserId) return;
  const entries = pendingGemTransactions.get(playerId) ?? readGemOutbox(playerId);
  if (!entries.length) return;
  pendingGemTransactions.set(playerId, entries);

  for (const entry of [...entries]) {
    try {
      await applyGemTransaction(entry);
    } catch (error) {
      if (isRetryableSyncError(error)) throw error;
      const remaining = entries.filter((pending) => pending.referenceId !== entry.referenceId);
      writeGemOutbox(playerId, remaining);
      reportSyncError(error, 'ledger');
      continue;
    }
    const remaining = entries.filter((pending) => pending.referenceId !== entry.referenceId);
    writeGemOutbox(playerId, remaining);
  }
}

function reportSyncError(error, operation) {
  console.error(`Gaming economy ${operation} sync failed.`, error);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('economy:sync-error', {
      detail: {
        operation,
        message: error instanceof Error ? error.message : 'Cloud sync is unavailable.',
      },
    }));
  }
}

function toUsername(user) {
  const metadata = user?.user_metadata ?? {};
  const name = metadata.username || metadata.full_name || metadata.name || user?.email?.split('@')[0];
  return typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : null;
}

function dateOnly(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function normalizeGameState(row) {
  const stats = row.stats && typeof row.stats === 'object' && !Array.isArray(row.stats)
    ? row.stats
    : {};
  const definition = GAME_DEFINITIONS.find((item) => item.slug === row.game_slug);
  if (!definition) return null;

  const normalized = { ...stats };
  if (definition.slug === 'cipher-vault') {
    normalized.endlessLevel = Math.max(1, Number(row.highest_level) || Number(stats.endlessLevel) || 1);
    normalized.bestEndlessLevel = Math.max(0, Number(row.best_score) || Number(stats.bestEndlessLevel) || 0);
  } else if (definition.slug === 'circuit-lab') {
    normalized.level = Math.max(1, Number(row.highest_level) || Number(stats.level) || 1);
    normalized.gridsCompleted = Math.max(0, Number(row.best_score) || Number(stats.gridsCompleted) || 0);
  } else if (definition.slug === 'memory-matrix') {
    normalized.endlessRound = Math.max(1, Number(row.highest_level) || Number(stats.endlessRound) || 1);
    normalized.bestRound = Math.max(0, Number(row.best_score) || Number(stats.bestRound) || 0);
  } else if (definition.slug === 'numera-sprint') {
    normalized.bestCombo = Math.max(1, Number(row.highest_level) || Number(stats.bestCombo) || 1);
    normalized.highScore = Math.max(0, Number(row.best_score) || Number(stats.highScore) || 0);
  } else if (definition.slug === 'word-forge') {
    normalized.endlessRound = Math.max(1, Number(row.highest_level) || Number(stats.endlessRound) || 1);
    normalized.bestScore = Math.max(0, Number(row.best_score) || Number(stats.bestScore) || 0);
  } else {
    normalized.bestCombo = Math.max(1, Number(row.highest_level) || Number(stats.bestCombo) || 1);
    normalized.bestScore = Math.max(0, Number(row.best_score) || Number(stats.bestScore) || 0);
  }
  if (row.last_daily_seed) normalized.dailyCompletedSeed = dateOnly(row.last_daily_seed) ?? '';
  return [definition.stateKey, normalized];
}

function cloudProfileToState(profile, wings, progress, playerId) {
  const adaptive = profile.adaptive_state && typeof profile.adaptive_state === 'object'
    && !Array.isArray(profile.adaptive_state)
    ? profile.adaptive_state
    : {};
  const campusWings = Object.fromEntries(WING_KEYS.map((key) => [key, { level: 1, build: null }]));

  for (const row of wings) {
    if (!WING_KEYS.includes(row.wing_key)) continue;
    const level = Math.min(10, Math.max(1, Number(row.level) || 1));
    const completesAt = typeof row.build_ends_at === 'string' ? row.build_ends_at : '';
    const validEnd = Number.isFinite(Date.parse(completesAt));
    campusWings[row.wing_key] = {
      level,
      build: validEnd && level < 10
        ? {
            targetLevel: level + 1,
            startedAt: new Date(Date.parse(completesAt) - 1).toISOString(),
            completesAt,
          }
        : null,
    };
  }

  const gameState = Object.fromEntries(progress.map(normalizeGameState).filter(Boolean));
  const streakHistory = Array.isArray(adaptive.dailyStreakHistory)
    ? adaptive.dailyStreakHistory
    : [];
  return {
    playerId,
    gems: Number(profile.gems_balance) || 0,
    gemsSpent: Number(profile.gems_spent_total) || 0,
    xp: Number(profile.xp_total) || 0,
    proPass: Boolean(profile.is_pro_pass)
      && (!profile.pro_expires_at || Date.parse(profile.pro_expires_at) > Date.now()),
    proExpiresAt: typeof profile.pro_expires_at === 'string' ? profile.pro_expires_at : '',
    winStreak: Number(adaptive.winStreak) || 0,
    fastSolveCount: Number(adaptive.fastSolveCount) || 0,
    struggleCount: Number(adaptive.struggleCount) || 0,
    puzzlesSolved: Number(adaptive.puzzlesSolved) || 0,
    campusWings,
    ...Object.fromEntries(GAME_DEFINITIONS.map(({ stateKey }) => [stateKey, gameState[stateKey] ?? {}])),
    focusBoostUntil: typeof adaptive.focusBoostUntil === 'string' ? adaptive.focusBoostUntil : '',
    dailyMissionSeed: adaptive.dailyMissionSeed ?? '',
    dailyMissionCompleted: Boolean(adaptive.dailyMissionCompleted),
    dailyRewardSeed: adaptive.dailyRewardSeed ?? dateOnly(profile.last_streak_date) ?? '',
    dailyRewardGems: Number(adaptive.dailyRewardGems) || 0,
    dailyStreak: Number(profile.streak_days) || 0,
    dailyStreakHistory: streakHistory,
    streakProtectedSeed: adaptive.streakProtectedSeed ?? '',
    dailyChallengeSeed: adaptive.dailyChallengeSeed ?? '',
    dailyChallengeCompleted: Boolean(adaptive.dailyChallengeCompleted),
    updatedAt: profile.updated_at,
  };
}

async function loadCloudState(playerId) {
  if (playerId !== cloudUserId) throw new Error('Cloud sync identity changed while loading the economy.');
  await flushPendingGemTransactions(playerId);

  const [profileResult, wingsResult, progressResult] = await Promise.all([
    client.from('player_profiles').select(PROFILE_COLUMNS).eq('user_id', playerId).maybeSingle(),
    client.from('campus_wings').select(WING_COLUMNS).eq('user_id', playerId),
    client.from('game_progress').select(GAME_COLUMNS).eq('user_id', playerId),
  ]);
  if (profileResult.error) throw profileResult.error;
  if (wingsResult.error) throw wingsResult.error;
  if (progressResult.error) throw progressResult.error;
  if (!profileResult.data) {
    const localState = getState();
    if (!localState || localState.playerId !== playerId) return null;
    const { data: welcomeResult, error: welcomeError } = await client.rpc('apply_gem_delta', {
      p_delta: 250,
      p_reason: 'welcome_bonus',
      p_reference_id: `welcome:${playerId}`,
    });
    if (welcomeError) throw welcomeError;
    if (!welcomeResult?.length) throw new Error('Welcome bonus RPC returned no balance result.');
    return {
      ...localState,
      gems: Number(welcomeResult[0].balance_after) || 0,
      gemsSpent: Number(welcomeResult[0].gems_spent_total) || 0,
    };
  }
  return cloudProfileToState(profileResult.data, wingsResult.data ?? [], progressResult.data ?? [], playerId);
}

function getTransactionReason(transaction) {
  const label = String(transaction.label ?? '').toLowerCase();
  if (transaction.type === 'welcome-bonus') return 'welcome_bonus';
  if (label === 'daily campus reward') return 'daily_reward';
  if (transaction.delta > 0) return 'game_reward';
  if (label.includes('streak')) return 'daily_streak_protection';
  if (label.includes('wing') || label.includes('upgrade') || label.includes('instant boost')) return 'wing_boost';
  if (
    label.includes('ciphervault')
    || label.includes('circuitlab')
    || label.includes('memorymatrix')
    || label.includes('numerasprint')
    || label.includes('wordforge')
    || label.includes('pulsedrift')
  ) return 'booster';
  if (label.includes('boost') || label.includes('booster') || label.includes('overdrive')) return 'booster';
  return 'spend';
}

function getTransactionReference(transaction, snapshot) {
  if (transaction.type === 'welcome-bonus') return `welcome:${snapshot.playerId}`;
  if (transaction.label === 'Daily campus reward') {
    return `daily_reward:${dateOnly(snapshot.dailyRewardSeed) ?? getDailySeed()}`;
  }
  return `economy:${transaction.referenceId ?? globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

function toCloudRows(snapshot, playerId) {
  const adaptiveState = {
    winStreak: snapshot.winStreak,
    fastSolveCount: snapshot.fastSolveCount,
    struggleCount: snapshot.struggleCount,
    puzzlesSolved: snapshot.puzzlesSolved,
    focusBoostUntil: snapshot.focusBoostUntil,
    dailyMissionSeed: snapshot.dailyMissionSeed,
    dailyMissionCompleted: snapshot.dailyMissionCompleted,
    dailyRewardSeed: snapshot.dailyRewardSeed,
    dailyRewardGems: snapshot.dailyRewardGems,
    dailyStreakHistory: [...snapshot.dailyStreakHistory],
    streakProtectedSeed: snapshot.streakProtectedSeed,
    dailyChallengeSeed: snapshot.dailyChallengeSeed,
    dailyChallengeCompleted: snapshot.dailyChallengeCompleted,
  };
  const history = snapshot.dailyStreakHistory;
  const lastStreakDate = dateOnly(history.at(-1)) ?? dateOnly(snapshot.dailyRewardSeed);
  const profile = {
    user_id: playerId,
    username,
    xp_total: snapshot.xp,
    rank_tier: snapshot.rank,
    streak_days: snapshot.dailyStreak,
    last_streak_date: lastStreakDate,
    adaptive_state: adaptiveState,
    updated_at: new Date().toISOString(),
  };
  const campusWings = WING_KEYS.map((wingKey) => {
    const wing = snapshot.campusWings[wingKey];
    return {
      user_id: playerId,
      wing_key: wingKey,
      level: wing.level,
      build_ends_at: wing.build?.completesAt || null,
      updated_at: profile.updated_at,
    };
  });
  const gameProgress = GAME_DEFINITIONS.map((definition) => {
    const stats = snapshot[definition.stateKey];
    const dailySeed = dateOnly(stats.dailyCompletedSeed);
    return {
      user_id: playerId,
      game_slug: definition.slug,
      best_score: Number(stats[definition.best]) || 0,
      highest_level: Number(stats[definition.level]) || 0,
      last_daily_seed: dailySeed,
      stats,
      updated_at: profile.updated_at,
    };
  });
  return { profile, campusWings, gameProgress };
}

async function persistCloudSnapshot(playerId, snapshot) {
  if (playerId !== cloudUserId) throw new Error('Cloud sync identity changed while saving the economy.');
  const { profile, campusWings, gameProgress } = toCloudRows(snapshot, playerId);
  const profileResult = await client.from('player_profiles').upsert(profile, { onConflict: 'user_id' });
  if (profileResult.error) throw profileResult.error;

  const wingsResult = await client.from('campus_wings').upsert(campusWings, { onConflict: 'user_id,wing_key' });
  if (wingsResult.error) throw wingsResult.error;

  const progressResult = await client.from('game_progress').upsert(gameProgress, { onConflict: 'user_id,game_slug' });
  if (progressResult.error) throw progressResult.error;
}

async function flushProfileWrites() {
  if (profileWriteTimer) {
    clearTimeout(profileWriteTimer);
    profileWriteTimer = undefined;
  }
  const batch = [...pendingProfileWrites.entries()].filter(([playerId]) => playerId === cloudUserId);
  if (!batch.length) return profileWriteQueue;
  batch.forEach(([playerId]) => pendingProfileWrites.delete(playerId));
  profileWriteQueue = profileWriteQueue.catch(() => undefined).then(async () => {
    for (const [playerId, snapshot] of batch) {
      await persistCloudSnapshot(playerId, snapshot);
    }
  }).catch((error) => {
    for (const [playerId, snapshot] of batch) {
      if (!pendingProfileWrites.has(playerId)) pendingProfileWrites.set(playerId, snapshot);
    }
    throw error;
  });
  return profileWriteQueue;
}

function queueProfileWrite(playerId, snapshot) {
  pendingProfileWrites.set(playerId, snapshot);
  if (profileWriteTimer) clearTimeout(profileWriteTimer);
  profileWriteTimer = setTimeout(() => {
    void flushProfileWrites().catch((error) => reportSyncError(error, 'save'));
  }, SAVE_DEBOUNCE_MS);
}

async function saveCloudState(playerId, snapshot, transaction) {
  if (playerId !== cloudUserId) throw new Error('Cloud sync identity changed while saving the economy.');

  if (transaction?.delta) {
    const entry = {
      delta: transaction.delta,
      reason: getTransactionReason(transaction),
      referenceId: getTransactionReference(transaction, snapshot),
    };
    const entries = pendingGemTransactions.get(playerId) ?? readGemOutbox(playerId);
    if (!entries.some((pending) => pending.referenceId === entry.referenceId)) {
      entries.push(entry);
      writeGemOutbox(playerId, entries);
    }
    try {
      await flushPendingGemTransactions(playerId);
    } catch (error) {
      reportSyncError(error, 'ledger');
    }
  }
  queueProfileWrite(playerId, snapshot);
}

const syncAdapter = {
  load: loadCloudState,
  save: saveCloudState,
  async flush() {
    await flushPendingGemTransactions();
    const snapshot = getState();
    if (snapshot?.playerId === cloudUserId) queueProfileWrite(cloudUserId, snapshot);
    await flushProfileWrites();
  },
};

function activateIdentity(user, fallbackPlayerId) {
  const userId = user?.id ?? fallbackPlayerId ?? null;
  const identity = `${userId ?? 'guest'}:${user?.id ? 'cloud' : 'local'}`;
  if (identity === activeIdentity) return Promise.resolve(getState());
  activeIdentity = identity;

  return (async () => {
    try {
      await flushEconomySync();
    } catch (error) {
      reportSyncError(error, 'flush');
    }
    cloudUserId = user?.id ?? null;
    username = toUsername(user);
    configureEconomySync(cloudUserId ? syncAdapter : null);
    return initializeEconomy(userId ?? undefined);
  })();
}

async function startCloudSync(fallbackPlayerId) {
  const localStatePromise = initializeEconomy(fallbackPlayerId);
  try {
    client = getSupabaseClient();
  } catch (error) {
    reportSyncError(error, 'configuration');
    configureEconomySync(null);
    return localStatePromise;
  }

  const { data: listenerData } = client.auth.onAuthStateChange((_event, session) => {
    if (!authListenerReady) {
      pendingAuthSession = session;
      hasPendingAuthSession = true;
      return;
    }
    queueMicrotask(() => {
      void activateIdentity(session?.user ?? null, null).catch((error) => reportSyncError(error, 'authentication'));
    });
  });
  authSubscription = listenerData.subscription;
  window.addEventListener('online', () => {
    void flushEconomySync().catch((error) => reportSyncError(error, 'retry'));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void flushEconomySync().catch((error) => reportSyncError(error, 'flush'));
    }
  });
  window.addEventListener('pagehide', () => {
    void flushEconomySync().catch((error) => reportSyncError(error, 'flush'));
  });

  const sessionPromise = client.auth.getSession();
  let timeoutId;
  const sessionResult = await Promise.race([
    sessionPromise.then((result) => ({ kind: 'result', result })),
    new Promise((resolve) => {
      timeoutId = setTimeout(() => resolve({ kind: 'timeout' }), AUTH_BOOTSTRAP_TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timeoutId);
  if (sessionResult.kind === 'timeout') {
    authListenerReady = true;
    const localState = await localStatePromise;
    if (hasPendingAuthSession && pendingAuthSession?.user) {
      const session = pendingAuthSession;
      hasPendingAuthSession = false;
      pendingAuthSession = undefined;
      void activateIdentity(session.user, null).catch((authError) => reportSyncError(authError, 'authentication'));
    }
    void sessionPromise.then(({ data, error }) => {
      if (error) {
        reportSyncError(error, 'authentication');
        return;
      }
      return activateIdentity(data.session?.user ?? null, fallbackPlayerId);
    }).catch((authError) => reportSyncError(authError, 'authentication'));
    return localState;
  }
  const { data, error } = sessionResult.result;
  if (error) {
    authSubscription?.unsubscribe();
    reportSyncError(error, 'authentication');
    configureEconomySync(null);
    authListenerReady = true;
    return localStatePromise;
  }

  await localStatePromise;
  const result = await activateIdentity(data.session?.user ?? null, fallbackPlayerId);
  authListenerReady = true;
  if (hasPendingAuthSession) {
    hasPendingAuthSession = false;
    const session = pendingAuthSession;
    pendingAuthSession = undefined;
    if ((session?.user?.id ?? null) !== (data.session?.user?.id ?? null)) {
      void activateIdentity(session?.user ?? null, null).catch((authError) => reportSyncError(authError, 'authentication'));
    }
  }
  return result;
}

export function initializeCloudSync(playerId) {
  startupPromise ??= startCloudSync(playerId);
  return startupPromise;
}

export async function refreshCloudEconomy() {
  if (!cloudUserId) throw new Error('Sign in before refreshing cloud economy data.');
  return initializeEconomy(cloudUserId);
}
