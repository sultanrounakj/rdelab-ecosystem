const STORAGE_PREFIX = 'rdelab.brain-tycoon.economy.v1';
const GUEST_ID_KEY = 'rdelab.brain-tycoon.player-id.v1';
export const WELCOME_GEMS = 250;
export const CAMPUS_WING_IDS = Object.freeze([
  'logic-core',
  'cipher-vault',
  'circuit-grid',
  'neural-archive',
  'quantum-observatory',
  'grand-spire',
]);
export const DAILY_STREAK_PROTECTION_COST = 60;
export const INSTANT_WING_BOOST_COST = 140;

const DAILY_REWARD_MIN = 15;
const DAILY_REWARD_VARIANCE = 16;
const DAILY_SEED_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CIPHER_VAULT_PRO_BONUS = 1.25;
const ARCADE_PRO_BONUS = 1.25;

export const RANKS = Object.freeze([
  Object.freeze({ name: 'Novice', minXP: 0 }),
  Object.freeze({ name: 'Analyst', minXP: 300 }),
  Object.freeze({ name: 'Strategist', minXP: 900 }),
  Object.freeze({ name: 'Architect', minXP: 1800 }),
  Object.freeze({ name: 'Grandmaster', minXP: 3200 }),
]);

let state = null;
let syncAdapter = null;
let syncQueue = Promise.resolve();
const subscribers = new Set();

function validSeed(value) {
  return typeof value === 'string' && DAILY_SEED_PATTERN.test(value) ? value : '';
}

function normalizeCampusWings(value = {}) {
  return Object.freeze(Object.fromEntries(CAMPUS_WING_IDS.map((id) => {
    const savedWing = value?.[id] && typeof value[id] === 'object' ? value[id] : {};
    const level = Math.min(10, Math.max(1, Math.floor(Number(savedWing.level) || 1)));
    const savedBuild = savedWing.build && typeof savedWing.build === 'object' ? savedWing.build : null;
    const targetLevel = Math.floor(Number(savedBuild?.targetLevel));
    const startedAt = typeof savedBuild?.startedAt === 'string' ? savedBuild.startedAt : '';
    const completesAt = typeof savedBuild?.completesAt === 'string' ? savedBuild.completesAt : '';
    const validBuild = targetLevel === level + 1
      && targetLevel <= 10
      && Number.isFinite(Date.parse(startedAt))
      && Number.isFinite(Date.parse(completesAt));
    return [id, Object.freeze({
      level,
      build: validBuild ? Object.freeze({ targetLevel, startedAt, completesAt }) : null,
    })];
  })));
}

function rankForXP(xp) {
  let rank = RANKS[0];
  for (const candidate of RANKS) {
    if (xp < candidate.minXP) break;
    rank = candidate;
  }
  return rank;
}

function multiplierForState(value) {
  return value.focusBoostUntil && Date.parse(value.focusBoostUntil) > Date.now() ? 2 : 1;
}

