import { routeTask } from './routing.mjs';
import { evaluateSample, scoreAnswer } from './evaluation.mjs';

const get = id => document.getElementById(id);
const percent = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 2 });
const form = get('request');

function showRoute() {
  const fields = form.elements;
  const decision = fields.contextTokens.validity.valid ? routeTask({
    taskKind: fields.taskKind.value,
    risk: fields.risk.value,
    dataSensitivity: fields.dataSensitivity.value,
    contextTokens: fields.contextTokens.valueAsNumber,
    retryCount: Number(fields.retryCount.value),
    externalAction: fields.externalAction.checked,
  }) : null;
  const route = decision?.route;
  get('decision').dataset.route = route ?? '';
  get('route-name').textContent = route ? route[0].toUpperCase() + route.slice(1) : 'Pending';
  get('reasons').replaceChildren(...(decision?.reasons ?? ['Enter a whole number from 1 to 128,000.']).map(reason => {
    const item = document.createElement('li');
    item.textContent = reason;
    return item;
  }));
  get('ceiling').textContent = decision?.maxRetries ?? '—';
  get('approval').textContent = decision ? (decision.requiresApproval ? 'Required' : 'None') : '—';
  get('instruction').textContent = route === 'review'
    ? 'Stop automation and hand off to a reviewer, even when no additional approval is needed.'
    : 'The retry ceiling covers all retries on this route, including prior attempts.';
}

form.addEventListener('input', showRoute);
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('reset', () => requestAnimationFrame(showRoute));
showRoute();

function renderSummary(report) {
  for (const [key, label] of [['all', 'All'], ['answerable', 'Answerable'], ['unanswerable', 'Unanswerable']]) {
    const row = get('groups').insertRow();
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = label;
    row.append(heading);
    for (const aggregate of [report.aggregate, report.control.aggregate]) {
      const group = key === 'all' ? aggregate : aggregate[key];
      row.insertCell().textContent = percent.format(group.exactMatch);
      row.insertCell().textContent = percent.format(group.f1);
    }
  }
}

function inspect(sample, cases) {
  const choice = get('case');
  const prediction = get('prediction');
  const edits = new Map();
  sample.items.forEach((item, index) => {
    const label = (index + 1) + ' / ' + cases.length + ' · ' + item.title.replaceAll('_', ' ');
    choice.add(new Option(label, index));
  });

  function score() {
    const item = cases[choice.selectedIndex];
    const result = scoreAnswer(prediction.value, item.acceptedAnswers);
    edits.set(item.id, prediction.value);
    get('exact').textContent = percent.format(result.exactMatch);
    get('f1').textContent = percent.format(result.f1);
  }

  function select(index) {
    choice.selectedIndex = index;
    get('previous').disabled = index === 0;
    get('next').disabled = index === cases.length - 1;
    const item = cases[index];
    get('question').textContent = item.question;
    get('passage').textContent = sample.items[index].context;
    get('references').textContent = item.isImpossible
      ? 'No answer in the passage. Leave the prediction blank to abstain.'
      : [...new Set(item.acceptedAnswers)].join(' · ');
    prediction.value = edits.get(item.id) ?? item.prediction;
    score();
  }

  choice.addEventListener('change', () => select(choice.selectedIndex));
  get('previous').addEventListener('click', () => select(choice.selectedIndex - 1));
  get('next').addEventListener('click', () => select(choice.selectedIndex + 1));
  prediction.addEventListener('input', score);
  get('restore').addEventListener('click', () => {
    prediction.value = cases[choice.selectedIndex].prediction;
    score();
  });
  get('abstain').addEventListener('click', () => {
    prediction.value = '';
    score();
  });
  select(0);
}

async function loadEvaluation() {
  try {
    const response = await fetch('./data/squad-sample.json');
    if (!response.ok) throw new Error('Sample unavailable');
    const sample = await response.json();
    const report = evaluateSample(sample);
    renderSummary(report);
    inspect(sample, report.cases);
    get('loading').hidden = true;
    get('report').hidden = false;
  } catch {
    get('loading').textContent = 'Could not score the sample. Check the local dataset and server, then reload in a current browser.';
  }
}

let loading;
function navigate() {
  const active = location.hash === '#evaluation' ? 'evaluation' : 'routing';
  for (const link of document.querySelectorAll('nav a')) {
    const panel = get(link.hash.slice(1));
    panel.hidden = panel.id !== active;
    if (panel.hidden) link.removeAttribute('aria-current');
    else link.setAttribute('aria-current', 'page');
  }
  if (active === 'evaluation') loading ??= loadEvaluation();
}

window.addEventListener('hashchange', navigate);
navigate();
