import { routeTask } from './routing.mjs';

function tour() {
  const base = {
    taskKind: 'summarize', risk: 'low', dataSensitivity: 'public',
    externalAction: false, contextTokens: 2_000, retryCount: 0,
  };
  const scenarios = [
    ['Summarize a public return policy', {}],
    ['Compare two policies', { taskKind: 'reason' }],
    ['Summarize a 32,001-token policy', { contextTokens: 32_001 }],
    ['Revisit a summary after two retries', { retryCount: 2 }],
    ['Issue a refund on a private order', {
      taskKind: 'reason', dataSensitivity: 'private', risk: 'high', externalAction: true,
    }],
  ];
  console.log('Local routing simulation. No model calls or external actions.');
  console.log('Review always stops automation. Sensitive work also needs approval.');
  for (const [label, overrides] of scenarios) {
    const { route, reasons, maxRetries, requiresApproval } = routeTask({ ...base, ...overrides });
    console.log(`\n${label} → ${route}`);
    console.log(`  Retry ceiling ${maxRetries} · Additional approval ${requiresApproval ? 'required' : 'not required'}`);
    for (const reason of reasons) console.log(`  - ${reason}`);
  }
}

const args = process.argv.slice(2);
if (args.length === 0) {
  tour();
} else {
  try {
    if (args.length !== 1) throw new TypeError();
    const input = JSON.parse(args[0]);
    const decision = routeTask(input);
    // JSON.parse keeps the last duplicate. Count names in this flat schema
    // so conflicting labels cannot silently replace each other.
    const names = args[0].match(/"(?:[^"\\]|\\.)*"\s*:/g);
    if (names.length !== Object.keys(input).length) throw new TypeError();
    console.log(JSON.stringify(decision, null, 2));
  } catch {
    console.error('Expected one JSON object with taskKind, risk, dataSensitivity, externalAction, contextTokens and retryCount.');
    process.exitCode = 1;
  }
}
