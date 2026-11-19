import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportContactFailure } from './report-failure';

type Call = { url: string; init: RequestInit };

const recorder = () => {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(null, { status: 204 });
  }) as typeof fetch;
  return { calls, fetchImpl };
};

test('reportContactFailure envoie la cause à Sonde, sans rien du visiteur', async () => {
  const { calls, fetchImpl } = recorder();
  await reportContactFailure('HTTP 500', { url: 'https://sonde.test/errors/tok', fetchImpl });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://sonde.test/errors/tok');
  assert.equal(calls[0].init.method, 'POST');
  assert.deepEqual(JSON.parse(String(calls[0].init.body)), {
    level: 'error',
    message: 'Formulaire de contact : envoi refusé (HTTP 500)',
    url: '/#contact',
  });
});

test('reportContactFailure ne fait rien quand aucune adresse Sonde n’est configurée', async () => {
  const { calls, fetchImpl } = recorder();
  await reportContactFailure('HTTP 500', { url: '', fetchImpl });
  assert.equal(calls.length, 0);
});

test('reportContactFailure n’échoue jamais, même si Sonde ne répond pas', async () => {
  const fetchImpl = (async () => {
    throw new Error('network');
  }) as typeof fetch;
  await assert.doesNotReject(
    reportContactFailure('réseau', { url: 'https://sonde.test/errors/tok', fetchImpl }),
  );
});
