import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

import { renderTemplate } from '../../utils/template.js'
import { getScaffoldCapVersion } from './capacitor-installation.js'

const templatePath = join(
  import.meta.dirname,
  '../../../templates/capacitor/common/package.json'
)

describe('[capacitor-installation.js]', () => {
  test('scaffolds Capacitor v9 only when Node can run it', () => {
    expect(getScaffoldCapVersion('22.22.0')).toBe(8)
    expect(getScaffoldCapVersion('24.0.0')).toBe(9)
    expect(getScaffoldCapVersion('26.1.0')).toBe(9)
    expect([8, 9]).toContain(getScaffoldCapVersion())
  })

  test('the package.json template renders the same major everywhere', () => {
    const capVersion = getScaffoldCapVersion()
    const pkg = JSON.parse(
      renderTemplate(readFileSync(templatePath, 'utf8'), { capVersion })
    )

    const ranges = Object.values({
      ...pkg.dependencies,
      ...pkg.devDependencies
    })

    expect(ranges.length).toBeGreaterThan(0)
    for (const range of ranges) {
      expect(range).toBe(`^${capVersion}.0.0`)
    }
  })
})
