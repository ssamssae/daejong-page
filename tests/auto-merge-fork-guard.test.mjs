import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workflowPath = path.join(repoRoot, '.github/workflows/auto-merge.yml');
const FORK_GUARD = 'github.event.pull_request.head.repo.full_name == github.repository';
const GUARDED_JOBS = ['verify-shared-sources', 'auto-merge'];

function stripComments(text) {
  return text.split('\n').map((line) => {
    if (/^\s*#/.test(line)) return '';
    const inline = line.match(/^(.*?)(\s+#.*)$/);
    return inline ? inline[1] : line;
  }).join('\n');
}

function topLevelOnEvents(stripped) {
  const lines = stripped.split('\n');
  const onIndex = lines.findIndex((line) => line === 'on:' || line.startsWith('on:'));
  if (onIndex < 0) throw new Error('top-level on: is missing');

  const header = lines[onIndex];
  if (header !== 'on:') {
    const inline = header.slice(3).trim();
    return inline ? [inline.replace(/:$/, '')] : [];
  }

  const events = [];
  for (let i = onIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') continue;
    if (!/^\s/.test(line)) break;
    const event = line.match(/^  ([A-Za-z0-9_]+):/);
    if (event) events.push(event[1]);
  }
  return events;
}

function extractJobs(stripped) {
  const lines = stripped.split('\n');
  const jobsIndex = lines.findIndex((line) => line === 'jobs:');
  if (jobsIndex < 0) throw new Error('jobs: is missing');

  const jobs = {};
  let current = null;
  let body = [];

  const flush = () => {
    if (current) jobs[current] = body.join('\n');
  };

  for (let i = jobsIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() !== '' && !/^\s/.test(line)) break;
    const header = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
    if (header) {
      flush();
      current = header[1];
      body = [line];
      continue;
    }
    if (current) body.push(line);
  }
  flush();
  return jobs;
}

function extractJobIf(jobText) {
  const lines = jobText.split('\n');
  for (let i = 1; i < lines.length; i++) {
    const match = lines[i].match(/^    if:\s*(.*)$/);
    if (!match) continue;
    const rest = match[1].trim();
    if (rest === '' || /^[>|][+-]?$/.test(rest)) {
      const collected = [];
      for (let j = i + 1; j < lines.length; j++) {
        const next = lines[j];
        if (next.trim() === '') continue;
        const indent = next.search(/\S/);
        if (indent <= 4) break;
        collected.push(next.trim());
      }
      return collected.join(' ');
    }
    return rest;
  }
  return '';
}

function checkAutoMerge(text) {
  const stripped = stripComments(text);
  const events = topLevelOnEvents(stripped);
  if (!events.includes('pull_request_target')) {
    throw new Error('top-level on: event must be pull_request_target');
  }
  if (events.includes('pull_request')) {
    throw new Error('top-level on: must not use pull_request');
  }

  const jobs = extractJobs(stripped);
  for (const name of GUARDED_JOBS) {
    if (!jobs[name]) throw new Error(`missing job ${name}`);
    const expression = extractJobIf(jobs[name]);
    if (!expression.includes(FORK_GUARD)) {
      throw new Error(`${name} if: is missing fork guard`);
    }
  }
}

function readWorkflow() {
  return fs.readFileSync(workflowPath, 'utf8');
}

function dropGuardInJob(text, jobName) {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line === `  ${jobName}:`);
  if (start < 0) throw new Error(`job ${jobName} not found`);

  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^  [A-Za-z0-9_-]+:\s*$/.test(lines[i])) {
      end = i;
      break;
    }
  }

  for (let i = start; i < end; i++) {
    if (lines[i].includes(FORK_GUARD) && !/^\s*#/.test(lines[i])) {
      lines.splice(i, 1);
      return lines.join('\n');
    }
  }
  throw new Error(`fork guard not found in ${jobName}`);
}

test('real auto-merge.yml keeps pull_request_target and both fork guards', () => {
  checkAutoMerge(readWorkflow());
});

test('fails when verify-shared-sources fork guard line is removed', () => {
  const original = readWorkflow();
  const mutated = dropGuardInJob(original, 'verify-shared-sources');
  assert.notEqual(mutated, original);
  assert.throws(() => checkAutoMerge(mutated), /verify-shared-sources if: is missing fork guard/);
});

test('fails when auto-merge fork guard line is removed', () => {
  const original = readWorkflow();
  const mutated = dropGuardInJob(original, 'auto-merge');
  assert.notEqual(mutated, original);
  assert.throws(() => checkAutoMerge(mutated), /auto-merge if: is missing fork guard/);
});

test('fails when pull_request_target is changed to pull_request', () => {
  const original = readWorkflow();
  const mutated = original.replace('  pull_request_target:', '  pull_request:');
  assert.notEqual(mutated, original);
  assert.throws(() => checkAutoMerge(mutated), /pull_request_target/);
});

test('fails when fork guard text remains only in comments', () => {
  const original = readWorkflow();
  let mutated = dropGuardInJob(original, 'verify-shared-sources');
  mutated = dropGuardInJob(mutated, 'auto-merge');
  mutated = mutated.replace(
    '  verify-shared-sources:\n',
    `  verify-shared-sources:\n    # ${FORK_GUARD}\n`,
  );
  mutated = mutated.replace(
    '  auto-merge:\n',
    `  auto-merge:\n    # ${FORK_GUARD}\n`,
  );
  mutated = mutated.replaceAll(
    '    if: >-\n      github.event.pull_request.draft == false &&',
    `    if: >-\n      # ${FORK_GUARD}\n      github.event.pull_request.draft == false &&`,
  );
  assert.notEqual(mutated, original);
  const ifComment = `      # ${FORK_GUARD}`;
  assert.equal(mutated.split(ifComment).length - 1, 2);
  assert.match(mutated, new RegExp(`# ${FORK_GUARD.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
  assert.throws(() => checkAutoMerge(mutated), /missing fork guard/);
});

test('fails when fork guard remains only as a trailing comment on both jobs', () => {
  const original = readWorkflow();
  const liveGuard = `      ${FORK_GUARD} &&`;
  const commented = `      true && # ${FORK_GUARD}`;
  const mutated = original.replaceAll(liveGuard, commented);
  assert.notEqual(mutated, original);
  assert.equal(original.split(liveGuard).length - 1, 2);
  assert.equal(mutated.split(liveGuard).length - 1, 0);
  assert.equal(mutated.split(commented).length - 1, 2);
  assert.throws(() => checkAutoMerge(mutated), /missing fork guard/);
});
