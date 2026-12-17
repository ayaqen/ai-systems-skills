const REQUIRED_KEYS = Object.freeze([
  'taskKind', 'risk', 'dataSensitivity', 'externalAction', 'contextTokens', 'retryCount',
]);
const TASK_KINDS = new Set(['extract', 'summarize', 'reason']);
const RISKS = new Set(['low', 'high']);
const SENSITIVITIES = new Set(['public', 'private']);
const LONG_CONTEXT_THRESHOLD = 32_000;
const TASK_LABELS = Object.freeze({
  extract: 'extraction',
  summarize: 'summarization',
  reason: 'reasoning',
});

function isValidInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const keys = Object.keys(input);
  if (keys.length !== REQUIRED_KEYS.length
    || !REQUIRED_KEYS.every((key) => Object.hasOwn(input, key))) return false;
  return TASK_KINDS.has(input.taskKind)
    && RISKS.has(input.risk)
    && SENSITIVITIES.has(input.dataSensitivity)
    && typeof input.externalAction === 'boolean'
    && Number.isInteger(input.contextTokens)
    && input.contextTokens >= 1 && input.contextTokens <= 128_000
    && Number.isInteger(input.retryCount)
    && input.retryCount >= 0 && input.retryCount <= 3;
}

/**
 * Simulate a route for caller-supplied labels. A host must independently
 * establish the labels and enforce its own permissions and retry counter.
 * Always stop automation on review, including when retries alone triggered it.
 * requiresApproval flags the additional clearance needed for sensitive work.
 * maxRetries caps total retries on the route and never resets the counter.
 */
export function routeTask(input) {
  if (!isValidInput(input)) throw new TypeError('Invalid routing input');
  const reviewReasons = [
    input.dataSensitivity === 'private' && 'Private data requires the review capability profile.',
    input.risk === 'high' && 'High-risk work requires the review capability profile.',
    input.externalAction && 'External actions require approval and the review capability profile.',
    input.retryCount >= 2 && 'Two or more retries require review before another attempt.',
  ].filter(Boolean);

  if (reviewReasons.length > 0) {
    return {
      route: 'review', reasons: reviewReasons,
      maxRetries: 0,
      requiresApproval: input.externalAction || input.risk === 'high' || input.dataSensitivity === 'private',
    };
  }

  const generalReasons = [
    input.taskKind === 'reason' && 'Reasoning tasks use the general capability profile.',
    input.contextTokens > LONG_CONTEXT_THRESHOLD && 'Long context uses the general capability profile.',
  ].filter(Boolean);
  if (generalReasons.length > 0) {
    return { route: 'general', reasons: generalReasons, maxRetries: 1, requiresApproval: false };
  }

  return {
    route: 'fast',
    reasons: [`Low-risk ${TASK_LABELS[input.taskKind]} fits the fast capability profile.`],
    maxRetries: 2,
    requiresApproval: false,
  };
}
