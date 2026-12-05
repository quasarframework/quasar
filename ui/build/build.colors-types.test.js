import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import ts from 'typescript'

test('blend returns the type corresponding to the foreground color', () => {
  const directory = mkdtempSync(join(tmpdir(), 'quasar-colors-types-'))
  const filename = join(directory, 'blend.ts')
  const declaration = fileURLToPath(
    new URL('../types/utils/colors.js', import.meta.url)
  )

  try {
    writeFileSync(
      filename,
      `
      import { colors, type colorsRgba } from ${JSON.stringify(declaration)}
      const objectResult: colorsRgba = colors.blend({ r: 255, g: 0, b: 0 }, '#ffffff')
      const stringResult: string = colors.blend('#ff0000', { r: 255, g: 255, b: 255 })
      const foreground: string | colorsRgba = Math.random() > 0.5 ? '#ff0000' : { r: 255, g: 0, b: 0 }
      const unionResult: string | colorsRgba = colors.blend(foreground, '#ffffff')
      void [objectResult, stringResult, unionResult]
    `
    )
    const program = ts.createProgram([filename], {
      noEmit: true,
      strict: true,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.Preserve,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      types: []
    })
    const diagnostics = ts
      .getPreEmitDiagnostics(program)
      .map(diagnostic =>
        ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
      )

    expect(diagnostics).toEqual([])
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}, 30_000)
