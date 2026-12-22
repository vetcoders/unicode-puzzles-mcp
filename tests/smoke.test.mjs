import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { StegoPuzzleManager } from '../src/steganography/manager.js';
import { TemplateEngine } from '../src/templates/engine.js';

const EXPECTED_TEMPLATES = ['quantum', 'orbital', 'glitch', 'void'];
const EXPECTED_DIFFICULTIES = ['easy', 'medium', 'hard'];

test('TemplateEngine exposes all expected templates and difficulties', () => {
  const templates = new TemplateEngine();
  const listed = templates.listTemplates();

  assert.deepEqual(
    listed.map(entry => entry.name),
    EXPECTED_TEMPLATES
  );

  for (const entry of listed) {
    assert.deepEqual(entry.difficulties, EXPECTED_DIFFICULTIES);
  }
});

test('createPuzzle and decodePuzzle round-trip across all templates and difficulties', async () => {
  const manager = new StegoPuzzleManager();
  const templates = new TemplateEngine();
  const visibleMessage = 'HELLO WORLD EXAMPLE';
  const hiddenSecret = 'Round-trip payload 42';

  for (const templateName of EXPECTED_TEMPLATES) {
    for (const difficulty of EXPECTED_DIFFICULTIES) {
      const template = templates.getTemplate(templateName, difficulty);
      const puzzle = await manager.createPuzzle({
        template,
        message: visibleMessage,
        secret: hiddenSecret,
        difficulty
      });

      assert.ok(
        puzzle.startsWith(template.prefix),
        `${templateName}/${difficulty} should start with template prefix`
      );

      const decoded = await manager.decodePuzzle(puzzle);
      assert.equal(
        decoded.visibleText,
        visibleMessage,
        `${templateName}/${difficulty} visibleText mismatch`
      );
      assert.equal(
        decoded.hiddenMessage,
        hiddenSecret,
        `${templateName}/${difficulty} hiddenMessage mismatch`
      );
    }
  }
});

test('createPuzzle and decodePuzzle reject invalid inputs', async () => {
  const manager = new StegoPuzzleManager();
  const templates = new TemplateEngine();

  assert.throws(() => templates.getTemplate('unknown', 'medium'), /not found/);
  assert.throws(() => templates.getTemplate('quantum', 'extreme'), /not found/);
  await assert.rejects(
    () => manager.createPuzzle({ template: { name: 'unknown' }, message: 'A', secret: 'B' }),
    /Unknown puzzle template/
  );
  await assert.rejects(
    () => manager.decodePuzzle('plain text without puzzle wrapper'),
    /Unknown puzzle template/
  );
});

test('DEMO-STEGANOGRAPHY.md encodedMessage snippet decodes to documented payload', async () => {
  const manager = new StegoPuzzleManager();
  const demoUrl = new URL('../DEMO-STEGANOGRAPHY.md', import.meta.url);
  const markdown = await fs.readFile(demoUrl, 'utf8');

  const match = markdown.match(/const encodedMessage = ("(?:[^"\\]|\\.)*");/);
  assert.ok(match, 'Expected encodedMessage snippet in DEMO-STEGANOGRAPHY.md');

  const encodedMessage = JSON.parse(match[1]);
  const decoded = await manager.decodePuzzle(encodedMessage);

  assert.equal(decoded.visibleText, 'HELLO WORLD EXAMPLE');
  assert.equal(decoded.hiddenMessage, 'Mascot approves this message!');
});
