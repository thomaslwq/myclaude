/**
 * Tests for the repomap extractor (issue #1195).
 *
 * walkDir must not depend on Bun-specific APIs so it works on Node.js
 * (package.json targets engines.node >=18.17.0).
 */
import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { walkDir } from '../extractor.js'

describe('walkDir (issue #1195)', () => {
  let tmp: string

  beforeAll(() => {
    tmp = mkdtempSync(join(tmpdir(), 'myclaude-repomap-walk-'))
    writeFileSync(join(tmp, 'a.ts'), 'export const a = 1\n')
    writeFileSync(join(tmp, 'b.js'), 'export const b = 2\n')
    writeFileSync(join(tmp, 'ignore.txt'), 'nope\n')
    mkdirSync(join(tmp, 'sub'))
    writeFileSync(join(tmp, 'sub', 'c.ts'), 'export const c = 3\n')
    mkdirSync(join(tmp, 'node_modules'))
    writeFileSync(join(tmp, 'node_modules', 'd.ts'), 'export const d = 4\n')
  })

  afterAll(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  test('walks a directory and returns matching files', () => {
    const files = walkDir(tmp)
    const names = files.map((f) => f.split(/[\\/]/).pop()).sort()
    expect(names).toContain('a.ts')
    expect(names).toContain('b.js')
    expect(names).toContain('c.ts')
    expect(names).not.toContain('ignore.txt')
  })

  test('excludes node_modules by default', () => {
    const files = walkDir(tmp)
    expect(files.some((f) => f.includes('node_modules'))).toBe(false)
  })

  test('does not reference the Bun global', () => {
    // Regression guard: walkDir must use Node's fs.readdirSync, not Bun.readdirSync.
    const src = require('fs').readFileSync(
      join(__dirname, '..', 'extractor.ts'),
      'utf-8',
    )
    expect(src).not.toContain('Bun.readdirSync')
  })
})