function makeSnapshot(value) {
  const xp = Math.max(0, Math.floor(Number(value.xp) || 0));
  const focusBoostUntil = typeof value.focusBoostUntil === 'string'
    && Number.isFinite(Date.parse(value.focusBoostUntil))
    ? value.focusBoostUntil
    : '';
  const dailyStreakHistory = Array.isArray(value.dailyStreakHistory)
    ? value.dailyStreakHistory.map(validSeed).filter(Boolean).slice(-7)
    : [];
  const currentTime = Date.now();
  const activeBoosts = Number(focusBoostUntil && Date.parse(focusBoostUntil) > currentTime);
  const savedCipherVault = value.cipherVault && typeof value.cipherVault === 'object' ? value.cipherVault : {};
  const cipherVault = Object.freeze({
    dailyCompletedSeed: validSeed(savedCipherVault.dailyCompletedSeed),
    endlessLevel: Math.max(1, Math.floor(Number(savedCipherVault.endlessLevel) || 1)),
    levelsSolved: Math.max(0, Math.floor(Number(savedCipherVault.levelsSolved) || 0)),
    totalAttempts: Math.max(0, Math.floor(Number(savedCipherVault.totalAttempts) || 0)),
    boostersUsed: Math.max(0, Math.floor(Number(savedCipherVault.boostersUsed) || 0)),
    dailyWins: Math.max(0, Math.floor(Number(savedCipherVault.dailyWins) || 0)),
    endlessWins: Math.max(0, Math.floor(Number(savedCipherVault.endlessWins) || 0)),
    bestEndlessLevel: Math.max(0, Math.floor(Number(savedCipherVault.bestEndlessLevel) || 0)),
    lastVictoryAt: typeof savedCipherVault.lastVictoryAt === 'string'
      && Number.isFinite(Date.parse(savedCipherVault.lastVictoryAt))
      ? savedCipherVault.lastVictoryAt
      : '',
  });
  const savedCircuitLab = value.circuitLab && typeof value.circuitLab === 'object' ? value.circuitLab : {};
  const circuitLab = Object.freeze({
    level: Math.max(1, Math.floor(Number(savedCircuitLab.level) || 1)),
    gridsCompleted: Math.max(0, Math.floor(Number(savedCircuitLab.gridsCompleted) || 0)),
    totalRotations: Math.max(0, Math.floor(Number(savedCircuitLab.totalRotations) || 0)),
    bestGridSize: Math.min(8, Math.max(0, Math.floor(Number(savedCircuitLab.bestGridSize) || 0))),
    boostersUsed: Math.max(0, Math.floor(Number(savedCircuitLab.boostersUsed) || 0)),
    lastCompletedAt: typeof savedCircuitLab.lastCompletedAt === 'string'
      && Number.isFinite(Date.parse(savedCircuitLab.lastCompletedAt))
      ? savedCircuitLab.lastCompletedAt
      : '',
  });
  const savedMemoryMatrix = value.memoryMatrix && typeof value.memoryMatrix === 'object' ? value.memoryMatrix : {};
  const memoryMatrix = Object.freeze({
    dailyCompletedSeed: validSeed(savedMemoryMatrix.dailyCompletedSeed),
    endlessRound: Math.max(1, Math.floor(Number(savedMemoryMatrix.endlessRound) || 1)),
    roundsCleared: Math.max(0, Math.floor(Number(savedMemoryMatrix.roundsCleared) || 0)),
    bestRound: Math.max(0, Math.floor(Number(savedMemoryMatrix.bestRound) || 0)),
    mistakes: Math.max(0, Math.floor(Number(savedMemoryMatrix.mistakes) || 0)),
    shieldSaves: Math.max(0, Math.floor(Number(savedMemoryMatrix.shieldSaves) || 0)),
    boostersUsed: Math.max(0, Math.floor(Number(savedMemoryMatrix.boostersUsed) || 0)),
    lastClearAt: typeof savedMemoryMatrix.lastClearAt === 'string'
      && Number.isFinite(Date.parse(savedMemoryMatrix.lastClearAt))
      ? savedMemoryMatrix.lastClearAt
      : '',
  });
  const savedNumeraSprint = value.numeraSprint && typeof value.numeraSprint === 'object' ? value.numeraSprint : {};
  const numeraSprint = Object.freeze({
    dailyCompletedSeed: validSeed(savedNumeraSprint.dailyCompletedSeed),
    sprintsCompleted: Math.max(0, Math.floor(Number(savedNumeraSprint.sprintsCompleted) || 0)),
    highScore: Math.max(0, Math.floor(Number(savedNumeraSprint.highScore) || 0)),
    totalCorrect: Math.max(0, Math.floor(Number(savedNumeraSprint.totalCorrect) || 0)),
    bestCombo: Math.max(1, Math.min(5, Math.floor(Number(savedNumeraSprint.bestCombo) || 1))),
    boostersUsed: Math.max(0, Math.floor(Number(savedNumeraSprint.boostersUsed) || 0)),
    lastSprintAt: typeof savedNumeraSprint.lastSprintAt === 'string'
      && Number.isFinite(Date.parse(savedNumeraSprint.lastSprintAt))
      ? savedNumeraSprint.lastSprintAt
      : '',
  });
  const savedWordForge = value.wordForge && typeof value.wordForge === 'object' ? value.wordForge : {};
  const wordForge = Object.freeze({
    dailyCompletedSeed: validSeed(savedWordForge.dailyCompletedSeed),
    endlessRound: Math.max(1, Math.floor(Number(savedWordForge.endlessRound) || 1)),
    roundsCompleted: Math.max(0, Math.floor(Number(savedWordForge.roundsCompleted) || 0)),
    bestScore: Math.max(0, Math.floor(Number(savedWordForge.bestScore) || 0)),
    totalWords: Math.max(0, Math.floor(Number(savedWordForge.totalWords) || 0)),
    boostersUsed: Math.max(0, Math.floor(Number(savedWordForge.boostersUsed) || 0)),
    lastClearAt: typeof savedWordForge.lastClearAt === 'string'
      && Number.isFinite(Date.parse(savedWordForge.lastClearAt))
      ? savedWordForge.lastClearAt
      : '',
  });
  const savedPulseDrift = value.pulseDrift && typeof value.pulseDrift === 'object' ? value.pulseDrift : {};
  const pulseDrift = Object.freeze({
    dailyCompletedSeed: validSeed(savedPulseDrift.dailyCompletedSeed),
    runsCompleted: Math.max(0, Math.floor(Number(savedPulseDrift.runsCompleted) || 0)),
    bestScore: Math.max(0, Math.floor(Number(savedPulseDrift.bestScore) || 0)),
    totalScore: Math.max(0, Math.floor(Number(savedPulseDrift.totalScore) || 0)),
    totalCores: Math.max(0, Math.floor(Number(savedPulseDrift.totalCores) || 0)),
    bestCombo: Math.max(1, Math.min(4, Math.floor(Number(savedPulseDrift.bestCombo) || 1))),
    boostersUsed: Math.max(0, Math.floor(Number(savedPulseDrift.boostersUsed) || 0)),
    shieldsUsed: Math.max(0, Math.floor(Number(savedPulseDrift.shieldsUsed) || 0)),
    chronoSlowsUsed: Math.max(0, Math.floor(Number(savedPulseDrift.chronoSlowsUsed) || 0)),
    lastRunAt: typeof savedPulseDrift.lastRunAt === 'string'
      && Number.isFinite(Date.parse(savedPulseDrift.lastRunAt))
      ? savedPulseDrift.lastRunAt
      : '',
  });
  return Object.freeze({
    playerId: value.playerId,
    gems: Math.max(0, Math.floor(Number(value.gems) || 0)),
    xp,
    rank: rankForXP(xp).name,
    proPass: Boolean(value.proPass),
    proExpiresAt: typeof value.proExpiresAt === 'string'
      && Number.isFinite(Date.parse(value.proExpiresAt))
      ? value.proExpiresAt
      : '',
    winStreak: Math.max(0, Math.floor(Number(value.winStreak) || 0)),
    fastSolveCount: Math.max(0, Math.floor(Number(value.fastSolveCount) || 0)),
    struggleCount: Math.max(0, Math.floor(Number(value.struggleCount) || 0)),
    gemsSpent: Math.max(0, Math.floor(Number(value.gemsSpent) || 0)),
    puzzlesSolved: Math.max(
      Math.max(0, Math.floor(Number(value.puzzlesSolved) || 0)),
      value.dailyChallengeCompleted ? 1 : 0,
    ),
    campusWings: normalizeCampusWings(value.campusWings),
    cipherVault,
    circuitLab,
    memoryMatrix,
    numeraSprint,
    wordForge,
    pulseDrift,
    focusBoostUntil,
    activeBoosts,
    currentMultiplier: multiplierForState({ focusBoostUntil }),
    dailyMissionSeed: validSeed(value.dailyMissionSeed),
    dailyMissionCompleted: Boolean(value.dailyMissionCompleted),
    dailyRewardSeed: validSeed(value.dailyRewardSeed),
    dailyRewardGems: Math.max(0, Math.floor(Number(value.dailyRewardGems) || 0)),
    dailyStreak: Math.max(0, Math.floor(Number(value.dailyStreak) || 0)),
    dailyStreakHistory: Object.freeze(dailyStreakHistory),
    streakProtectedSeed: validSeed(value.streakProtectedSeed),
    dailyChallengeSeed: typeof value.dailyChallengeSeed === 'string' ? value.dailyChallengeSeed : '',
    dailyChallengeCompleted: Boolean(value.dailyChallengeCompleted),
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : new Date().toISOString(),
  });
}

