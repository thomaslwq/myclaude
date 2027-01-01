/**
 * TDD regression test for GitHub issue #1191.
 *
 * The issue reported that @anthropic-ai/sandbox-runtime was pinned at 0.0.44,
 * an outdated release that may carry unpatched security vulnerabilities.
 *
 * The dependency has since been bumped to 0.0.84 (the latest published
 * version). This test guards against a silent regression back to an
 * outdated release.
 */
import { describe, test, expect } from 'bun:test'
import { readFileSync } from 'fs'
import { join } from 'path'

const ROOT = join(import.meta.dir, '..', '..')
const PKG = '@anthropic-ai/sandbox-runtime'

/** Parse a semver string into [major, minor, patch]. */
function parseVersion(v: string): [number, number, number] {
  const m = v.trim().replace(/^[^0-9]*/, '').match(/^(\d+)\.(\d+)\.(\d+)/u)
  if (!m) throw new Error(`unparseable version: ${v}`)
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

/** Compare two semver triples: returns <0, 0, >0. */
function compareVersions(a: string, b: string): number {
  const [a1, a2, a3] = parseVersion(a)
  const [b1, b2, b3] = parseVersion(b)
  return a1 - b1 || a2 - b2 || a3 - b3
}

describe('issue #1191: @anthropic-ai/sandbox-runtime must not be outdated', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  const declared: string | undefined = pkg.dependencies?.[PKG]

  test('package.json declares the dependency', () => {
    expect(declared).toBeDefined()
    expect(typeof declared).toBe('string')
  })

  test('declared version is at least 0.0.84 (not the outdated 0.0.44)', () => {
    expect(declared).toBeDefined()
    // Strip any range prefix (^, ~, >=) before comparing.
    const bare = declared!.replace(/^[\^~>=]+/u, '')
    expect(compareVersions(bare, '0.0.84')).toBeGreaterThanOrEqual(0)
    expect(bare).not.toBe('0.0.44')
  })

  test('bun.lock resolves the same version as package.json', () => {
    const lock = readFileSync(join(ROOT, 'bun.lock'), 'utf8')
    const bare = declared!.replace(/^[\^~>=]+/u, '')
    // The lockfile records the resolved version as "<pkg>@<version>".
    expect(lock).toContain(`${PKG}@${bare}`)
  })

  test('no stale 0.0.44 reference remains in package.json or bun.lock', () => {
    const pkgText = readFileSync(join(ROOT, 'package.json'), 'utf8')
    const lockText = readFileSync(join(ROOT, 'bun.lock'), 'utf8')
    expect(pkgText).not.toContain('0.0.44')
    expect(lockText).not.toContain('0.0.44')
  })
})
