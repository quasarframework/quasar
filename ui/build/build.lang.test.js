import { describe, expect, test } from 'vitest'

import languages from '../lang/index.json'
import enUS from '../lang/en-US.js'
import {
  flatten,
  validateLanguageShape,
  validateStringValues
} from './build.lang.js'

describe('language-pack string validation', () => {
  test('calls date.headerTitle with its documented arguments', () => {
    let receivedDate
    let receivedModel

    validateStringValues('test.js', {
      date: {
        headerTitle(date, model) {
          receivedDate = date
          receivedModel = model
          return `${model.year}-${model.month}-${model.day}`
        }
      }
    })

    expect(receivedDate).toBeInstanceOf(Date)
    expect(receivedModel).toEqual({ year: 2000, month: 1, day: 1 })
  })

  test('rejects a formatter that throws', () => {
    expect(() =>
      validateStringValues('test.js', {
        label: {
          expand(label) {
            throw new Error(label ? 'unexpected probe' : 'broken formatter')
          }
        }
      })
    ).toThrow('test.js: label.expand(0) threw: broken formatter')
  })

  test('rejects a formatter that returns a non-string', () => {
    expect(() =>
      validateStringValues('test.js', {
        table: {
          selectedRecords: rows => rows
        }
      })
    ).toThrow('test.js: table.selectedRecords(0) must return a string')
  })
})

describe('language-pack date.persian block', () => {
  const expectedPaths = flatten(enUS)
  const validate = persian =>
    validateLanguageShape(
      'en-US.js',
      { ...enUS, date: { ...enUS.date, persian } },
      expectedPaths
    )

  test('accepts the strings that differ on the Persian calendar', () => {
    expect(() =>
      validate({
        months: enUS.date.months,
        monthsShort: enUS.date.monthsShort,
        headerTitle: (_, model) => `${model.day}`
      })
    ).not.toThrow()
  })

  test('holds its month lists to the twelve names of the pack ones', () => {
    expect(() => validate({ months: enUS.date.months.slice(1) })).toThrow(
      'en-US.js: date.persian.months is array:11; expected array:12'
    )
    expect(() =>
      validate({ monthsShort: enUS.date.months.with(0, '') })
    ).toThrow(
      'en-US.js: date.persian.monthsShort[0] must be a non-empty string'
    )
  })

  test('probes its headerTitle like the pack one', () => {
    expect(() => validate({ headerTitle: () => 5 })).toThrow(
      'must return a string'
    )
  })

  test('rejects any other key', () => {
    expect(() => validate({ days: enUS.date.days })).toThrow(
      'en-US.js: unknown date.persian.days'
    )
  })
})

describe('built-in language packs', () => {
  test.each([
    'bg',
    'bs-BA',
    'cs',
    'hr',
    'pl',
    'ru',
    'sk',
    'sl',
    'sr',
    'sr-Cyrl',
    'uk'
  ])('%s inflects table.selectedRecords by plural category', async isoName => {
    const { default: lang } = await import(`../lang/${isoName}.js`)
    const rules = new Intl.PluralRules(isoName)
    const wordings = new Map()

    for (let rows = 1; rows <= 125; rows++) {
      const category = rules.select(rows)
      const wording = lang.table
        .selectedRecords(rows)
        .replace(String(rows), '#')

      if (!wordings.has(category)) wordings.set(category, wording)
      expect(wording, `${rows} rows`).toBe(wordings.get(category))
    }

    // each category has a form of its own
    expect(new Set(wordings.values()).size).toBe(wordings.size)
  })

  test('advertises valid BCP 47 language tags', () => {
    for (const { isoName } of languages) {
      expect(() => new Intl.Locale(isoName), isoName).not.toThrow()
    }
  })

  test.each([
    ['kur-CKB', 'ckb'],
    ['mm', 'my'],
    ['sr-CYR', 'sr-Cyrl']
  ])(
    'keeps the deprecated %s import as an alias for %s',
    async (legacy, canonical) => {
      const legacyPack = await import(`../lang/${legacy}.js`).then(
        module => module.default
      )
      const canonicalPack = await import(`../lang/${canonical}.js`).then(
        module => module.default
      )

      expect(legacyPack).toBe(canonicalPack)
      expect(legacyPack.isoName).toBe(canonical)
    }
  )

  test.each([
    ['gn', 'pagination.prev', 'pagination.next'],
    ['ug', 'label.expand', 'label.collapse']
  ])(
    '%s gives opposite actions distinct labels',
    async (isoName, firstPath, secondPath) => {
      const pack = await import(`../lang/${isoName}.js`).then(
        module => module.default
      )
      const read = path =>
        path.split('.').reduce((value, key) => value[key], pack)
      const resolve = value => (typeof value === 'function' ? value() : value)

      expect(resolve(read(firstPath))).not.toBe(resolve(read(secondPath)))
    }
  )
})