function getGuestPlayerId() {
  const savedId = window.localStorage.getItem(GUEST_ID_KEY);
  if (savedId) return savedId;
  const randomPart = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const playerId = `guest-${randomPart}`;
  window.localStorage.setItem(GUEST_ID_KEY, playerId);
  return playerId;
}

function resolvePlayerId(playerId) {
  if (typeof playerId === 'string' && playerId.trim()) return playerId.trim();
  return getGuestPlayerId();
}

function storageKey(playerId) {
  return `${STORAGE_PREFIX}:${encodeURIComponent(playerId)}`;
}

function readLocalState(playerId) {
  const serialized = window.localStorage.getItem(storageKey(playerId));
  if (!serialized) return null;

  const parsed = JSON.parse(serialized);
  if (!parsed || typeof parsed !== 'object' || parsed.playerId !== playerId) {
    throw new Error('Saved game economy data is invalid. Clear this game’s saved data and try again.');
  }
  return makeSnapshot(parsed);
}

function persist(nextState) {
  window.localStorage.setItem(storageKey(nextState.playerId), JSON.stringify(nextState));
}

function dispatch(name, detail) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

function publish() {
  const snapshot = getState();
  for (const subscriber of subscribers) {
    try {
      subscriber(snapshot);
    } catch (error) {
      console.error('A game economy subscriber failed.', error);
      dispatch('economy:subscriber-error', { error });
    }
  }
}

function publishSyncError(error, operation) {
  console.error(`Game economy ${operation} sync failed.`, error);
  dispatch('economy:sync-error', {
    operation,
    message: error instanceof Error ? error.message : 'The game could not sync with the server.',
  });
}

function scheduleSave(snapshot, transaction = null) {
  if (!syncAdapter?.save) return;
  const syncTransaction = transaction
    ? {
        ...transaction,
        referenceId: transaction.referenceId
          ?? (transaction.type === 'welcome-bonus'
            ? `welcome:${snapshot.playerId}`
            : transaction.label === 'Daily campus reward'
              ? `daily_reward:${snapshot.dailyRewardSeed}`
              : `economy:${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`),
      }
    : null;
  const adapter = syncAdapter;
  syncQueue = syncQueue
    .then(() => adapter.save(snapshot.playerId, snapshot, syncTransaction))
    .catch((error) => publishSyncError(error, 'save'));
}

function createWelcomeState(playerId) {
  const welcomeState = makeSnapshot({
    playerId,
    gems: WELCOME_GEMS,
    xp: 0,
    proPass: false,
    winStreak: 0,
    fastSolveCount: 0,
    struggleCount: 0,
    gemsSpent: 0,
    puzzlesSolved: 0,
    campusWings: {},
    cipherVault: {},
    circuitLab: {},
    memoryMatrix: {},
    numeraSprint: {},
    wordForge: {},
    pulseDrift: {},
    focusBoostUntil: '',
    dailyMissionSeed: '',
    dailyMissionCompleted: false,
    dailyRewardSeed: '',
    dailyRewardGems: 0,
    dailyStreak: 0,
    dailyStreakHistory: [],
    streakProtectedSeed: '',
    dailyChallengeSeed: '',
    dailyChallengeCompleted: false,
  });
  persist(welcomeState);
  state = welcomeState;
  publish();
  dispatch('economy:transaction', {
    type: 'welcome-bonus',
    delta: WELCOME_GEMS,
    gems: WELCOME_GEMS,
    label: 'Welcome bonus',
    state: welcomeState,
  });
  dispatch('economy:welcome-bonus', { gems: WELCOME_GEMS, state: welcomeState });
  scheduleSave(welcomeState, {
    type: 'welcome-bonus',
    delta: WELCOME_GEMS,
    label: 'Welcome bonus',
  });
  return welcomeState;
}

function requireState() {
  if (!state) throw new Error('Initialize the game economy before using it.');
  return state;
}

function requirePositiveAmount(amount, label) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError(`${label} must be a positive whole number.`);
  }
}

function commit(nextValue, transaction) {
  const current = requireState();
  const nextState = makeSnapshot({
    ...current,
    ...nextValue,
    updatedAt: new Date().toISOString(),
  });
  persist(nextState);
  state = nextState;
  publish();
  if (transaction) {
    dispatch('economy:transaction', {
      ...transaction,
      gems: nextState.gems,
      state: nextState,
    });
  }
  scheduleSave(nextState, transaction);
  return nextState;
}

export function configureEconomySync(adapter = null) {
  if (adapter !== null && (
    typeof adapter.load !== 'function'
    || typeof adapter.save !== 'function'
  )) {
    throw new TypeError('An economy sync adapter must provide async load(playerId) and save(playerId, state) functions.');
  }
  syncAdapter = adapter;
}

