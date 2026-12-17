const MAX_TEXT_LENGTH = 10_000;
const MAX_CONTEXT_LENGTH = 100_000;
const MAX_ANSWERS = 100;
const MAX_CASES = 1_000;
const GROUP_SIZE = 16;
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });
const SQUAD_PUNCTUATION = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/g;
const ARTICLES = /(?<![\p{L}\p{N}_])(a|an|the)(?![\p{L}\p{N}_])/gu;

function validateText(value, label, maxLength = MAX_TEXT_LENGTH) {
  if (typeof value !== 'string' || value.length > maxLength) {
    throw new TypeError(`${label} must be a string no longer than ${maxLength} characters`);
  }
}

function requireText(value, label, limit) {
  validateText(value, label, limit);
  if (!value.trim()) throw new TypeError(`${label} must not be empty`);
}

function validateList(items, label, min, max) {
  if (!Array.isArray(items) || items.length < min || items.length > max) {
    throw new TypeError(`${label} must contain between ${min} and ${max} items`);
  }
  // map, filter and reduce skip holes. Counting them would silently lower mean scores.
  for (let i = 0; i < items.length; i++) {
    if (!Object.hasOwn(items, i)) throw new TypeError(`${label}[${i}] is missing`);
  }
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
  validateList(answers, 'answers', 0, MAX_ANSWERS);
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
  requireText(item.id, `case ${index} id`, 200);
}

function summarize(scores) {
  return {
    count: scores.length,
    exactMatch: scores.reduce((sum, score) => sum + score.exactMatch, 0) / scores.length,
    f1: scores.reduce((sum, score) => sum + score.f1, 0) / scores.length,
  };
}

export function evaluateBatch(cases) {
  validateList(cases, 'cases', 1, MAX_CASES);
  const ids = new Set();
  const perCase = cases.map((item, index) => {
    validateCase(item, index);
    if (ids.has(item.id)) throw new TypeError(`case ${index} has a duplicate id`);
    ids.add(item.id);
    return { id: item.id, ...scoreAnswer(item.prediction, item.answers) };
  });
  return { ...summarize(perCase), cases: perCase };
}

export function firstSentenceOfContext(context) {
  validateText(context, 'context', MAX_CONTEXT_LENGTH);
  return sentences.segment(context.trim()).containing(0)?.segment.trim() ?? '';
}

function validateMetadata(sample) {
  if (sample?.schemaVersion !== 1) throw new TypeError('Expected sample schemaVersion 1');
  requireText(sample.name, 'name');
  const { attribution, selection } = sample;
  requireText(attribution?.license, 'attribution.license');
  for (const field of ['upstreamUrl', 'licenseUrl']) {
    requireText(attribution[field], `attribution.${field}`);
    const url = URL.parse(attribution[field]);
    if (url?.protocol !== 'https:' || url.username || url.password) {
      throw new TypeError(`attribution.${field} must be an HTTPS URL without credentials`);
    }
  }
  if (typeof attribution.upstreamSha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(attribution.upstreamSha256)) {
    throw new TypeError('attribution.upstreamSha256 must be a SHA-256 hex digest');
  }
  requireText(selection?.description, 'selection.description');
  if (selection.answerable !== GROUP_SIZE || selection.unanswerable !== GROUP_SIZE) {
    throw new TypeError('selection must specify 16 answerable and 16 unanswerable items');
  }
}

function prepareItem(item, index) {
  const label = `items[${index}]`;
  requireText(item?.id, `${label}.id`, 200);
  requireText(item.title, `${label}.title`);
  requireText(item.question, `${label}.question`);
  requireText(item.context, `${label}.context`, MAX_CONTEXT_LENGTH);
  validateList(item.answers, `${label}.answers`, 0, MAX_ANSWERS);
  if (item.isImpossible !== (item.answers.length === 0)) {
    throw new TypeError(`${label}.isImpossible must be a boolean consistent with the answers`);
  }

  // SQuAD offsets count Unicode code points, while String.slice uses UTF-16 units.
  const context = Array.from(item.context);
  const answers = item.answers.map((answer, i) => {
    const path = `${label}.answers[${i}]`;
    requireText(answer?.text, `${path}.text`);
    const start = answer.answer_start;
    if (!Number.isSafeInteger(start) || start < 0 ||
        context.slice(start, start + Array.from(answer.text).length).join('') !== answer.text) {
      throw new TypeError(`${path}.answer_start must locate the exact answer in its context`);
    }
    return answer.text;
  });
  if (!item.isImpossible && !answers.some(normalizeAnswer)) {
    throw new TypeError(`${label} has no nonempty normalized reference`);
  }
  return { id: item.id, prediction: firstSentenceOfContext(item.context), answers };
}

// This report has the specific 16 + 16 sampling contract. Use evaluateBatch for arbitrary sets.
export function evaluateSample(sample) {
  validateMetadata(sample);
  validateList(sample.items, 'items', 2 * GROUP_SIZE, 2 * GROUP_SIZE);
  const { items, attribution, selection } = sample;
  const inputs = items.map(prepareItem);
  if (items.filter((item) => item.isImpossible).length !== GROUP_SIZE) {
    throw new TypeError('Expected 16 answerable and 16 unanswerable items');
  }
  if (new Set(items.map((item) => item.title)).size !== items.length) {
    throw new TypeError('Each sample item must have a distinct article title');
  }
  function withGroups({ cases, ...overall }) {
    return {
      ...overall,
      answerable: summarize(cases.filter((_, i) => !items[i].isImpossible)),
      unanswerable: summarize(cases.filter((_, i) => items[i].isImpossible)),
    };
  }

  const baseline = evaluateBatch(inputs);
  const abstention = evaluateBatch(inputs.map((item) => ({ ...item, prediction: '' })));
  return {
    schemaVersion: 1,
    baseline: {
      name: 'First-sentence extraction baseline',
      description: 'Returns the first trimmed sentence identified by the English Intl.Segmenter. No language model is called or measured.',
    },
    dataset: {
      name: sample.name,
      upstreamUrl: attribution.upstreamUrl,
      upstreamSha256: attribution.upstreamSha256,
      license: attribution.license,
      licenseUrl: attribution.licenseUrl,
      selection: selection.description,
    },
    aggregate: withGroups(baseline),
    control: {
      name: 'Always abstain',
      description: 'Returns an empty answer for every question to expose the effect of the unanswerable share.',
      aggregate: withGroups(abstention),
    },
    cases: baseline.cases.map((score, index) => ({
      id: score.id,
      question: items[index].question,
      isImpossible: items[index].isImpossible,
      prediction: inputs[index].prediction,
      acceptedAnswers: inputs[index].answers,
      exactMatch: score.exactMatch,
      f1: score.f1,
    })),
  };
}
