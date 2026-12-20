import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeRoutePath,
  isKnownAppRoute,
  shouldUseHashRouting,
  resolveAppRoute,
} from './router.ts';

test('normalizeRoutePath cleans trailing slashes, hashes, and query strings', () => {
  assert.equal(normalizeRoutePath(''), '/');
  assert.equal(normalizeRoutePath('/'), '/');
  assert.equal(normalizeRoutePath('/features/'), '/features');
  assert.equal(normalizeRoutePath('#/auth/login'), '/auth/login');
  assert.equal(normalizeRoutePath('/models?tier=pro#top'), '/models');
  assert.equal(normalizeRoutePath('pricing'), '/pricing');
});

test('isKnownAppRoute identifies valid application routes', () => {
  assert.equal(isKnownAppRoute('/'), true);
  assert.equal(isKnownAppRoute('/app/chat'), true);
  assert.equal(isKnownAppRoute('/auth/login'), true);
  assert.equal(isKnownAppRoute('/klyro-repo'), false);
});

test('shouldUseHashRouting enables hash mode on github.io and subpath deployments', () => {
  assert.equal(
    shouldUseHashRouting({ hostname: 'alice.github.io', pathname: '/klyro-ai/', protocol: 'https:' }),
    true
  );
  assert.equal(
    shouldUseHashRouting({ hostname: 'example.com', pathname: '/my-repo/', protocol: 'https:' }),
    true
  );
  assert.equal(
    shouldUseHashRouting({ hostname: 'localhost', pathname: '/', protocol: 'http:' }),
    false
  );
  assert.equal(
    shouldUseHashRouting({ hostname: 'localhost', pathname: '/features', protocol: 'http:' }),
    false
  );
});

test('resolveAppRoute handles GitHub Pages root, subpath, and hash routes', () => {
  // Initial load on https://alice.github.io/klyro-ai/
  assert.equal(
    resolveAppRoute({ hostname: 'alice.github.io', pathname: '/klyro-ai/', hash: '' }),
    '/'
  );
  // Hash route on GitHub Pages
  assert.equal(
    resolveAppRoute({
      hostname: 'alice.github.io',
      pathname: '/klyro-ai/',
      hash: '#/app/models',
    }),
    '/app/models'
  );
  // Deep link via subpath before redirect
  assert.equal(
    resolveAppRoute({
      hostname: 'alice.github.io',
      pathname: '/klyro-ai/pricing',
      hash: '',
    }),
    '/pricing'
  );
  // Standard root hosting
  assert.equal(
    resolveAppRoute({ hostname: 'localhost', pathname: '/auth/login', hash: '' }),
    '/auth/login'
  );
});