export async function initializeEconomy(playerId) {
  const resolvedId = resolvePlayerId(playerId);
  const localState = readLocalState(resolvedId);
  state = localState;
  if (localState) publish();

  if (syncAdapter) {
    try {
      const remoteState = await syncAdapter.load(resolvedId);
      if (remoteState) {
        state = makeSnapshot({ ...remoteState, playerId: resolvedId });
        persist(state);
        publish();
        if (syncAdapter) scheduleSave(state);
        return getState();
      }
    } catch (error) {
      publishSyncError(error, 'load');
      if (!state) return createWelcomeState(resolvedId);
      return getState();
    }
  }

  if (!state) return createWelcomeState(resolvedId);
  if (syncAdapter) scheduleSave(state);
  return getState();
}

export function subscribe(listener) {
  if (typeof listener !== 'function') throw new TypeError('Economy subscribers must be functions.');
  subscribers.add(listener);
  if (state) listener(getState());
  return () => subscribers.delete(listener);
}

export function getState() {
  return state ? makeSnapshot(state) : null;
}

export function getRankProgress() {
  const currentState = requireState();
  const index = RANKS.findIndex((rank) => rank.name === currentState.rank);
  const currentRank = RANKS[index];
  const nextRank = RANKS[index + 1] ?? null;
  const xpIntoRank = currentState.xp - currentRank.minXP;
  const xpForRank = nextRank ? nextRank.minXP - currentRank.minXP : 0;
  return Object.freeze({
    rank: currentRank.name,
    nextRank: nextRank?.name ?? null,
    currentXP: currentState.xp,
    nextRankXP: nextRank?.minXP ?? null,
    xpToNextRank: nextRank ? Math.max(0, nextRank.minXP - currentState.xp) : 0,
    progress: nextRank ? Math.min(100, Math.round((xpIntoRank / xpForRank) * 100)) : 100,
  });
}

export function spendGems(amount, label = 'Game action') {
  requirePositiveAmount(amount, 'Gem cost');
  const currentState = requireState();
  if (currentState.gems < amount) {
    dispatch('economy:insufficient-gems', {
      label,
      requiredGems: amount,
      currentGems: currentState.gems,
      missingGems: amount - currentState.gems,
    });
    return false;
  }
  commit({
    gems: currentState.gems - amount,
    gemsSpent: currentState.gemsSpent + amount,
  }, { type: 'spend', delta: -amount, label });
  return true;
}

export function addGems(amount, label = 'Reward') {
  requirePositiveAmount(amount, 'Gem reward');
  const currentState = requireState();
  return commit({ gems: currentState.gems + amount }, { type: 'earn', delta: amount, label });
}

export function addXP(amount, label = 'XP earned') {
  requirePositiveAmount(amount, 'XP reward');
  const currentState = requireState();
  const awardedXP = amount * multiplierForState(currentState);
  if (!Number.isSafeInteger(awardedXP)) throw new RangeError('The multiplied XP reward exceeds the supported range.');
  const nextState = commit({ xp: currentState.xp + awardedXP }, { type: 'xp', delta: 0, label });
  if (nextState.rank !== currentState.rank) {
    dispatch('economy:rank-up', { previousRank: currentState.rank, rank: nextState.rank, state: nextState });
  }
  return nextState;
}

export function toggleProPass() {
  const currentState = requireState();
  const nextState = commit({ proPass: !currentState.proPass }, { type: 'pro-pass', delta: 0, label: 'Pro Pass updated' });
  return nextState.proPass;
}

export function recordWin() {
  const currentState = requireState();
  return commit({
    winStreak: currentState.winStreak + 1,
    fastSolveCount: 0,
    struggleCount: currentState.struggleCount,
  });
}

export function recordFastSolve() {
  const currentState = requireState();
  return commit({
    winStreak: currentState.winStreak + 1,
    fastSolveCount: currentState.fastSolveCount + 1,
    struggleCount: 0,
  });
}

export function recordStruggle() {
  const currentState = requireState();
  return commit({
    winStreak: 0,
    fastSolveCount: 0,
    struggleCount: currentState.struggleCount + 1,
  });
}

export function getDailySeed(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('The daily seed date must be a valid Date.');
  }
  return date.toISOString().slice(0, 10);
}

function daysBetween(firstSeed, secondSeed) {
  return Math.round((Date.parse(`${secondSeed}T00:00:00Z`) - Date.parse(`${firstSeed}T00:00:00Z`)) / 86_400_000);
}

function getDailyRewardAmount(seed) {
  let hash = 0;
  for (const character of seed) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return DAILY_REWARD_MIN + (hash % DAILY_REWARD_VARIANCE);
}

export function getDailyMissionState() {
  const currentState = requireState();
  const seed = getDailySeed();
  return Object.freeze({
    seed,
    completed: (currentState.dailyMissionSeed === seed && currentState.dailyMissionCompleted)
      || (currentState.dailyChallengeSeed === seed && currentState.dailyChallengeCompleted),
    objective: 'Solve today’s Pattern Pulse in the arcade',
  });
}

export function recordPuzzleSolved() {
  const currentState = requireState();
  return commit({ puzzlesSolved: currentState.puzzlesSolved + 1 });
}

export function claimDailyReward() {
  const currentState = requireState();
  const seed = getDailySeed();
  if (currentState.dailyRewardSeed === seed) return false;
  const missionCompleted = (currentState.dailyMissionSeed === seed && currentState.dailyMissionCompleted)
    || (currentState.dailyChallengeSeed === seed && currentState.dailyChallengeCompleted);
  if (!missionCompleted) {
    dispatch('economy:daily-reward-locked', { seed });
    return false;
  }

  const previousClaimGap = currentState.dailyRewardSeed
    ? daysBetween(currentState.dailyRewardSeed, seed)
    : 0;
  const recoverySeed = getDailySeed(new Date(Date.now() - 86_400_000));
  const protectedGap = previousClaimGap === 2 && currentState.streakProtectedSeed === recoverySeed;
  const streak = previousClaimGap === 1 || protectedGap ? currentState.dailyStreak + 1 : 1;
  const recoveredHistory = protectedGap
    ? [...currentState.dailyStreakHistory, recoverySeed]
    : currentState.dailyStreakHistory;
  const reward = getDailyRewardAmount(seed);
  const nextState = commit({
    gems: currentState.gems + reward,
    dailyRewardSeed: seed,
    dailyRewardGems: reward,
    dailyStreak: streak,
    dailyStreakHistory: [...recoveredHistory, seed].slice(-7),
    streakProtectedSeed: '',
  }, { type: 'earn', delta: reward, label: 'Daily campus reward' });
  dispatch('economy:daily-reward-claimed', { seed, gems: reward, streak, state: nextState });
  return reward;
}

