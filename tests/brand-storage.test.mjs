import test from 'node:test';
import assert from 'node:assert/strict';
import {readBrandStorage, clearBrandStorage} from '../src/lib/brand-storage.ts';

const store = entries => {
  const values = new Map(Object.entries(entries));
  return {values, getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key)};
};

test('existing sessions migrate without changing their contents', () => {
  const storage = store({'umanager.auth': '{"accessToken":"synthetic"}'});
  assert.equal(readBrandStorage(storage, 'voicemunshi.auth'), '{"accessToken":"synthetic"}');
  assert.equal(storage.getItem('voicemunshi.auth'), '{"accessToken":"synthetic"}');
  assert.equal(storage.getItem('umanager.auth'), null);
});
test('current language wins over an older value', () => {
  const storage = store({'voicemunshi.language': 'hi', 'umanager.language': 'en'});
  assert.equal(readBrandStorage(storage, 'voicemunshi.language'), 'hi');
  assert.equal(storage.getItem('umanager.language'), null);
});
test('full storage preserves the old session for a later migration', () => {
  const storage = store({'umanager.auth': 'saved-session'});
  storage.setItem = () => {throw new Error('Quota exceeded');};
  assert.equal(readBrandStorage(storage, 'voicemunshi.auth'), 'saved-session');
  assert.equal(storage.getItem('umanager.auth'), 'saved-session');
});
test('logout removes both keys so an old session cannot reappear', () => {
  const storage = store({'voicemunshi.auth': 'current', 'umanager.auth': 'previous'});
  clearBrandStorage(storage, 'voicemunshi.auth');
  assert.equal(readBrandStorage(storage, 'voicemunshi.auth'), null);
});
test('an onboarding dismissal migrates in session storage', () => {
  const storage = store({'umanager.onboarding-skipped': 'synthetic-business'});
  assert.equal(readBrandStorage(storage, 'voicemunshi.onboarding-skipped'), 'synthetic-business');
  assert.equal(storage.getItem('umanager.onboarding-skipped'), null);
});
