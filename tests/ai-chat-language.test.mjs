import test from 'node:test';
import assert from 'node:assert/strict';
import { replyMatchesLanguage } from '../src/lib/ai-chat-language.ts';

test('suggestions only match their saved language, including Hindi and Hinglish', () => {
  const languages = ['en', 'hi', 'hi-Latn', 'pa', 'gu', 'ar'];
  for (const selected of languages) {
    for (const saved of languages) {
      assert.equal(replyMatchesLanguage({ language: saved }, selected), selected === saved);
    }
  }
});

test('legacy suggestions cannot leak into any selected language', () => {
  for (const language of ['en', 'hi', 'hi-Latn', 'pa', 'gu', 'ar']) {
    assert.equal(replyMatchesLanguage({}, language), false);
    assert.equal(replyMatchesLanguage(undefined, language), false);
  }
});
