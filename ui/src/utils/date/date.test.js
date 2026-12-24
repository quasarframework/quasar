// oxlint-disable import/no-named-as-default-member

import { afterEach, describe, expect, test, vi } from 'vitest'

import date, { __splitDate, getISOWeekYear, getWeekOfYear } from './date.js'

// The browser's timezone cannot be changed at runtime (there is no
// process.env.TZ equivalent), so mock the global Date class with one
// that interprets local date components in the target IANA timezone
function mockDateInTimezone(timeZone) {
  const RealDate = Date

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })

  // same sign convention as Date#getTimezoneOffset()
  function getTimezoneOffset(timestamp) {
    const parts = {}
    for (const { type, value } of formatter.formatToParts(timestamp)) {
      parts[type] = value
    }

    const asUTC = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second)
    )

    return (timestamp - (timestamp % 1000) - asUTC) / 60_000
  }

  function toTimestamp(year, month, day, hour, minute, second, ms) {
    const utcGuess = Date.UTC(year, month, day, hour, minute, second, ms)
    // the second pass corrects the guess around a DST switch
    const guess = utcGuess + getTimezoneOffset(utcGuess) * 60_000
    return utcGuess + getTimezoneOffset(guess) * 60_000
  }

  class MockDate extends RealDate {
    constructor(...args) {
      if (args.length > 1) {
        const [year, month, day = 1, hour = 0, minute = 0, second = 0, ms = 0] =
          args
        super(toTimestamp(year, month, day, hour, minute, second, ms))
      } else {
        super(...args)
      }
    }

    #local() {
      return new RealDate(
        this.getTime() - getTimezoneOffset(this.getTime()) * 60_000
      )
    }

    #setLocal({ year, month, day, hour, minute, second }) {
      const local = this.#local()
      return this.setTime(
        toTimestamp(
          year ?? local.getUTCFullYear(),
          month ?? local.getUTCMonth(),
          day ?? local.getUTCDate(),
          hour ?? local.getUTCHours(),
          minute ?? local.getUTCMinutes(),
          second ?? local.getUTCSeconds(),
          local.getUTCMilliseconds()
        )
      )
    }

    // engines report whole minutes, even for a sub-minute UTC offset
    getTimezoneOffset() {
      return Math.trunc(getTimezoneOffset(this.getTime()))
    }

    getFullYear() {
      return this.#local().getUTCFullYear()
    }

    getMonth() {
      return this.#local().getUTCMonth()
    }

    getDate() {
      return this.#local().getUTCDate()
    }

    getDay() {
      return this.#local().getUTCDay()
    }

    getHours() {
      return this.#local().getUTCHours()
    }

    getMinutes() {
      return this.#local().getUTCMinutes()
    }

    getSeconds() {
      return this.#local().getUTCSeconds()
    }

    getMilliseconds() {
      return this.getUTCMilliseconds()
    }

    setFullYear(year) {
      return this.#setLocal({ year })
    }

    setMonth(month) {
      return this.#setLocal({ month })
    }

    setDate(day) {
      return this.#setLocal({ day })
    }

    setHours(hour) {
      return this.#setLocal({ hour })
    }

    setMinutes(minute) {
      return this.#setLocal({ minute })
    }

    setSeconds(second) {
      return this.#setLocal({ second })
    }
  }

  vi.stubGlobal('Date', MockDate)
}

