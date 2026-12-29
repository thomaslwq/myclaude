import { describe, expect, it, beforeEach, afterEach } from 'bun:test'

// We need to dynamically import the module after setting env vars
// because the constants are evaluated at module load time.
// We use a cache-busting query string to force re-evaluation.

const ENV_VARS = [
  'API_IMAGE_MAX_BASE64_SIZE',
  'IMAGE_MAX_WIDTH',
  'IMAGE_MAX_HEIGHT',
  'PDF_TARGET_RAW_SIZE',
  'API_PDF_MAX_PAGES',
  'PDF_EXTRACT_SIZE_THRESHOLD',
  'PDF_MAX_EXTRACT_SIZE',
  'PDF_MAX_PAGES_PER_READ',
  'PDF_AT_MENTION_INLINE_THRESHOLD',
  'API_MAX_MEDIA_PER_REQUEST',
]

function clearEnv() {
  for (const key of ENV_VARS) {
    delete process.env[key]
  }
}

let importCounter = 0

async function importApiLimits() {
  importCounter++
  return await import(`../constants/apiLimits.js?cacheBust=${importCounter}`)
}

describe('apiLimits', () => {
  beforeEach(() => {
    clearEnv()
  })

  afterEach(() => {
    clearEnv()
  })

  it('should use default values when no env vars are set', async () => {
    const mod = await importApiLimits()
    expect(mod.API_IMAGE_MAX_BASE64_SIZE).toBe(5 * 1024 * 1024)
    expect(mod.IMAGE_MAX_WIDTH).toBe(2000)
    expect(mod.IMAGE_MAX_HEIGHT).toBe(2000)
    expect(mod.PDF_TARGET_RAW_SIZE).toBe(20 * 1024 * 1024)
    expect(mod.API_PDF_MAX_PAGES).toBe(100)
    expect(mod.PDF_EXTRACT_SIZE_THRESHOLD).toBe(3 * 1024 * 1024)
    expect(mod.PDF_MAX_EXTRACT_SIZE).toBe(100 * 1024 * 1024)
    expect(mod.PDF_MAX_PAGES_PER_READ).toBe(20)
    expect(mod.PDF_AT_MENTION_INLINE_THRESHOLD).toBe(10)
    expect(mod.API_MAX_MEDIA_PER_REQUEST).toBe(100)
  })

  it('should allow overriding API_IMAGE_MAX_BASE64_SIZE via env var', async () => {
    process.env.API_IMAGE_MAX_BASE64_SIZE = '10485760' // 10 MB
    const mod = await importApiLimits()
    expect(mod.API_IMAGE_MAX_BASE64_SIZE).toBe(10 * 1024 * 1024)
  })

  it('should allow overriding IMAGE_MAX_WIDTH via env var', async () => {
    process.env.IMAGE_MAX_WIDTH = '4096'
    const mod = await importApiLimits()
    expect(mod.IMAGE_MAX_WIDTH).toBe(4096)
  })

  it('should allow overriding PDF_TARGET_RAW_SIZE via env var', async () => {
    process.env.PDF_TARGET_RAW_SIZE = '31457280' // 30 MB
    const mod = await importApiLimits()
    expect(mod.PDF_TARGET_RAW_SIZE).toBe(30 * 1024 * 1024)
  })

  it('should allow overriding API_MAX_MEDIA_PER_REQUEST via env var', async () => {
    process.env.API_MAX_MEDIA_PER_REQUEST = '200'
    const mod = await importApiLimits()
    expect(mod.API_MAX_MEDIA_PER_REQUEST).toBe(200)
  })

  it('should fall back to defaults when env var is invalid', async () => {
    process.env.API_IMAGE_MAX_BASE64_SIZE = 'not-a-number'
    const mod = await importApiLimits()
    expect(mod.API_IMAGE_MAX_BASE64_SIZE).toBe(5 * 1024 * 1024)
  })

  it('should fall back to defaults when env var is empty', async () => {
    process.env.PDF_TARGET_RAW_SIZE = ''
    const mod = await importApiLimits()
    expect(mod.PDF_TARGET_RAW_SIZE).toBe(20 * 1024 * 1024)
  })

  it('should fall back to defaults when env var is zero or negative', async () => {
    process.env.API_MAX_MEDIA_PER_REQUEST = '0'
    const mod = await importApiLimits()
    expect(mod.API_MAX_MEDIA_PER_REQUEST).toBe(100)
  })
})
