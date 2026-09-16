import { routeTask } from '../labs/routing.mjs';

const PARAMETER_NAMES = Object.freeze([
  'taskKind', 'risk', 'dataSensitivity', 'externalAction', 'contextTokens', 'retryCount',
]);
const MAX_QUERY_LENGTH = 512;
const RESPONSE_HEADERS = Object.freeze({
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
});

function jsonResponse(body, status, method, extraHeaders = {}) {
  const serialized = JSON.stringify(body);
  return new Response(method === 'HEAD' ? null : serialized, {
    status,
    headers: { ...RESPONSE_HEADERS, ...extraHeaders },
  });
}

function parseQuery(url) {
  if (url.search.length > MAX_QUERY_LENGTH) throw new TypeError('Query is too large');
  const receivedKeys = [...url.searchParams.keys()];
  if (receivedKeys.length !== PARAMETER_NAMES.length
    || !PARAMETER_NAMES.every((key) => url.searchParams.has(key))
    || new Set(receivedKeys).size !== receivedKeys.length) {
    throw new TypeError('Query must include each supported parameter exactly once');
  }
  const contextTokens = url.searchParams.get('contextTokens');
  const retryCount = url.searchParams.get('retryCount');
  if (!/^[1-9]\d{0,5}$/.test(contextTokens) || !/^[0-3]$/.test(retryCount)) {
    throw new TypeError('Numeric parameters must be canonical integers');
  }
  return {
    taskKind: url.searchParams.get('taskKind'),
    risk: url.searchParams.get('risk'),
    dataSensitivity: url.searchParams.get('dataSensitivity'),
    externalAction: url.searchParams.get('externalAction') === 'true'
      ? true : (url.searchParams.get('externalAction') === 'false' ? false : url.searchParams.get('externalAction')),
    contextTokens: Number(contextTokens),
    retryCount: Number(retryCount),
  };
}

export async function handleModelRouterRequest(request) {
  if (!(request instanceof Request)) throw new TypeError('request must be a Request');
  if (!['GET', 'HEAD'].includes(request.method)) {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405, request.method, { Allow: 'GET, HEAD' });
  }
  try {
    const decision = routeTask(parseQuery(new URL(request.url)));
    return jsonResponse({ success: true, data: decision }, 200, request.method);
  } catch {
    return jsonResponse({ success: false, error: 'Invalid query parameters' }, 400, request.method);
  }
}