describe('[date API]', () => {
  describe('[Functions]', () => {
    describe('[(function)getWeekOfYear]', () => {
      afterEach(() => {
        vi.unstubAllGlobals()
      })

      // Mon 8 Apr 2024 is ISO week 15 (Jan 1 2024 is a Monday).
      test('is correct across a DST switch (southern hemisphere)', () => {
        mockDateInTimezone('Australia/Sydney') // January in DST, April not
        expect(getWeekOfYear(new Date(2024, 3, 8, 12, 0, 0))).toBe(15)
      })

      test('is correct in a northern-hemisphere zone', () => {
        mockDateInTimezone('America/New_York')
        expect(getWeekOfYear(new Date(2024, 3, 8, 12, 0, 0))).toBe(15)
      })

      test.each([
        [new Date(2020, 11, 31, 12), 53],
        [new Date(2021, 0, 1, 12), 53],
        [new Date(2021, 0, 4, 12), 1],
        [new Date(2022, 0, 2, 12), 52]
      ])('handles ISO week-year boundaries', (value, expected) => {
        expect(getWeekOfYear(value)).toBe(expected)
      })
    })

    describe('[(function)getISOWeekYear]', () => {
      test.each([
        [new Date(2020, 11, 31, 12), 2020], // week 53 of 2020
        [new Date(2021, 0, 1, 12), 2020], // week 53 of 2020
        [new Date(2021, 0, 4, 12), 2021], // week 1 of 2021
        [new Date(2022, 0, 2, 12), 2021], // week 52 of 2021
        [new Date(2024, 11, 30, 12), 2025], // week 1 of 2025
        [new Date(2024, 3, 8, 12), 2024] // mid-year matches calendar year
      ])('has correct return value', (value, expected) => {
        expect(getISOWeekYear(value)).toBe(expected)
      })
    })

    describe('[(function)isValid]', () => {
      test.each([
        [0, true],
        [Date.UTC(2024, 1, 29), true],
        ['2024-02-29T12:00:00.000Z', true],
        ['not a date', false],
        ['', false],
        [Number.POSITIVE_INFINITY, false],
        [Number.NaN, false],
        [void 0, false]
      ])('validates %o', (value, expected) => {
        expect(date.isValid(value)).toBe(expected)
      })
    })

    describe('[(function)extractDate]', () => {
      afterEach(() => {
        vi.unstubAllGlobals()
      })

      test('extracts all local date and time components', () => {
        const result = date.extractDate(
          '2024-02-29 13:05:06.789',
          'YYYY-MM-DD HH:mm:ss.SSS'
        )

        expect([
          result.getFullYear(),
          result.getMonth(),
          result.getDate(),
          result.getHours(),
          result.getMinutes(),
          result.getSeconds(),
          result.getMilliseconds()
        ]).toStrictEqual([2024, 1, 29, 13, 5, 6, 789])
      })

      test('honors an explicit timezone offset', () => {
        const value = '2024-02-29T13:05:06.789+02:30'

        expect(
          date.extractDate(value, 'YYYY-MM-DDTHH:mm:ss.SSSZ').getTime()
        ).toBe(Date.parse(value))
      })

      test('accepts a valid prefix when the input continues beyond the mask', () => {
        expect(
          date.extractDate('2024-02-29T13:05:06Z', 'YYYY-MM-DD')
        ).toStrictEqual(new Date(2024, 1, 29))
      })

      test('parses an escaped closing bracket inside a bracketed literal', () => {
        const mask = String.raw`[Q\]] YYYY-MM-DD`

        expect(date.formatDate(new Date(2024, 1, 29), mask)).toBe(
          'Q] 2024-02-29'
        )
        expect(date.extractDate('Q] 2024-02-29', mask)).toStrictEqual(
          new Date(2024, 1, 29)
        )
      })

      test('reads a bracket without a closing pair as plain text', () => {
        const d = new Date(2024, 1, 29)

        for (const mask of [
          'YYYY-MM-DD [',
          '[ YYYY-MM-DD',
          '[YYYY-MM-DD',
          'YYYY [x] [ MM-DD',
          'YYYY-MM-DD [[]'
        ]) {
          expect(
            date.extractDate(date.formatDate(d, mask), mask)
          ).toStrictEqual(d)
        }
      })

      test('keeps reading a bracketed literal that follows punctuation', () => {
        expect(
          date.extractDate('2024 at 02, on [29]', 'YYYY [at] MM, [on] [[]DD]')
        ).toStrictEqual(new Date(2024, 1, 29))
      })

      test('parses a literal Z timezone as UTC', () => {
        expect(
          date.extractDate('2024-02-29 13:05 Z', 'YYYY-MM-DD HH:mm Z').getTime()
        ).toBe(Date.UTC(2024, 1, 29, 13, 5))
      })

      test.each([
        ['Europe/Podgorica', '2026-10-25T00:30:00.000Z'],
        ['Europe/Podgorica', '2026-10-25T01:30:00.000Z'],
        ['America/New_York', '2026-11-01T05:30:00.000Z'],
        ['America/New_York', '2026-11-01T06:30:00.000Z'],
        // sub-minute UTC offsets
        ['Africa/Monrovia', '1971-06-01T00:00:00.000Z'],
        ['Europe/Paris', '1900-01-01T00:00:00.000Z']
      ])(
        'keeps the exact time of a timestamp in %s (%s)',
        (timezone, value) => {
          mockDateInTimezone(timezone)
          const time = Date.parse(value)

          expect(date.extractDate(String(time / 1000), 'X').getTime()).toBe(
            time
          )
          expect(date.extractDate(String(time), 'x').getTime()).toBe(time)
        }
      )

      test.each([
        ['Europe/Podgorica', '2026-03-29T02:30:00+00:00'],
        ['Europe/Podgorica', '2026-10-25T02:30:00+01:00'],
        ['Europe/Podgorica', '2026-10-24T21:30:00-05:00'],
        ['America/New_York', '2026-03-08T02:30:00+00:00'],
        ['America/New_York', '2026-11-01T01:30:00-05:00']
      ])(
        'honors the timezone offset around a DST switch in %s (%s)',
        (timezone, value) => {
          mockDateInTimezone(timezone)

          expect(
            date.extractDate(value, 'YYYY-MM-DDTHH:mm:ssZ').getTime()
          ).toBe(Date.parse(value))
        }
      )

      test('resolves an ISO week date into a calendar date', () => {
        const value = new Date(2020, 9, 4)

        expect(
          date.extractDate(
            date.formatDate(value, 'GGGG-[W]ww-E'),
            'GGGG-[W]ww-E'
          )
        ).toStrictEqual(value)
      })

      test.each(['E', 'd', 'do', 'dd', 'ddd', 'dddd'])(
        'resolves the weekday of an ISO week date from the %s token',
        token => {
          const value = new Date(2020, 9, 4),
            mask = 'GGGG-[W]ww-' + token

          expect(
            date.extractDate(date.formatDate(value, mask), mask)
          ).toStrictEqual(value)
        }
      )

      test('resolves to Monday when the mask carries no weekday', () => {
        const value = new Date(2020, 9, 4),
          result = date.extractDate(
            date.formatDate(value, 'GGGG-[W]ww'),
            'GGGG-[W]ww'
          )

        expect([
          date.getDayOfWeek(result),
          date.getWeekOfYear(result),
          date.getISOWeekYear(result)
        ]).toStrictEqual([
          1,
          date.getWeekOfYear(value),
          date.getISOWeekYear(value)
        ])
      })

      test('accepts a calendar year in place of the ISO week year', () => {
        const value = new Date(2020, 9, 4)

        expect(
          date.extractDate(date.formatDate(value, 'YY-ww-E'), 'YY-ww-E')
        ).toStrictEqual(value)
      })

      test('round-trips every day of a year through an ISO week date', () => {
        const mask = 'GGGG-[W]ww-E',
          failed = []

        let day = new Date(2020, 0, 1)

        while (day.getFullYear() === 2020) {
          const result = date.extractDate(date.formatDate(day, mask), mask)

          if (result.getTime() !== day.getTime()) {
            failed.push(date.formatDate(day, 'YYYY-MM-DD'))
          }

          day = date.addToDate(day, { days: 1 })
        }

        expect(failed).toStrictEqual([])
      })

      test('ignores the dd token when a locale shortens every day alike', async () => {
        const { default: enUS } = await import('quasar/lang/en-US.js')
        const locale = {
          ...enUS.date,
          days: enUS.date.days.map(day => 'XX' + day)
        }

        const value = new Date(2020, 9, 4),
          mask = 'GGGG-[W]ww-dd',
          result = date.extractDate(
            date.formatDate(value, mask, locale),
            mask,
            locale
          )

        expect([
          date.getDayOfWeek(result),
          date.getWeekOfYear(result)
        ]).toStrictEqual([1, date.getWeekOfYear(value)])
      })

      test.each(['DDD', 'DDDD', 'DDDo'])(
        'resolves a day of the year from the %s token',
        token => {
          const value = new Date(2020, 9, 4),
            mask = 'YYYY ' + token

          expect(
            date.extractDate(date.formatDate(value, mask), mask)
          ).toStrictEqual(value)
        }
      )

      test('round-trips every day of a leap year through its day of the year', () => {
        const mask = 'YYYY-DDDD',
          failed = []

        let day = new Date(2020, 0, 1)

        while (day.getFullYear() === 2020) {
          const result = date.extractDate(date.formatDate(day, mask), mask)

          if (result.getTime() !== day.getTime()) {
            failed.push(date.formatDate(day, 'YYYY-MM-DD'))
          }

          day = date.addToDate(day, { days: 1 })
        }

        expect(failed).toStrictEqual([])
      })

      test('lets an explicit calendar date win over the day of the year', () => {
        expect(
          date.extractDate('2020-001 2020-03-05', 'YYYY-DDDD YYYY-MM-DD')
        ).toStrictEqual(new Date(2020, 2, 5))
      })

      test('lets an explicit calendar date win over ISO week tokens', () => {
        expect(
          date.extractDate('2021-W52 2022-01-01', 'GGGG-[W]ww YYYY-MM-DD')
        ).toStrictEqual(new Date(2022, 0, 1))
      })

      test.each([
        [void 0, 'YYYY-MM-DD'],
        [null, 'YYYY-MM-DD'],
        ['', 'YYYY-MM-DD'],
        ['not a date', 'YYYY-MM-DD'],
        ['2024-02', 'YYYY-MM-DD'],
        ['2024-02-30', 'YYYY-MM-DD'],
        ['2024-02-29 24:00', 'YYYY-MM-DD HH:mm'],
        ['2024-02-29 13:60', 'YYYY-MM-DD HH:mm'],
        ['2024-02-29 13:05:60', 'YYYY-MM-DD HH:mm:ss'],
        ['2024-02-29 00:05 PM', 'YYYY-MM-DD hh:mm A'],
        ['2024-02-29 13:05 +2460', 'YYYY-MM-DD HH:mm ZZ'],
        ['2020-W00', 'GGGG-[W]ww'],
        ['2020-W54', 'GGGG-[W]ww'],
        ['2021-W53', 'GGGG-[W]ww'],
        ['2020-W40-8', 'GGGG-[W]ww-E'],
        ['40', 'ww'],
        ['2020-000', 'YYYY-DDDD'],
        ['2021-366', 'YYYY-DDDD'],
        ['278', 'DDDD']
      ])('returns Invalid Date for %o with mask %s', (value, mask) => {
        const result = date.extractDate(value, mask)

        expect(result).toBeInstanceOf(Date)
        expect(Number.isNaN(result.getTime())).toBe(true)
      })

      test.each(['X', 'x'])(
        'round-trips a pre-1970 date through the %s mask',
        mask => {
          const value = new Date(1950, 5, 15)

          expect(
            date.extractDate(date.formatDate(value, mask), mask).getTime()
          ).toBe(value.getTime())
        }
      )

      test.each([
        ['X', 0],
        ['x', 0],
        ['x', 999],
        ['x', -1]
      ])(
        'round-trips a date next to the epoch through the %s mask (%s ms)',
        (mask, time) => {
          expect(
            date.extractDate(date.formatDate(time, mask), mask).getTime()
          ).toBe(time)
        }
      )

      test('keeps localized parsers isolated by all embedded locale names', async () => {
        const { default: enUS } = await import('quasar/lang/en-US.js')
        const cases = [
          ['MMMM D YYYY', 'months', 'Alpha 1 2024', 'Beta 1 2024'],
          ['MMM D YYYY', 'monthsShort', 'Alp 1 2024', 'Bet 1 2024'],
          ['ddd YYYY-MM-DD', 'daysShort', 'Alp 2024-01-01', 'Bet 2024-01-01'],
          ['dddd YYYY-MM-DD', 'days', 'Alpha 2024-01-01', 'Beta 2024-01-01']
        ]

        for (const [mask, localeField, firstValue, secondValue] of cases) {
          const firstNames = [...enUS.date[localeField]]
          const secondNames = [...firstNames]
          firstNames[0] = firstValue.split(' ')[0]
          secondNames[0] = secondValue.split(' ')[0]

          const firstLocale = {
            ...enUS.date,
            [localeField]: firstNames
          }
          const secondLocale = {
            ...enUS.date,
            [localeField]: secondNames
          }

          expect(date.extractDate(firstValue, mask, firstLocale)).toStrictEqual(
            new Date(2024, 0, 1)
          )
          expect(
            date.extractDate(secondValue, mask, secondLocale)
          ).toStrictEqual(new Date(2024, 0, 1))
        }
      })

      test.each([
        ['months', 'MMMM D YYYY', ' 1 2024'],
        ['monthsShort', 'MMM D YYYY', ' 1 2024'],
        ['days', 'dddd YYYY-MM-DD', ' 2024-01-01'],
        ['daysShort', 'ddd YYYY-MM-DD', ' 2024-01-01']
      ])(
        'treats regexp metacharacters in custom %s names as literals',
        async (localeField, mask, suffix) => {
          const { default: enUS } = await import('quasar/lang/en-US.js')
          const localeNames = [...enUS.date[localeField]]
          const localeName = [
            localeField,
            String.raw`.*+?^$`,
            '{}()|[name]',
            String.raw`\path`
          ].join('')
          localeNames[0] = localeName

          const locale = {
            ...enUS.date,
            [localeField]: localeNames
          }

          expect(
            date.extractDate(localeName + suffix, mask, locale)
          ).toStrictEqual(new Date(2024, 0, 1))
        }
      )

      // the parser is not anchored at the end, so these masks put the name
      // last: with a trailing literal, backtracking would hide the bug
      test.each([
        ['months', 'YYYY MMMM', '2024 AlphaBeta', new Date(2024, 1, 1)],
        ['monthsShort', 'YYYY MMM', '2024 AlphaBeta', new Date(2024, 1, 1)],
        ['days', 'GGGG-[W]ww-dddd', '2024-W01-AlphaBeta', new Date(2024, 0, 1)],
        [
          'daysShort',
          'GGGG-[W]ww-ddd',
          '2024-W01-AlphaBeta',
          new Date(2024, 0, 1)
        ]
      ])(
        'does not let a shorter custom %s name shadow the longer one it prefixes',
        async (localeField, mask, value, expected) => {
          const { default: enUS } = await import('quasar/lang/en-US.js')
          const localeNames = [...enUS.date[localeField]]
          localeNames[0] = 'Alpha'
          localeNames[1] = 'AlphaBeta'

          expect(
            date.extractDate(value, mask, {
              ...enUS.date,
              [localeField]: localeNames
            })
          ).toStrictEqual(expected)
        }
      )

      test('does not let a shorter "dd" name shadow the longer one it prefixes', async () => {
        const { default: enUS } = await import('quasar/lang/en-US.js')
        // "dd" shortens each day to two characters, so a one-character day
        // name is the only way to get a prefix pair there
        const days = [...enUS.date.days]
        days[0] = 'A'
        days[1] = 'Ab'

        expect(
          date.extractDate('2024-W01-Ab', 'GGGG-[W]ww-dd', {
            ...enUS.date,
            days
          })
        ).toStrictEqual(new Date(2024, 0, 1))
      })

      // shipped packs carrying a prefix pair, which is what makes the
      // ordering observable: vi "Tháng Mười"/"Tháng Mười Hai" and "Th1"/"Th12",
      // tr "Pazar"/"Pazartesi", az-Latn "Ç"/"Ç.E"
      test.each(['fa', 'fa-IR'])(
        'the %s pack names the Gregorian months, not the Jalali ones',
        async isoName => {
          const { default: lang } = await import(`quasar/lang/${isoName}.js`)
          const jalaliMonths = new Set(lang.date.persian.months)

          for (let month = 0; month < 12; month++) {
            const value = new Date(2026, month, 5)
            const text = date.formatDate(value, 'YYYY MMMM D', lang.date)

            expect(jalaliMonths.has(text.split(' ')[1])).toBe(false)
            expect(
              date.extractDate(text, 'YYYY MMMM D', lang.date)
            ).toStrictEqual(value)
          }
        }
      )

      test.each(['YYYY MMMM', 'YYYY MMM'])(
        'round-trips every vi month name through the %s mask',
        async mask => {
          const { default: lang } = await import('quasar/lang/vi.js')

          for (let month = 0; month < 12; month++) {
            const value = new Date(2023, month, 1)

            expect(
              date.extractDate(
                date.formatDate(value, mask, lang.date),
                mask,
                lang.date
              )
            ).toStrictEqual(value)
          }
        }
      )

      test('round-trips every tr day name through a dddd mask', async () => {
        const { default: lang } = await import('quasar/lang/tr.js')
        const mask = 'GGGG-[W]ww-dddd'

        for (let day = 2; day <= 8; day++) {
          const value = new Date(2023, 0, day)

          expect(
            date.extractDate(
              date.formatDate(value, mask, lang.date),
              mask,
              lang.date
            )
          ).toStrictEqual(value)
        }
      })

      test('round-trips every az-Latn day name through a ddd mask', async () => {
        const { default: lang } = await import('quasar/lang/az-Latn.js')
        const mask = 'GGGG-[W]ww-ddd'

        for (let day = 2; day <= 8; day++) {
          const value = new Date(2023, 0, day)

          expect(
            date.extractDate(
              date.formatDate(value, mask, lang.date),
              mask,
              lang.date
            )
          ).toStrictEqual(value)
        }
      })
    })

    describe('[(function)buildDate]', () => {
      test('builds a date from local components', () => {
        const result = date.buildDate({
          year: 2024,
          month: 2,
          date: 29,
          hours: 13,
          minutes: 5,
          seconds: 6,
          milliseconds: 789
        })

        expect([
          result.getFullYear(),
          result.getMonth(),
          result.getDate(),
          result.getHours(),
          result.getMinutes(),
          result.getSeconds(),
          result.getMilliseconds()
        ]).toStrictEqual([2024, 1, 29, 13, 5, 6, 789])
      })

      test('builds a date from UTC components', () => {
        const result = date.buildDate(
          {
            year: 2024,
            month: 2,
            date: 29,
            hours: 13,
            minutes: 5,
            seconds: 6,
            milliseconds: 789
          },
          true
        )

        expect(result.toISOString()).toBe('2024-02-29T13:05:06.789Z')
      })
    })

    describe('[(function)getDayOfWeek]', () => {
      test.each([
        [new Date(2024, 0, 1, 12), 1],
        [new Date(2024, 0, 6, 12), 6],
        [new Date(2024, 0, 7, 12), 7]
      ])('uses ISO weekday numbering', (value, expected) => {
        expect(date.getDayOfWeek(value)).toBe(expected)
      })
    })

    describe('[(function)isBetweenDates]', () => {
      const from = new Date(2024, 0, 10, 10)
      const middle = new Date(2024, 0, 11, 10)
      const to = new Date(2024, 0, 12, 10)

      test('excludes the boundaries by default', () => {
        expect(date.isBetweenDates(middle, from, to)).toBe(true)
        expect(date.isBetweenDates(from, from, to)).toBe(false)
        expect(date.isBetweenDates(to, from, to)).toBe(false)
        expect(date.isBetweenDates(new Date(2024, 0, 9, 10), from, to)).toBe(
          false
        )
        expect(date.isBetweenDates(new Date(2024, 0, 13, 10), from, to)).toBe(
          false
        )
      })

      test('supports inclusive boundaries', () => {
        expect(
          date.isBetweenDates(from, from, to, { inclusiveFrom: true })
        ).toBe(true)
        expect(date.isBetweenDates(to, from, to, { inclusiveTo: true })).toBe(
          true
        )
      })

      test('can compare calendar dates without their times', () => {
        expect(
          date.isBetweenDates(new Date(2024, 0, 10, 23), from, to, {
            inclusiveFrom: true,
            onlyDate: true
          })
        ).toBe(true)
      })
    })

    describe('[(function)addToDate]', () => {
      afterEach(() => {
        vi.unstubAllGlobals()
      })

      test('adds units, clamps the month, and preserves its inputs', () => {
        const original = new Date(2024, 0, 31, 10, 20, 30, 400)
        const mod = { months: 1, days: 1, hours: 2 }
        const result = date.addToDate(original, mod)

        expect(result).toStrictEqual(new Date(2024, 2, 1, 12, 20, 30, 400))
        expect(original).toStrictEqual(new Date(2024, 0, 31, 10, 20, 30, 400))
        expect(mod).toStrictEqual({ months: 1, days: 1, hours: 2 })
      })

      test.each([
        // first and second pass of the repeated hour
        ['2026-11-01T05:30:00.000Z', { minutes: 60 }],
        ['2026-11-01T05:30:00.000Z', { hours: 1 }],
        ['2026-11-01T06:30:00.000Z', { hours: 1, minutes: 1 }],
        ['2026-11-01T06:30:00.000Z', { minutes: 1 }],
        ['2026-11-01T06:30:00.000Z', { seconds: 10 }]
      ])(
        'adds the exact duration around a DST switch (%s + %o)',
        (value, mod) => {
          mockDateInTimezone('America/New_York')
          const { hours = 0, minutes = 0, seconds = 0 } = mod

          expect(date.addToDate(new Date(value), mod).getTime()).toBe(
            Date.parse(value) + (hours * 3600 + minutes * 60 + seconds) * 1000
          )
        }
      )

      test('keeps the time of day when adding days across a DST switch', () => {
        mockDateInTimezone('America/New_York')

        expect(
          date
            .addToDate(new Date('2026-10-31T16:00:00.000Z'), { days: 1 })
            .toISOString()
        ).toBe('2026-11-01T17:00:00.000Z')
      })
    })

    describe('[(function)subtractFromDate]', () => {
      afterEach(() => {
        vi.unstubAllGlobals()
      })

      test('subtracts units, clamps the month, and preserves its inputs', () => {
        const original = new Date(2024, 2, 31, 10, 20, 30, 400)
        const mod = { month: 1, day: 1, hour: 2 }
        const result = date.subtractFromDate(original, mod)

        expect(result).toStrictEqual(new Date(2024, 1, 28, 8, 20, 30, 400))
        expect(original).toStrictEqual(new Date(2024, 2, 31, 10, 20, 30, 400))
        expect(mod).toStrictEqual({ month: 1, day: 1, hour: 2 })
      })

      test('subtracts the exact duration around a DST switch', () => {
        mockDateInTimezone('America/New_York')

        expect(
          date
            .subtractFromDate(new Date('2026-11-01T06:30:00.000Z'), {
              minutes: 1
            })
            .toISOString()
        ).toBe('2026-11-01T06:29:00.000Z')
      })
    })

    describe('[(function)adjustDate]', () => {
      test('sets local components, clamps the day, and preserves its inputs', () => {
        const original = new Date(2024, 0, 31, 10, 20, 30, 400)
        const mod = { year: 2025, month: 2, date: 31, hours: 8 }
        const result = date.adjustDate(original, mod)

        expect(result).toStrictEqual(new Date(2025, 1, 28, 8, 20, 30, 400))
        expect(original).toStrictEqual(new Date(2024, 0, 31, 10, 20, 30, 400))
        expect(mod).toStrictEqual({
          year: 2025,
          month: 2,
          date: 31,
          hours: 8
        })
      })

      test('sets UTC components', () => {
        const result = date.adjustDate(
          new Date('2024-01-31T10:20:30.400Z'),
          { year: 2024, month: 2, date: 29, hours: 8 },
          true
        )

        expect(result.toISOString()).toBe('2024-02-29T08:20:30.400Z')
      })
    })

    describe('[(function)startOfDate]', () => {
      const original = new Date('2024-07-14T13:14:15.678Z')

      test.each([
        ['year', '2024-01-01T00:00:00.000Z'],
        ['month', '2024-07-01T00:00:00.000Z'],
        ['day', '2024-07-14T00:00:00.000Z'],
        ['hour', '2024-07-14T13:00:00.000Z'],
        ['minute', '2024-07-14T13:14:00.000Z'],
        ['second', '2024-07-14T13:14:15.000Z']
      ])('finds the start of the %s in UTC', (unit, expected) => {
        expect(date.startOfDate(original, unit, true).toISOString()).toBe(
          expected
        )
        expect(original.toISOString()).toBe('2024-07-14T13:14:15.678Z')
      })
    })

    describe('[(function)endOfDate]', () => {
      const original = new Date('2024-07-14T13:14:15.678Z')

      afterEach(() => {
        vi.unstubAllGlobals()
      })

      test.each([
        ['year', '2024-12-31T23:59:59.999Z'],
        ['month', '2024-07-31T23:59:59.999Z'],
        ['day', '2024-07-14T23:59:59.999Z'],
        ['hour', '2024-07-14T13:59:59.999Z'],
        ['minute', '2024-07-14T13:14:59.999Z'],
        ['second', '2024-07-14T13:14:15.999Z']
      ])('finds the end of the %s in UTC', (unit, expected) => {
        expect(date.endOfDate(original, unit, true).toISOString()).toBe(
          expected
        )
        expect(original.toISOString()).toBe('2024-07-14T13:14:15.678Z')
      })

      test.each([
        [
          'America/Los_Angeles',
          '2024-03-01T00:30:00.000Z',
          '2024-03-31T23:59:59.999Z'
        ],
        [
          'Pacific/Kiritimati',
          '2024-01-31T23:30:00.000Z',
          '2024-01-31T23:59:59.999Z'
        ]
      ])('uses the UTC month length in %s', (timezone, value, expected) => {
        mockDateInTimezone(timezone)

        expect(date.endOfDate(value, 'month', true).toISOString()).toBe(
          expected
        )
      })
    })

    describe('[(function)getMaxDate]', () => {
      test('returns the latest date from mixed date inputs', () => {
        expect(
          date.getMaxDate(
            '2024-01-01T00:00:00.000Z',
            Date.parse('2024-03-01T00:00:00.000Z'),
            new Date('2024-02-01T00:00:00.000Z')
          )
        ).toStrictEqual(new Date('2024-03-01T00:00:00.000Z'))
      })
    })

    describe('[(function)getMinDate]', () => {
      test('returns the earliest date from mixed date inputs', () => {
        expect(
          date.getMinDate(
            '2024-03-01T00:00:00.000Z',
            Date.parse('2024-01-01T00:00:00.000Z'),
            new Date('2024-02-01T00:00:00.000Z')
          )
        ).toStrictEqual(new Date('2024-01-01T00:00:00.000Z'))
      })
    })

    describe('[(function)getDateDiff]', () => {
      test.each([
        ['years', new Date(2024, 6, 1), new Date(2021, 11, 31), 3],
        ['months', new Date(2024, 6, 1), new Date(2023, 11, 1), 7],
        ['days', new Date(2024, 2, 11, 12), new Date(2024, 2, 9, 12), 2],
        ['hours', new Date(2024, 0, 1, 15), new Date(2024, 0, 1, 12), 3],
        [
          'minutes',
          new Date(2024, 0, 1, 12, 45),
          new Date(2024, 0, 1, 12, 15),
          30
        ],
        [
          'seconds',
          new Date(2024, 0, 1, 12, 0, 45),
          new Date(2024, 0, 1, 12, 0, 15),
          30
        ]
      ])(
        'calculates the difference in %s',
        (unit, value, subtract, expected) => {
          expect(date.getDateDiff(value, subtract, unit)).toBe(expected)
        }
      )

      test('defaults to calendar days', () => {
        expect(
          date.getDateDiff(new Date(2024, 0, 3), new Date(2024, 0, 1))
        ).toBe(2)
      })
    })

    describe('[(function)getDayOfYear]', () => {
      test.each([
        [new Date(2024, 0, 1, 12), 1],
        [new Date(2024, 1, 29, 12), 60],
        [new Date(2024, 11, 31, 12), 366],
        [new Date(2023, 11, 31, 12), 365]
      ])('returns the one-based calendar day', (value, expected) => {
        expect(date.getDayOfYear(value)).toBe(expected)
      })
    })

    describe('[(function)inferDateFormat]', () => {
      test.each([
        [new Date(), 'date'],
        [Date.now(), 'number'],
        ['2024-02-29', 'string']
      ])('infers the format of %o', (value, expected) => {
        expect(date.inferDateFormat(value)).toBe(expected)
      })
    })

    describe('[(function)getDateBetween]', () => {
      const min = new Date('2024-02-01T00:00:00.000Z')
      const max = new Date('2024-02-29T00:00:00.000Z')

      test('clamps a date to the minimum', () => {
        expect(date.getDateBetween('2024-01-01', min, max)).toStrictEqual(min)
      })

      test('clamps a date to the maximum', () => {
        expect(date.getDateBetween('2024-03-01', min, max)).toStrictEqual(max)
      })

      test('returns a copy when the date is inside the range', () => {
        const value = new Date('2024-02-15T00:00:00.000Z')
        const result = date.getDateBetween(value, min, max)

        expect(result).toStrictEqual(value)
        expect(result).not.toBe(value)
      })

      test('treats numeric 0 (epoch) as a valid min/max bound', () => {
        const epoch = 0
        const afterEpoch = new Date(1000)
        const beforeEpoch = new Date(-1000)

        expect(
          date.getDateBetween(beforeEpoch, epoch, afterEpoch)
        ).toStrictEqual(new Date(0))
        expect(
          date.getDateBetween(afterEpoch, beforeEpoch, epoch)
        ).toStrictEqual(new Date(0))
      })
    })

    describe('[(function)isSameDate]', () => {
      const value = new Date(2024, 1, 29, 13, 5, 6, 100)

      test('compares exact timestamps when no unit is supplied', () => {
        expect(date.isSameDate(value, new Date(value))).toBe(true)
        expect(
          date.isSameDate(value, new Date(2024, 1, 29, 13, 5, 6, 101))
        ).toBe(false)
      })

      test.each([
        ['second', new Date(2024, 1, 29, 13, 5, 6, 999), true],
        ['minute', new Date(2024, 1, 29, 13, 5, 59), true],
        ['hour', new Date(2024, 1, 29, 13, 59), true],
        ['day', new Date(2024, 1, 29, 23), true],
        ['month', new Date(2024, 1, 1), true],
        ['year', new Date(2024, 0, 1), true],
        ['second', new Date(2024, 1, 29, 13, 5, 7), false],
        ['day', new Date(2024, 2, 1, 13), false],
        ['year', new Date(2025, 1, 29), false]
      ])('compares through the %s', (unit, other, expected) => {
        expect(date.isSameDate(value, other, unit)).toBe(expected)
      })

      test('rejects an unknown unit', () => {
        expect(() => date.isSameDate(value, value, 'fortnight')).toThrow(
          'date isSameDate unknown unit fortnight'
        )
      })
    })

    describe('[(function)daysInMonth]', () => {
      test.each([
        [new Date(2024, 0, 1), 31],
        [new Date(2024, 1, 1), 29],
        [new Date(2023, 1, 1), 28],
        [new Date(2024, 3, 1), 30]
      ])('returns the number of days in the month', (value, expected) => {
        expect(date.daysInMonth(value)).toBe(expected)
      })
    })

    describe('[(function)formatDate]', () => {
      const dateLocale = {
        days: [
          'Sunday',
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday'
        ],
        daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        months: [
          'January',
          'February',
          'March',
          'April',
          'May',
          'June',
          'July',
          'August',
          'September',
          'October',
          'November',
          'December'
        ],
        monthsShort: [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec'
        ]
      }

      test('formats tokens, literals, locale names, and a forced offset', () => {
        const value = new Date(2024, 1, 29, 13, 5, 6, 789)

        expect(
          date.formatDate(
            value,
            'YYYY-MM-DD MMMM dddd HH:mm:ss.SSS [at] Z ZZ',
            dateLocale,
            void 0,
            90
          )
        ).toBe('2024-02-29 February Thursday 13:05:06.789 at -01:30 -0130')
      })

      test('formats timestamps and a forced year', () => {
        const value = new Date(2024, 1, 29, 13, 5, 6, 789)

        expect(date.formatDate(value, 'YYYY YY X x', dateLocale, 42)).toBe(
          `42 42 ${Math.floor(value.getTime() / 1000)} ${value.getTime()}`
        )
      })

      test.each([
        [new Date(2022, 0, 1), '2021-W52', '21'], // calendar year differs
        [new Date(2024, 11, 30), '2025-W01', '25'], // next ISO year
        [new Date(2024, 3, 8), '2024-W15', '24'] // mid-year
      ])('formats the ISO week year of %o', (value, expected, expectedGG) => {
        expect(date.formatDate(value, 'GGGG-[W]ww')).toBe(expected)
        expect(date.formatDate(value, 'GG')).toBe(expectedGG)
      })

      test.each([
        [new Date(2024, 0, 1), '1st'],
        [new Date(2024, 0, 11), '11th'],
        [new Date(2024, 0, 21), '21st'],
        [new Date(2024, 3, 10), '101st'],
        [new Date(2024, 3, 20), '111th'],
        [new Date(2024, 3, 21), '112th'],
        [new Date(2024, 3, 22), '113th'],
        [new Date(2024, 6, 29), '211th'],
        [new Date(2024, 10, 6), '311th'],
        [new Date(2024, 11, 31), '366th']
      ])('formats the DDDo ordinal of %o', (value, expected) => {
        expect(date.formatDate(value, 'DDDo')).toBe(expected)
      })

      test('applies a forced year to the ISO week year tokens', () => {
        const value = new Date(2022, 0, 1)

        expect(date.formatDate(value, 'GGGG GG', dateLocale, 42)).toBe('42 42')
      })

      test.each([
        void 0,
        null,
        '',
        'not a date',
        Number.POSITIVE_INFINITY,
        new Date('bad')
      ])('returns undefined for %o', value => {
        expect(date.formatDate(value)).toBeUndefined()
      })
    })

    describe('[(function)clone]', () => {
      test('clones Date instances', () => {
        const value = new Date('2024-02-29T13:05:06.789Z')
        const result = date.clone(value)

        expect(result).toStrictEqual(value)
        expect(result).not.toBe(value)
      })

      test.each([0, 1_709_211_906_789, '2024-02-29'])(
        'returns non-Date values unchanged',
        value => {
          expect(date.clone(value)).toBe(value)
        }
      )
    })

    describe('[(function)__splitDate]', () => {
      test('splits date, time, and timezone components', () => {
        expect(
          __splitDate(
            '2024-02-29 13:05:06.789 +0230',
            'YYYY-MM-DD HH:mm:ss.SSS ZZ'
          )
        ).toStrictEqual({
          year: 2024,
          month: 2,
          day: 29,
          hour: 13,
          minute: 5,
          second: 6,
          millisecond: 789,
          timezoneOffset: -150,
          dateHash: '2024/02/29',
          timeHash: '13:05:06+0230'
        })
      })

      test('fills omitted components from the default model', () => {
        expect(
          __splitDate('05:30 PM', 'hh:mm A', void 0, void 0, {
            year: 2024,
            month: 7,
            day: 1,
            second: 0,
            millisecond: 0
          })
        ).toStrictEqual({
          year: 2024,
          month: 7,
          day: 1,
          hour: 17,
          minute: 30,
          second: 0,
          millisecond: 0,
          timezoneOffset: null,
          dateHash: '2024/07/01',
          timeHash: '17:30:00'
        })
      })

      test('rejects an impossible calendar date', () => {
        const result = __splitDate('2023-02-29', 'YYYY-MM-DD')

        expect(result.dateHash).toBeNull()
        expect(result.timeHash).toBeNull()
      })

      test.each([
        ['24:00', 'HH:mm', 'hour'],
        ['13:00 PM', 'hh:mm A', 'hour'],
        ['23:60', 'HH:mm', 'minute'],
        ['23:59:60', 'HH:mm:ss', 'second'],
        ['23:59 +2460', 'HH:mm ZZ', 'timezoneOffset']
      ])('rejects out-of-range time components in %s', (value, mask, field) => {
        const result = __splitDate(value, mask)

        expect(result.dateHash).toBeNull()
        expect(result.timeHash).toBeNull()
        expect(result[field]).toBeNull()
      })

      test.each([
        ['1792891800', 'X'],
        ['1792891800000', 'x']
      ])('reads no timezone offset from a %s timestamp', (value, mask) => {
        const result = __splitDate(value, mask)

        expect(result.dateHash).not.toBeNull()
        expect(result.timezoneOffset).toBeNull()
      })

      test.each(['Z', 'ZZ'])(
        'parses a literal Z timezone as UTC with the %s mask',
        token => {
          expect(
            __splitDate('2024-02-29 13:05 Z', `YYYY-MM-DD HH:mm ${token}`)
              .timezoneOffset
          ).toBe(0)
        }
      )
    })
  })
})