export function protectDailyStreak() {
  const currentState = requireState();
  const today = getDailySeed();
  const recoverySeed = getDailySeed(new Date(Date.now() - 86_400_000));
  if (
    currentState.dailyStreak < 1
    || !currentState.dailyRewardSeed
    || currentState.dailyRewardSeed === today
    || daysBetween(currentState.dailyRewardSeed, today) !== 2
    || currentState.streakProtectedSeed === recoverySeed
  ) return false;
  if (!spendGems(DAILY_STREAK_PROTECTION_COST, 'Protect daily streak')) return false;
  const nextState = commit({ streakProtectedSeed: recoverySeed });
  dispatch('economy:streak-protected', { seed: recoverySeed, state: nextState });
  return true;
}

export function startWingUpgrade(wingId) {
  if (!CAMPUS_WING_IDS.includes(wingId)) throw new RangeError('Choose a valid campus wing.');
  const currentState = requireState();
  const wing = currentState.campusWings[wingId];
  if (wing.build || wing.level >= 10) return false;
  const requiredXP = wing.level * 40;
  if (currentState.xp < requiredXP) {
    dispatch('economy:upgrade-requirement', {
      wingId,
      requiredXP,
      currentXP: currentState.xp,
    });
    return false;
  }
  const gemCost = 50 + wing.level * 35;
  if (!spendGems(gemCost, `${wingId} upgrade`)) return false;
  const startedAt = Date.now();
  const durationMs = wing.level * 90_000;
  const campusWings = {
    ...currentState.campusWings,
    [wingId]: {
      ...wing,
      build: {
        targetLevel: wing.level + 1,
        startedAt: new Date(startedAt).toISOString(),
        completesAt: new Date(startedAt + durationMs).toISOString(),
      },
    },
  };
  commit({ campusWings });
  dispatch('economy:wing-build-started', { wingId, state: getState() });
  return true;
}

function finishWingBuild(wingId, label) {
  const currentState = requireState();
  const wing = currentState.campusWings[wingId];
  if (!wing.build) return false;
  const campusWings = {
    ...currentState.campusWings,
    [wingId]: { level: wing.build.targetLevel, build: null },
  };
  const previousRank = currentState.rank;
  const xpEarned = 25 * multiplierForState(currentState);
  const nextState = commit({
    campusWings,
    xp: currentState.xp + xpEarned,
  }, { type: 'xp', delta: 0, label });
  dispatch('economy:wing-upgraded', { wingId, level: campusWings[wingId].level, xpEarned, state: nextState });
  if (nextState.rank !== previousRank) {
    dispatch('economy:rank-up', { previousRank, rank: nextState.rank, state: nextState });
  }
  return true;
}

export function completeWingUpgrade(wingId, now = Date.now()) {
  if (!CAMPUS_WING_IDS.includes(wingId)) throw new RangeError('Choose a valid campus wing.');
  const build = requireState().campusWings[wingId].build;
  if (!build || Date.parse(build.completesAt) > now) return false;
  return finishWingBuild(wingId, 'Campus wing completed');
}

export function boostWingUpgrade(wingId) {
  if (!CAMPUS_WING_IDS.includes(wingId)) throw new RangeError('Choose a valid campus wing.');
  if (!requireState().campusWings[wingId].build) return false;
  if (!spendGems(INSTANT_WING_BOOST_COST, `${wingId} instant boost`)) return false;
  return finishWingBuild(wingId, 'Campus wing instant boost');
}

export function activateFocusBoost() {
  const currentState = requireState();
  if (currentState.focusBoostUntil && Date.parse(currentState.focusBoostUntil) > Date.now()) return false;
  if (!spendGems(90, 'Focus overdrive')) return false;
  const focusBoostUntil = new Date(Date.now() + 5 * 60_000).toISOString();
  commit({ focusBoostUntil });
  dispatch('economy:focus-boost-activated', { expiresAt: focusBoostUntil });
  return true;
}

export function getDailyChallengeState() {
  const currentState = requireState();
  const seed = getDailySeed();
  return Object.freeze({
    seed,
    completed: currentState.dailyChallengeSeed === seed && currentState.dailyChallengeCompleted,
  });
}

export function completeDailyChallenge() {
  const currentState = requireState();
  const seed = getDailySeed();
  if (currentState.dailyChallengeSeed === seed && currentState.dailyChallengeCompleted) return false;
  commit({
    dailyChallengeSeed: seed,
    dailyChallengeCompleted: true,
    dailyMissionSeed: seed,
    dailyMissionCompleted: true,
    puzzlesSolved: currentState.puzzlesSolved + 1,
  });
  dispatch('economy:daily-mission-complete', { seed });
  return true;
}

