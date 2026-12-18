import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  analyzeCommits,
  generateNotes,
  normalizeCommitMessage,
} from './semantic-release-plugin.mjs';

const pluginConfig = { preset: 'conventionalcommits' };

function createContext(messages) {
  return {
    cwd: process.cwd(),
    commits: messages.map((message, index) => ({
      hash: `hash${index}`,
      message,
    })),
    logger: {
      log() {},
      error() {},
      success() {},
      warn() {},
    },
  };
}

describe('normalizeCommitMessage', () => {
  it('keeps conventional commits that already use parentheses', () => {
    expect(normalizeCommitMessage('feat: add json converter')).toBe(
      'feat: add json converter',
    );
    expect(normalizeCommitMessage('fix(parser): reject blank email')).toBe(
      'fix(parser): reject blank email',
    );
    expect(normalizeCommitMessage('feat(api)!: drop legacy response')).toBe(
      'feat(api)!: drop legacy response',
    );
  });

  it('maps a ticket id to the conventional scope', () => {
    expect(
      normalizeCommitMessage('feat[BELT-01]: show unix timestamp date'),
    ).toBe('feat(BELT-01): show unix timestamp date');
    expect(normalizeCommitMessage('fix[users]: reject blank email')).toBe(
      'fix(users): reject blank email',
    );
  });

  it('maps a ticket and a scope together', () => {
    expect(
      normalizeCommitMessage('feat[BELT-01][users]: add registration endpoint'),
    ).toBe('feat(BELT-01/users): add registration endpoint');
  });

  it('keeps a breaking marker and the commit body', () => {
    const message = [
      'feat[BELT-09]!: drop legacy api',
      '',
      'BREAKING CHANGE: clients must send the new payload',
      '',
    ].join('\n');

    expect(normalizeCommitMessage(message)).toBe(
      [
        'feat(BELT-09)!: drop legacy api',
        '',
        'BREAKING CHANGE: clients must send the new payload',
        '',
      ].join('\n'),
    );
  });

  it('leaves merge commits and free-form subjects unchanged', () => {
    const merge =
      'Merge pull request #21 from GuiSelair/feature/BELT-02-url-query-builder';

    expect(normalizeCommitMessage(merge)).toBe(merge);
    expect(
      normalizeCommitMessage('Delete authorship section from SKILL.md'),
    ).toBe('Delete authorship section from SKILL.md');
  });
});

describe('analyzeCommits', () => {
  it('releases a minor for feat commits that carry a ticket id', async () => {
    const releaseType = await analyzeCommits(
      pluginConfig,
      createContext([
        'feat[BELT-01]: show unix timestamp date',
        'fix[BELT-02]: refine url screen layout',
        'docs[BELT-01]: list unix timestamp tool',
        'test[BELT-03]: cover all useful links',
        'chore[BELT-02]: merge main and keep both tools',
      ]),
    );

    expect(releaseType).toBe('minor');
  });

  it('releases a patch when the only relevant commit is a fix', async () => {
    const releaseType = await analyzeCommits(
      pluginConfig,
      createContext(['fix[BELT-02]: refine url screen layout']),
    );

    expect(releaseType).toBe('patch');
  });

  it('does not release hidden commit types', async () => {
    const releaseType = await analyzeCommits(
      pluginConfig,
      createContext([
        'docs[BELT-01]: list unix timestamp tool',
        'test[BELT-03]: cover all useful links',
        'chore[BELT-02]: merge main and keep both tools',
        'ci: publish a release for each feat or fix on main',
        'style: add spacing around the canvas tools panel',
        'refactor[BELT-04]: extract parser',
        'build[BELT-04]: bump toolchain',
      ]),
    );

    expect(releaseType).toBeNull();
  });

  it('releases a major for a breaking ticket commit', async () => {
    const releaseType = await analyzeCommits(
      pluginConfig,
      createContext([
        'feat[BELT-09]!: drop legacy api\n\nBREAKING CHANGE: clients must send the new payload',
      ]),
    );

    expect(releaseType).toBe('major');
  });

  it('still releases classic conventional commits', async () => {
    const releaseType = await analyzeCommits(
      pluginConfig,
      createContext(['feat: add json converter']),
    );

    expect(releaseType).toBe('minor');
  });
});

describe('generateNotes', () => {
  it('writes the automatic notes for ticket commits', async () => {
    const notes = await generateNotes(pluginConfig, {
      ...createContext([
        'feat[BELT-01]: show unix timestamp date',
        'feat[BELT-03]: add regex101 useful link',
        'fix[BELT-02]: refine url screen layout',
        'docs[BELT-01]: list unix timestamp tool',
      ]),
      lastRelease: { gitTag: '1.3.1', version: '1.3.1' },
      nextRelease: { gitTag: '1.4.0', version: '1.4.0' },
      options: {
        repositoryUrl: 'https://github.com/GuiSelair/belt',
      },
    });

    expect(notes).toContain('### Features');
    expect(notes).toContain('**BELT-01:** show unix timestamp date');
    expect(notes).toContain('**BELT-03:** add regex101 useful link');
    expect(notes).toContain('### Bug Fixes');
    expect(notes).toContain('**BELT-02:** refine url screen layout');
    expect(notes).not.toContain('list unix timestamp tool');
  });
});

describe('release config', () => {
  it('runs the ticket parser before publishing the GitHub release', () => {
    const config = JSON.parse(readFileSync('.releaserc.json', 'utf8'));

    expect(config.branches).toEqual(['main']);
    expect(config.tagFormat).toBe('${version}');
    expect(config.plugins[0][0]).toBe('./release/semantic-release-plugin.mjs');
    expect(config.plugins[0][1]).toEqual({ preset: 'conventionalcommits' });
    expect(config.plugins[1][0]).toBe('@semantic-release/github');
  });
});
