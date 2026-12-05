import { describe, expect, test } from 'vitest'

import { hydrate, resolveFixturesPath } from './hydrate.js'

import { mismatch } from './harness.fixtures.js'

const fixturesPath = import.meta.url

describe('hydration harness self-test', () => {
  test.each([
    [
      'file:///tmp/my%20checkout/%E6%B5%8B%E8%AF%95/QInput.hydration.test.js',
      '/tmp/my checkout/测试/QInput.hydration.fixtures.js'
    ],
    [
      'http://localhost:5173/@fs/C:/my%20checkout/QInput.hydration.test.js',
      'C:/my checkout/QInput.hydration.fixtures.js'
    ],
    [
      'http://localhost:5173/@fs/tmp/percent%2520/QInput.hydration.test.js',
      '/tmp/percent%20/QInput.hydration.fixtures.js'
    ],
    ['src/percent%20/fixture.js', 'src/percent%20/fixture.js']
  ])('resolves fixture module %s to its filesystem path', (url, expected) => {
    expect(resolveFixturesPath(url)).toBe(expected)
  })

  test('surfaces Vue hydration mismatch warnings', async () => {
    const { consoleOutput, host } = await hydrate(
      fixturesPath,
      'mismatch',
      mismatch
    )

    expect(consoleOutput.some(msg => /hydration|mismatch/i.test(msg))).toBe(
      true
    )

    // Vue recovers from the mismatch by patching in the client render
    expect(host.textContent).toBe('client text')
  })

  // must stay the LAST test in this file: it performs the takeover
  test('rejects hydrating after the client takeover', async () => {
    const result = await hydrate(fixturesPath, 'mismatch', mismatch)
    await result.takeover()

    await expect(hydrate(fixturesPath, 'mismatch', mismatch)).rejects.toThrow(
      'after the client takeover'
    )
  })
})