export function completeCipherVaultLevel({ mode, level, seed, attempts }) {
  if (mode !== 'daily' && mode !== 'endless') {
    throw new TypeError('CipherVault mode must be daily or endless.');
  }
  if (!Number.isSafeInteger(level) || level < 1) {
    throw new RangeError('CipherVault level must be a positive whole number.');
  }
  if (!Number.isSafeInteger(attempts) || attempts < 1) {
    throw new RangeError('CipherVault attempts must be a positive whole number.');
  }

  const currentState = requireState();
  const currentVault = currentState.cipherVault;
  const today = getDailySeed();
  if (mode === 'daily') {
    if (seed !== today || currentVault.dailyCompletedSeed === today) return false;
  } else if (level !== currentVault.endlessLevel) {
    return false;
  }

  const proFactor = currentState.proPass ? CIPHER_VAULT_PRO_BONUS : 1;
  const gemReward = Math.round(15 * proFactor);
  const xpReward = Math.round(50 * multiplierForState(currentState) * proFactor);
  const previousRank = currentState.rank;
  const nextLevel = mode === 'endless' ? level + 1 : currentVault.endlessLevel;
  const nextVault = {
    ...currentVault,
    dailyCompletedSeed: mode === 'daily' ? today : currentVault.dailyCompletedSeed,
    endlessLevel: nextLevel,
    levelsSolved: currentVault.levelsSolved + 1,
    totalAttempts: currentVault.totalAttempts + attempts,
    dailyWins: currentVault.dailyWins + Number(mode === 'daily'),
    endlessWins: currentVault.endlessWins + Number(mode === 'endless'),
    bestEndlessLevel: mode === 'endless'
      ? Math.max(currentVault.bestEndlessLevel, level)
      : currentVault.bestEndlessLevel,
    lastVictoryAt: new Date().toISOString(),
  };
  const nextState = commit({
    gems: currentState.gems + gemReward,
    xp: currentState.xp + xpReward,
    cipherVault: nextVault,
  }, {
    type: 'earn',
    delta: gemReward,
    label: `CipherVault ${mode === 'daily' ? 'Daily Vault' : `Endless Lv.${level}`} reward`,
  });
  if (nextState.rank !== previousRank) {
    dispatch('economy:rank-up', { previousRank, rank: nextState.rank, state: nextState });
  }
  const result = Object.freeze({
    mode,
    level,
    nextLevel,
    gemReward,
    xpReward,
    attempts,
    state: nextState,
  });
  dispatch('economy:cipher-vault-level-complete', result);
  return result;
}

export function recordCipherVaultBooster() {
  const currentState = requireState();
  return commit({
    cipherVault: {
      ...currentState.cipherVault,
      boostersUsed: currentState.cipherVault.boostersUsed + 1,
    },
  });
}

export function completeCircuitLabGrid({ level, gridSize, rotations, fastSolve = false }) {
  if (!Number.isSafeInteger(level) || level < 1) {
    throw new RangeError('CircuitLab level must be a positive whole number.');
  }
  if (!Number.isSafeInteger(gridSize) || gridSize < 5 || gridSize > 8) {
    throw new RangeError('CircuitLab grid size must be between 5 and 8.');
  }
  if (!Number.isSafeInteger(rotations) || rotations < 0) {
    throw new RangeError('CircuitLab rotations must be a non-negative whole number.');
  }

  const currentState = requireState();
  const currentCircuit = currentState.circuitLab;
  if (level !== currentCircuit.level) return false;

  const proFactor = currentState.proPass ? ARCADE_PRO_BONUS : 1;
  const gemReward = Math.round((18 + gridSize * 2) * proFactor);
  const xpReward = Math.round((50 + gridSize * 8) * multiplierForState(currentState) * proFactor);
  const previousRank = currentState.rank;
  const nextState = commit({
    gems: currentState.gems + gemReward,
    xp: currentState.xp + xpReward,
    puzzlesSolved: currentState.puzzlesSolved + 1,
    winStreak: currentState.winStreak + 1,
    fastSolveCount: fastSolve ? currentState.fastSolveCount + 1 : 0,
    struggleCount: fastSolve ? 0 : currentState.struggleCount,
    circuitLab: {
      ...currentCircuit,
      level: level + 1,
      gridsCompleted: currentCircuit.gridsCompleted + 1,
      totalRotations: currentCircuit.totalRotations + rotations,
      bestGridSize: Math.max(currentCircuit.bestGridSize, gridSize),
      lastCompletedAt: new Date().toISOString(),
    },
  }, {
    type: 'earn',
    delta: gemReward,
    label: `CircuitLab grid ${gridSize}×${gridSize} reward`,
  });
  if (nextState.rank !== previousRank) {
    dispatch('economy:rank-up', { previousRank, rank: nextState.rank, state: nextState });
  }
  const result = Object.freeze({ level, gridSize, rotations, gemReward, xpReward, state: nextState });
  dispatch('economy:circuit-lab-grid-complete', result);
  return result;
}

export function recordCircuitLabBooster() {
  const currentState = requireState();
  return commit({
    circuitLab: {
      ...currentState.circuitLab,
      boostersUsed: currentState.circuitLab.boostersUsed + 1,
    },
  });
}

export function completeMemoryMatrixRound({
  mode,
  round,
  seed,
  comboMultiplier = 1,
  fastSolve = false,
}) {
  if (mode !== 'daily' && mode !== 'endless') {
    throw new TypeError('MemoryMatrix mode must be daily or endless.');
  }
  if (!Number.isSafeInteger(round) || round < 1) {
    throw new RangeError('MemoryMatrix round must be a positive whole number.');
  }
  if (!Number.isFinite(comboMultiplier) || comboMultiplier < 1 || comboMultiplier > 3) {
    throw new RangeError('MemoryMatrix combo multiplier must be between 1 and 3.');
  }

  const currentState = requireState();
  const currentMemory = currentState.memoryMatrix;
  const today = getDailySeed();
  if (mode === 'daily') {
    if (seed !== today || currentMemory.dailyCompletedSeed === today) return false;
  } else if (round !== currentMemory.endlessRound) {
    return false;
  }

  const proFactor = currentState.proPass ? ARCADE_PRO_BONUS : 1;
  const gemReward = Math.round(Math.min(45, 12 + Math.floor(round * 1.5)) * comboMultiplier * proFactor);
  const xpReward = Math.round((35 + Math.min(round, 50) * 4) * comboMultiplier * multiplierForState(currentState) * proFactor);
  const previousRank = currentState.rank;
  const nextRound = mode === 'endless' ? round + 1 : currentMemory.endlessRound;
  const nextState = commit({
    gems: currentState.gems + gemReward,
    xp: currentState.xp + xpReward,
    puzzlesSolved: currentState.puzzlesSolved + 1,
    winStreak: currentState.winStreak + 1,
    fastSolveCount: fastSolve ? currentState.fastSolveCount + 1 : 0,
    struggleCount: fastSolve ? 0 : currentState.struggleCount,
    memoryMatrix: {
      ...currentMemory,
      dailyCompletedSeed: mode === 'daily' ? today : currentMemory.dailyCompletedSeed,
      endlessRound: nextRound,
      roundsCleared: currentMemory.roundsCleared + 1,
      bestRound: Math.max(currentMemory.bestRound, round),
      lastClearAt: new Date().toISOString(),
    },
  }, {
    type: 'earn',
    delta: gemReward,
    label: `MemoryMatrix ${mode === 'daily' ? 'Daily' : `Round ${round}`} reward`,
  });
  if (nextState.rank !== previousRank) {
    dispatch('economy:rank-up', { previousRank, rank: nextState.rank, state: nextState });
  }
  const result = Object.freeze({
    mode,
    round,
    nextRound,
    comboMultiplier,
    gemReward,
    xpReward,
    state: nextState,
  });
  dispatch('economy:memory-matrix-round-complete', result);
  return result;
}

