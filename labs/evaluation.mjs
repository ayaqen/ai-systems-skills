const MAX_TEXT_LENGTH = 10_000;
const MAX_CONTEXT_LENGTH = 100_000;
const MAX_ANSWERS = 100;
const MAX_CASES = 1_000;
const SQUAD_PUNCTUATION = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/g;
const ARTICLES = /(?<![\p{L}\p{N}_])(a|an|the)(?![\p{L}\p{N}_])/gu;

function validateText(value, label, maxLength = MAX_TEXT_LENGTH) {
  if (typeof value !== 'string' || value.length > maxLength) {
    throw new TypeError(`${label} must be a string no longer than ${maxLength} characters`);
  }
}

function validateAnswers(answers) {
  if (!Array.isArray(answers) || answers.length > MAX_ANSWERS) {
    throw new TypeError(`answers must be an array with at most ${MAX_ANSWERS} items`);
  }
  answers.forEach((answer) => validateText(answer, 'answer'));
}

export function normalizeAnswer(value) {
  validateText(value, 'answer');
  return value.toLowerCase().replace(SQUAD_PUNCTUATION, '')
    .replace(ARTICLES, ' ').replace(/\s+/g, ' ').trim();
}

export function exactMatch(prediction, reference) {
  validateText(prediction, 'prediction');
  validateText(reference, 'reference');
  return Number(normalizeAnswer(prediction) === normalizeAnswer(reference));
}

export function tokenF1(prediction, reference) {
  validateText(prediction, 'prediction');
  validateText(reference, 'reference');
  const predictedTokens = normalizeAnswer(prediction).split(' ').filter(Boolean);
  const referenceTokens = normalizeAnswer(reference).split(' ').filter(Boolean);
  if (predictedTokens.length === 0 || referenceTokens.length === 0) {
    return Number(predictedTokens.length === referenceTokens.length);
  }

  const referenceCounts = new Map();
  for (const token of referenceTokens) referenceCounts.set(token, (referenceCounts.get(token) || 0) + 1);
  let common = 0;
  for (const token of predictedTokens) {
    const remaining = referenceCounts.get(token) || 0;
    if (remaining > 0) {
      common += 1;
      referenceCounts.set(token, remaining - 1);
    }
  }
  if (common === 0) return 0;
  const precision = common / predictedTokens.length;
  const recall = common / referenceTokens.length;
  return (2 * precision * recall) / (precision + recall);
}

export function scoreAnswer(prediction, answers) {
  validateText(prediction, 'prediction');
  validateAnswers(answers);
  const nonemptyReferences = answers.filter(reference => normalizeAnswer(reference));
  const references = nonemptyReferences.length > 0 ? nonemptyReferences : [''];
  return {
    exactMatch: Math.max(...references.map((reference) => exactMatch(prediction, reference))),
    f1: Math.max(...references.map((reference) => tokenF1(prediction, reference))),
  };
}

function validateCase(item, index) {
  if (!item || typeof item !== 'object' || Array.isArray(item)
    || !['id', 'prediction', 'answers'].every((key) => Object.hasOwn(item, key))) {
    throw new TypeError(`case ${index} must provide id, prediction, and answers as own properties`);
  }
  validateText(item.id, `case ${index} id`, 200);
  if (item.id.length === 0) throw new TypeError(`case ${index} id must not be empty`);
  validateText(item.prediction, `case ${index} prediction`);
  validateAnswers(item.answers);
}

export function evaluateBatch(cases) {
  if (!Array.isArray(cases) || cases.length < 1 || cases.length > MAX_CASES) {
    throw new TypeError(`cases must contain between 1 and ${MAX_CASES} items`);
  }
  const perCase = cases.map((item, index) => {
    validateCase(item, index);
    return { id: item.id, ...scoreAnswer(item.prediction, item.answers) };
  });
  const totals = perCase.reduce((sum, item) => ({
    exactMatch: sum.exactMatch + item.exactMatch,
    f1: sum.f1 + item.f1,
  }), { exactMatch: 0, f1: 0 });
  return {
    count: perCase.length,
    exactMatch: totals.exactMatch / perCase.length,
    f1: totals.f1 / perCase.length,
    cases: perCase,
  };
}

export function firstSentenceOfContext(context) {
  validateText(context, 'context', MAX_CONTEXT_LENGTH);
  const trimmed = context.trim();
  if (!trimmed) return '';
  return trimmed.match(/^.*?[.!?](?=\s|$)/s)?.[0].trim() || trimmed;
}