export function recordMemoryMatrixBooster() {
  const currentState = requireState();
  return commit({
    memoryMatrix: {
      ...currentState.memoryMatrix,
      boostersUsed: currentState.memoryMatrix.boostersUsed + 1,
    },
  });
}

export function recordMemoryMatrixMistake(shielded = false) {
  const currentState = requireState();
  return commit({
    memoryMatrix: {
      ...currentState.memoryMatrix,
      mistakes: currentState.memoryMatrix.mistakes + 1,
      shieldSaves: currentState.memoryMatrix.shieldSaves + Number(shielded),
    },
  });
}

export function completeNumeraSprint({ score, correct, bestCombo, seed, fastSolve = false }) {
  if (!Number.isSafeInteger(score) || score < 0) {
    throw new RangeError('NumeraSprint score must be a non-negative whole number.');
  }
  if (!Number.isSafeInteger(correct) || correct < 0) {
    throw new RangeError('NumeraSprint correct-answer count must be a non-negative whole number.');
  }
  if (!Number.isSafeInteger(bestCombo) || bestCombo < 1 || bestCombo > 5) {
    throw new RangeError('NumeraSprint best combo must be between 1 and 5.');
  }

  const currentState = requireState();
  const currentSprint = currentState.numeraSprint;
  const today = getDailySeed();
  if (seed !== today) return false;
  const dailyBonus = currentSprint.dailyCompletedSeed === today ? 0 : 12;
  const milestones = [5, 10, 20].filter((threshold) => correct >= threshold).length;
  const proFactor = currentState.proPass ? ARCADE_PRO_BONUS : 1;
  const gemReward = Math.round((8 + Math.floor(score / 75) * 2 + milestones * 3 + dailyBonus) * proFactor);
  const xpReward = Math.round((15 + correct * 3 + milestones * 8) * multiplierForState(currentState) * proFactor);
  const previousRank = currentState.rank;
  const nextState = commit({
    gems: currentState.gems + gemReward,
    xp: currentState.xp + xpReward,
    puzzlesSolved: currentState.puzzlesSolved + 1,
    winStreak: currentState.winStreak + 1,
    fastSolveCount: fastSolve ? currentState.fastSolveCount + 1 : 0,
    struggleCount: fastSolve ? 0 : currentState.struggleCount,
    numeraSprint: {
      ...currentSprint,
      dailyCompletedSeed: today,
      sprintsCompleted: currentSprint.sprintsCompleted + 1,
      highScore: Math.max(currentSprint.highScore, score),
      totalCorrect: currentSprint.totalCorrect + correct,
      bestCombo: Math.max(currentSprint.bestCombo, bestCombo),
      lastSprintAt: new Date().toISOString(),
    },
  }, {
    type: 'earn',
    delta: gemReward,
    label: `NumeraSprint ${correct}-answer sprint reward`,
  });
  if (nextState.rank !== previousRank) {
    dispatch('economy:rank-up', { previousRank, rank: nextState.rank, state: nextState });
  }
  const result = Object.freeze({ score, correct, bestCombo, milestones, dailyBonus, gemReward, xpReward, state: nextState });
  dispatch('economy:numera-sprint-complete', result);
  return result;
}

export function recordNumeraSprintBooster() {
  const currentState = requireState();
  return commit({
    numeraSprint: {
      ...currentState.numeraSprint,
      boostersUsed: currentState.numeraSprint.boostersUsed + 1,
    },
  });
}

export function completeWordForgeRound({
  mode,
  round,
  seed,
  score,
  targetScore,
  words,
  comboMultiplier = 1,
  fastSolve = false,
}) {
  if (mode !== 'daily' && mode !== 'endless') {
    throw new TypeError('WordForge mode must be daily or endless.');
  }
  if (!Number.isSafeInteger(round) || round < 1) {
    throw new RangeError('WordForge round must be a positive whole number.');
  }
  if (!Number.isSafeInteger(score) || score < 0 || !Number.isSafeInteger(targetScore) || targetScore < 1 || score < targetScore) {
    throw new RangeError('WordForge score must meet its positive round target.');
  }
  if (!Number.isSafeInteger(words) || words < 1) {
    throw new RangeError('WordForge must complete at least one valid word.');
  }
  if (!Number.isFinite(comboMultiplier) || comboMultiplier < 1 || comboMultiplier > 3) {
    throw new RangeError('WordForge combo multiplier must be between 1 and 3.');
  }

  const currentState = requireState();
  const currentForge = currentState.wordForge;
  const today = getDailySeed();
  if (mode === 'daily') {
    if (seed !== today || currentForge.dailyCompletedSeed === today) return false;
  } else if (round !== currentForge.endlessRound) {
    return false;
  }

  const proFactor = currentState.proPass ? ARCADE_PRO_BONUS : 1;
  const gemReward = Math.round(Math.min(50, 12 + Math.floor(score / 15)) * comboMultiplier * proFactor);
  const xpReward = Math.round((30 + Math.floor(score / 2)) * comboMultiplier * multiplierForState(currentState) * proFactor);
  const previousRank = currentState.rank;
  const nextRound = mode === 'endless' ? round + 1 : currentForge.endlessRound;
  const nextState = commit({
    gems: currentState.gems + gemReward,
    xp: currentState.xp + xpReward,
    puzzlesSolved: currentState.puzzlesSolved + 1,
    winStreak: currentState.winStreak + 1,
    fastSolveCount: fastSolve ? currentState.fastSolveCount + 1 : 0,
    struggleCount: fastSolve ? 0 : currentState.struggleCount,
    wordForge: {
      ...currentForge,
      dailyCompletedSeed: mode === 'daily' ? today : currentForge.dailyCompletedSeed,
      endlessRound: nextRound,
      roundsCompleted: currentForge.roundsCompleted + 1,
      bestScore: Math.max(currentForge.bestScore, score),
      totalWords: currentForge.totalWords + words,
      lastClearAt: new Date().toISOString(),
    },
  }, {
    type: 'earn',
    delta: gemReward,
    label: `WordForge ${mode === 'daily' ? 'Daily' : `Round ${round}`} reward`,
  });
  if (nextState.rank !== previousRank) {
    dispatch('economy:rank-up', { previousRank, rank: nextState.rank, state: nextState });
  }
  const result = Object.freeze({
    mode,
    round,
    nextRound,
    score,
    targetScore,
    words,
    comboMultiplier,
    gemReward,
    xpReward,
    state: nextState,
  });
  dispatch('economy:word-forge-round-complete', result);
  return result;
}

export function recordWordForgeBooster() {
  const currentState = requireState();
  return commit({
    wordForge: {
      ...currentState.wordForge,
      boostersUsed: currentState.wordForge.boostersUsed + 1,
    },
  });
}

export function completePulseDriftRun({
  mode,
  seed,
  score,
  combo,
  coresCollected,
  fastSolve = false,
}) {
  if (mode !== 'daily' && mode !== 'endless') {
    throw new TypeError('PulseDrift mode must be daily or endless.');
  }
  if (!Number.isSafeInteger(score) || score < 0) {
    throw new RangeError('PulseDrift score must be a non-negative whole number.');
  }
  if (!Number.isSafeInteger(combo) || combo < 1 || combo > 4) {
    throw new RangeError('PulseDrift combo must be between 1 and 4.');
  }
  if (!Number.isSafeInteger(coresCollected) || coresCollected < 0) {
    throw new RangeError('PulseDrift core count must be a non-negative whole number.');
  }

  const currentState = requireState();
  const currentDrift = currentState.pulseDrift;
  const today = getDailySeed();
  if (mode === 'daily' && seed !== today) return false;

  const dailyBonus = mode === 'daily' && currentDrift.dailyCompletedSeed !== today ? 12 : 0;
  const milestones = [50, 100, 200, 350].filter((threshold) => score >= threshold).length;
  const proFactor = currentState.proPass ? ARCADE_PRO_BONUS : 1;
  const gemReward = Math.round((8 + Math.floor(score / 75) * 2 + Math.min(12, coresCollected) + milestones * 2 + dailyBonus) * proFactor);
  const xpReward = Math.round((18 + Math.floor(score / 2) + coresCollected * 4 + milestones * 8) * multiplierForState(currentState) * proFactor);
  const previousRank = currentState.rank;
  const nextState = commit({
    gems: currentState.gems + gemReward,
    xp: currentState.xp + xpReward,
    puzzlesSolved: currentState.puzzlesSolved + 1,
    winStreak: score >= 25 ? currentState.winStreak + 1 : currentState.winStreak,
    fastSolveCount: fastSolve ? currentState.fastSolveCount + 1 : 0,
    struggleCount: score < 25 ? currentState.struggleCount + 1 : 0,
    pulseDrift: {
      ...currentDrift,
      dailyCompletedSeed: mode === 'daily' ? today : currentDrift.dailyCompletedSeed,
      runsCompleted: currentDrift.runsCompleted + 1,
      bestScore: Math.max(currentDrift.bestScore, score),
      totalScore: currentDrift.totalScore + score,
      totalCores: currentDrift.totalCores + coresCollected,
      bestCombo: Math.max(currentDrift.bestCombo, combo),
      lastRunAt: new Date().toISOString(),
    },
  }, {
    type: 'earn',
    delta: gemReward,
    label: `PulseDrift ${mode === 'daily' ? 'Daily Drift' : 'Endless'} reward`,
  });
  if (nextState.rank !== previousRank) {
    dispatch('economy:rank-up', { previousRank, rank: nextState.rank, state: nextState });
  }
  const result = Object.freeze({
    mode,
    score,
    combo,
    coresCollected,
    milestones,
    dailyBonus,
    gemReward,
    xpReward,
    state: nextState,
  });
  dispatch('economy:pulse-drift-run-complete', result);
  return result;
}

export function recordPulseDriftBooster(kind) {
  if (kind !== 'shield' && kind !== 'chrono') {
    throw new TypeError('PulseDrift booster must be shield or chrono.');
  }
  const currentState = requireState();
  const currentDrift = currentState.pulseDrift;
  return commit({
    pulseDrift: {
      ...currentDrift,
      boostersUsed: currentDrift.boostersUsed + 1,
      shieldsUsed: currentDrift.shieldsUsed + Number(kind === 'shield'),
      chronoSlowsUsed: currentDrift.chronoSlowsUsed + Number(kind === 'chrono'),
    },
  });
}

export async function flushEconomySync() {
  await syncQueue;
  await syncAdapter?.flush?.();
}
