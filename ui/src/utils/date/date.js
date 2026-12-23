import { isDate } from '../is/is.js'
import { capitalize, pad } from '../format/format.js'
import { jalaaliMonthLength } from './private.persian.js'
import Lang, { defaultLang } from '../../plugins/lang/Lang.js'

const MILLISECONDS_IN_DAY = 86_400_000,
  MILLISECONDS_IN_HOUR = 3_600_000,
  MILLISECONDS_IN_MINUTE = 60_000,
  defaultMask = 'YYYY-MM-DDTHH:mm:ss.SSSZ',
  token =
    /\[((?:[^\]\\]|\\]|\\)*)\]|do|d{1,4}|Mo|M{1,4}|m{1,2}|wo|w{1,2}|Qo|Do|DDDo|D{1,4}|YY(?:YY)?|GG(?:GG)?|H{1,2}|h{1,2}|s{1,2}|S{1,3}|Z{1,2}|a{1,2}|[AQExX]/g,
  reverseToken =
    /(\[(?:[^\]\\]|\\]|\\)*\])|do|d{1,4}|Mo|M{1,4}|m{1,2}|wo|w{1,2}|Qo|Do|DDDo|D{1,4}|YY(?:YY)?|GG(?:GG)?|H{1,2}|h{1,2}|s{1,2}|S{1,3}|Z{1,2}|a{1,2}|[AQExX]|([.*+:?^,\s${}()|\\]+|\[)/g,
  escapeRegexRE = /[.*+?^${}()|[\]\\]/g,
  regexStore = new Map(),
  localeStore = new WeakMap(),
  escapeSortFn = (a, b) => b.length - a.length

function escapeRegex(str) {
  return str.replaceAll(escapeRegexRE, String.raw`\$&`)
}

// regex alternation is first-match and the parser is not anchored at the
// end, so a name that prefixes a longer one would shadow it ("Th1" over
// "Th12") wherever backtracking cannot force the longer branch
function namesRegex(list) {
  return '(' + [...list].sort(escapeSortFn).map(escapeRegex).join('|') + ')'
}

function getLocaleData(dateLocale) {
  const cached = localeStore.get(dateLocale)
  if (cached !== void 0) {
    return cached
  }

  // same shortening that the "dd" formatting token applies
  const daysMinList = dateLocale.days.map(day => day.slice(0, 2))

  const days = namesRegex(dateLocale.days),
    daysMin = namesRegex(daysMinList),
    daysShort = namesRegex(dateLocale.daysShort),
    months = namesRegex(dateLocale.months),
    monthsShort = namesRegex(dateLocale.monthsShort)

  const entry = {
    days,
    daysMin,
    daysShort,
    months,
    monthsShort,
    daysMinList,
    // some locales (zh-CN and friends) shorten every day to the same
    // two characters, so "dd" cannot identify a day there
    daysMinAreUnique: new Set(daysMinList).size === daysMinList.length,
    key: [days, daysShort, months, monthsShort].join('|')
  }

  localeStore.set(dateLocale, entry)

  return entry
}

function getRegexData(mask, dateLocale) {
  const localeData = getLocaleData(dateLocale),
    { days, daysMin, daysShort, months, monthsShort } = localeData

  const key = mask + '|' + localeData.key

  if (regexStore.has(key)) {
    return regexStore.get(key)
  }

  const map = {}
  let index = 0

  const regexText = mask.replaceAll(reverseToken, match => {
    index++
    switch (match) {
      case 'YY': {
        map.YY = index
        return String.raw`(-?\d{1,2})`
      }
      case 'YYYY': {
        map.YYYY = index
        return String.raw`(-?\d{1,4})`
      }
      case 'M': {
        map.M = index
        return String.raw`(\d{1,2})`
      }
      case 'Mo': {
        map.M = index++ // bumping to M
        return String.raw`(\d{1,2}(st|nd|rd|th))`
      }
      case 'MM': {
        map.M = index // bumping to M
        return String.raw`(\d{2})`
      }
      case 'MMM': {
        map.MMM = index
        return monthsShort
      }
      case 'MMMM': {
        map.MMMM = index
        return months
      }
      case 'D': {
        map.D = index
        return String.raw`(\d{1,2})`
      }
      case 'Do': {
        map.D = index++ // bumping to D
        return String.raw`(\d{1,2}(st|nd|rd|th))`
      }
      case 'DD': {
        map.D = index // bumping to D
        return String.raw`(\d{2})`
      }
      case 'H': {
        map.H = index
        return String.raw`(\d{1,2})`
      }
      case 'HH': {
        map.H = index // bumping to H
        return String.raw`(\d{2})`
      }
      case 'h': {
        map.h = index
        return String.raw`(\d{1,2})`
      }
      case 'hh': {
        map.h = index // bumping to h
        return String.raw`(\d{2})`
      }
      case 'm': {
        map.m = index
        return String.raw`(\d{1,2})`
      }
      case 'mm': {
        map.m = index // bumping to m
        return String.raw`(\d{2})`
      }
      case 's': {
        map.s = index
        return String.raw`(\d{1,2})`
      }
      case 'ss': {
        map.s = index // bumping to s
        return String.raw`(\d{2})`
      }
      case 'S': {
        map.S = index
        return String.raw`(\d{1})`
      }
      case 'SS': {
        map.S = index // bump to S
        return String.raw`(\d{2})`
      }
      case 'SSS': {
        map.S = index // bump to S
        return String.raw`(\d{3})`
      }
      case 'A': {
        map.A = index
        return '(AM|PM)'
      }
      case 'a': {
        map.a = index
        return '(am|pm)'
      }
      case 'aa': {
        map.aa = index
        return String.raw`(a\.m\.|p\.m\.)`
      }

      case 'dd': {
        if (localeData.daysMinAreUnique) {
          map.dd = index
        }
        return daysMin
      }
      case 'ddd': {
        map.ddd = index
        return daysShort
      }
      case 'dddd': {
        map.dddd = index
        return days
      }
      case 'Q': {
        return String.raw`(\d{1})`
      }
      case 'd': {
        map.d = index
        return String.raw`(\d{1})`
      }
      case 'E': {
        map.E = index
        return String.raw`(\d{1})`
      }
      case 'do': {
        map.d = index++ // bumping to d
        return String.raw`(\d{1}(st|nd|rd|th))`
      }
      case 'Qo': {
        return '(1st|2nd|3rd|4th)'
      }
      case 'DDD':
      case 'DDDD': {
        map.DDD = index
        return String.raw`(\d{1,3})`
      }
      case 'DDDo': {
        map.DDD = index++ // bumping to DDD
        return String.raw`(\d{1,3}(st|nd|rd|th))`
      }
      case 'w': {
        map.w = index
        return String.raw`(\d{1,2})`
      }
      case 'wo': {
        map.w = index++ // bumping to w
        return String.raw`(\d{1,2}(st|nd|rd|th))`
      }
      case 'ww': {
        map.w = index // bumping to w
        return String.raw`(\d{2})`
      }

      case 'GG': {
        map.GG = index
        return String.raw`(-?\d{1,2})`
      }
      case 'GGGG': {
        map.GGGG = index
        return String.raw`(-?\d{1,4})`
      }

      case 'Z': {
        // to split: (?:(Z)()()|([+-])?(\\d{2}):?(\\d{2}))
        map.Z = index
        return String.raw`(Z|[+-]\d{2}:\d{2})`
      }
      case 'ZZ': {
        map.ZZ = index
        return String.raw`(Z|[+-]\d{2}\d{2})`
      }

      case 'X': {
        map.X = index
        return String.raw`(-?\d+)`
      }
      case 'x': {
        map.x = index
        return String.raw`(-?\d+)`
      }

      default: {
        index--
        // a lone "[" (no closing bracket) is plain text, not a literal block
        if (match[0] === '[' && match.length > 1) {
          match = match.slice(1, -1).replaceAll(String.raw`\]`, ']')
        }

        return escapeRegex(match)
      }
    }
  })

  const res = { map, regex: new RegExp('^' + regexText) }

  // masks can be generated on the fly, so guard against unbounded growth
  if (regexStore.size > 100) regexStore.clear()
  regexStore.set(key, res)

  return res
}

function getDateLocale(paramDateLocale, langProps) {
  return paramDateLocale !== void 0
    ? paramDateLocale
    : langProps !== void 0
      ? langProps.date
      : defaultLang.date
}

function formatTimezone(offset, delimeter = '') {
  const sign = offset > 0 ? '-' : '+',
    absOffset = Math.abs(offset),
    hours = Math.floor(absOffset / 60),
    minutes = absOffset % 60

  return sign + pad(hours) + delimeter + pad(minutes)
}

function applyYearMonthDayChange(date, mod, sign) {
  let year = date.getFullYear(),
    month = date.getMonth()

  const day = date.getDate()

  if (mod.year !== void 0) {
    year += sign * mod.year
    delete mod.year
  }

  if (mod.month !== void 0) {
    month += sign * mod.month
    delete mod.month
  }

  date.setDate(1)
  date.setMonth(2)

  date.setFullYear(year)
  date.setMonth(month)
  date.setDate(Math.min(day, daysInMonth(date)))

  if (mod.date !== void 0) {
    date.setDate(date.getDate() + sign * mod.date)
    delete mod.date
  }

  return date
}

function applyYearMonthDay(date, mod, middle) {
  const year = mod.year !== void 0 ? mod.year : date[`get${middle}FullYear`](),
    month = mod.month !== void 0 ? mod.month - 1 : date[`get${middle}Month`](),
    maxDay = new Date(year, month + 1, 0).getDate(),
    day = Math.min(
      maxDay,
      mod.date !== void 0 ? mod.date : date[`get${middle}Date`]()
    )

  date[`set${middle}Date`](1)
  date[`set${middle}Month`](2)

  date[`set${middle}FullYear`](year)
  date[`set${middle}Month`](month)
  date[`set${middle}Date`](day)

  delete mod.year
  delete mod.month
  delete mod.date

  return date
}

function getChange(date, rawMod, sign) {
  const mod = normalizeMod(rawMod),
    d = new Date(date),
    t =
      mod.year !== void 0 || mod.month !== void 0 || mod.date !== void 0
        ? applyYearMonthDayChange(d, mod, sign) // removes year/month/day
        : d

  for (const key in mod) {
    const op = capitalize(key)
    t[`set${op}`](t[`get${op}`]() + sign * mod[key])
  }

  return t
}

function normalizeMod(mod) {
  const acc = { ...mod }

  if (mod.years !== void 0) {
    acc.year = mod.years
    delete acc.years
  }

  if (mod.months !== void 0) {
    acc.month = mod.months
    delete acc.months
  }

  if (mod.days !== void 0) {
    acc.date = mod.days
    delete acc.days
  }
  if (mod.day !== void 0) {
    acc.date = mod.day
    delete acc.day
  }

  if (mod.hour !== void 0) {
    acc.hours = mod.hour
    delete acc.hour
  }

  if (mod.minute !== void 0) {
    acc.minutes = mod.minute
    delete acc.minute
  }

  if (mod.second !== void 0) {
    acc.seconds = mod.second
    delete acc.second
  }

  if (mod.millisecond !== void 0) {
    acc.milliseconds = mod.millisecond
    delete acc.millisecond
  }

  return acc
}

export function adjustDate(date, rawMod, utc) {
  const mod = normalizeMod(rawMod),
    middle = utc ? 'UTC' : '',
    d = new Date(date),
    t =
      mod.year !== void 0 || mod.month !== void 0 || mod.date !== void 0
        ? applyYearMonthDay(d, mod, middle) // removes year/month/day
        : d

  for (const key in mod) {
    const op = key.at(0).toUpperCase() + key.slice(1)
    t[`set${middle}${op}`](mod[key])
  }

  return t
}

function getExtractedISODay(match, map, langOpts) {
  if (map.E !== void 0) {
    return Number.parseInt(match[map.E], 10)
  }

  if (map.d !== void 0) {
    const day = Number.parseInt(match[map.d], 10)
    return day === 0 ? 7 : day
  }

  if (map.dddd !== void 0) {
    return langOpts.days.indexOf(match[map.dddd]) || 7
  }

  if (map.ddd !== void 0) {
    return langOpts.daysShort.indexOf(match[map.ddd]) || 7
  }

  if (map.dd !== void 0) {
    return getLocaleData(langOpts).daysMinList.indexOf(match[map.dd]) || 7
  }

  // ISO weeks start on Monday
  return 1
}

function getISOWeekDate(weekYear, week, isoDay) {
  // January 4th always belongs to the ISO week 1, so counting from
  // the Monday of its week lands on the requested day
  const jan4 = new Date(weekYear, 0, 4),
    date = new Date(
      weekYear,
      0,
      4 - ((jan4.getDay() + 6) % 7) + (week - 1) * 7 + (isoDay - 1)
    )

  // rejects week 53 of a year that only has 52 of them
  return getWeekOfYear(date) === week ? date : null
}

export function extractDate(str, mask, dateLocale) {
  const exact = {}
  const d = __splitDate(str, mask, dateLocale, void 0, void 0, exact)

  if (d.dateHash === null) {
    return new Date(Number.NaN)
  }

  // a timestamp already is the instant; its local parts cannot tell the
  // two passes of a repeated hour apart, nor carry a sub-minute UTC offset
  if (exact.date !== void 0) {
    return exact.date
  }

  const parts = [
    d.year,
    d.month === null ? null : d.month - 1,
    d.day === null ? 1 : d.day,
    d.hour,
    d.minute,
    d.second,
    d.millisecond
  ]

  const hasOffset = d.timezoneOffset !== null,
    date = new Date(hasOffset ? Date.UTC(...parts) : new Date(...parts))

  // both of the above map the years 0-99 to 19xx
  if (d.year !== null && d.year >= 0 && d.year < 100) {
    const middle = hasOffset ? 'UTC' : ''
    date[`set${middle}FullYear`](...parts.slice(0, 3))
    date[`set${middle}Hours`](...parts.slice(3))
  }

  return hasOffset
    ? new Date(date.getTime() + d.timezoneOffset * MILLISECONDS_IN_MINUTE)
    : date
}

// "exact" (optional) receives the Date of an X/x timestamp
export function __splitDate(
  str,
  mask,
  dateLocale,
  calendar,
  defaultModel,
  exact
) {
  const date = {
    year: null,
    month: null,
    day: null,
    hour: null,
    minute: null,
    second: null,
    millisecond: null,
    timezoneOffset: null,
    dateHash: null,
    timeHash: null
  }

  if (defaultModel !== void 0) Object.assign(date, defaultModel)

  if (str === void 0 || str === null || str === '' || typeof str !== 'string') {
    return date
  }

  if (mask === void 0) {
    mask = defaultMask
  }

  const langOpts = getDateLocale(dateLocale, Lang.props),
    months = langOpts.months,
    monthsShort = langOpts.monthsShort

  const { regex, map } = getRegexData(mask, langOpts)

  const match = str.match(regex)
  if (match === null) return date

  let tzString = ''

  if (map.X !== void 0 || map.x !== void 0) {
    const stamp = Number.parseInt(match[map.X ?? map.x], 10)
    if (Number.isNaN(stamp)) return date

    const d = new Date(stamp * (map.X !== void 0 ? 1000 : 1))

    date.year = d.getFullYear()
    date.month = d.getMonth() + 1
    date.day = d.getDate()
    date.hour = d.getHours()
    date.minute = d.getMinutes()
    date.second = d.getSeconds()
    date.millisecond = d.getMilliseconds()

    if (exact !== void 0) exact.date = d
  } else {
    if (map.YYYY !== void 0) {
      date.year = Number.parseInt(match[map.YYYY], 10)
    } else if (map.YY !== void 0) {
      const y = Number.parseInt(match[map.YY], 10)
      date.year = y < 0 ? y : 2000 + y
    }

    if (map.M !== void 0) {
      date.month = Number.parseInt(match[map.M], 10)
      if (date.month < 1 || date.month > 12) return date
    } else if (map.MMM !== void 0) {
      date.month = monthsShort.indexOf(match[map.MMM]) + 1
    } else if (map.MMMM !== void 0) {
      date.month = months.indexOf(match[map.MMMM]) + 1
    }

    if (map.D !== void 0) {
      date.day = Number.parseInt(match[map.D], 10)

      if (date.year === null || date.month === null || date.day < 1) {
        return date
      }

      const maxDay =
        calendar !== 'persian'
          ? new Date(date.year, date.month, 0).getDate()
          : jalaaliMonthLength(date.year, date.month)

      if (date.day > maxDay) return date
    }

    if (map.w !== void 0 && date.day === null) {
      const week = Number.parseInt(match[map.w], 10)
      if (week < 1 || week > 53) return date

      let weekYear = date.year

      if (map.GGGG !== void 0) {
        weekYear = Number.parseInt(match[map.GGGG], 10)
      } else if (map.GG !== void 0) {
        const y = Number.parseInt(match[map.GG], 10)
        weekYear = y < 0 ? y : 2000 + y
      }

      if (weekYear === null) return date

      const isoDay = getExtractedISODay(match, map, langOpts)
      if (isoDay < 1 || isoDay > 7) return date

      const weekDate = getISOWeekDate(weekYear, week, isoDay)
      if (weekDate === null) return date

      date.year = weekDate.getFullYear()
      date.month = weekDate.getMonth() + 1
      date.day = weekDate.getDate()
    }

    if (map.DDD !== void 0 && date.day === null) {
      const dayOfYear = Number.parseInt(match[map.DDD], 10)
      if (date.year === null || dayOfYear < 1) return date

      // setFullYear() keeps years 0-99 as such (the Date constructor maps them to 19xx)
      const yearDate = new Date(2000, 0, dayOfYear)
      yearDate.setFullYear(date.year, 0, dayOfYear)

      // rejects day 366 of a year that only has 365 of them
      if (yearDate.getFullYear() !== date.year) return date

      date.month = yearDate.getMonth() + 1
      date.day = yearDate.getDate()
    }

    if (map.H !== void 0) {
      date.hour = Number.parseInt(match[map.H], 10)
      if (date.hour > 23) {
        date.hour = null
        return date
      }
    } else if (map.h !== void 0) {
      date.hour = Number.parseInt(match[map.h], 10)
      if (date.hour < 1 || date.hour > 12) {
        date.hour = null
        return date
      }

      date.hour %= 12
      if (
        (map.A && match[map.A] === 'PM') ||
        (map.a && match[map.a] === 'pm') ||
        (map.aa && match[map.aa] === 'p.m.')
      ) {
        date.hour += 12
      }

      date.hour = date.hour % 24
    }

    if (map.m !== void 0) {
      date.minute = Number.parseInt(match[map.m], 10)
      if (date.minute > 59) {
        date.minute = null
        return date
      }
    }

    if (map.s !== void 0) {
      date.second = Number.parseInt(match[map.s], 10)
      if (date.second > 59) {
        date.second = null
        return date
      }
    }

    if (map.S !== void 0) {
      date.millisecond =
        Number.parseInt(match[map.S], 10) * 10 ** (3 - match[map.S].length)
    }

    if (map.Z !== void 0 || map.ZZ !== void 0) {
      tzString =
        map.Z !== void 0 ? match[map.Z].replace(':', '') : match[map.ZZ]

      if (tzString === 'Z') {
        date.timezoneOffset = 0
      } else {
        const tzHours = Number(tzString.slice(1, 3)),
          tzMinutes = Number(tzString.slice(3, 5))

        if (tzHours > 23 || tzMinutes > 59) return date

        date.timezoneOffset =
          (tzString[0] === '+' ? -1 : 1) * (60 * tzHours + tzMinutes)
      }
    }
  }

  date.dateHash =
    pad(date.year, 4) + '/' + pad(date.month) + '/' + pad(date.day)
  date.timeHash =
    pad(date.hour) + ':' + pad(date.minute) + ':' + pad(date.second) + tzString

  return date
}

export function isValid(date) {
  return Number.isFinite(date) || Number.isFinite(Date.parse(date))
}

export function buildDate(mod, utc) {
  return adjustDate(new Date(), mod, utc)
}

export function getDayOfWeek(date) {
  const dow = new Date(date).getDay()
  return dow === 0 ? 7 : dow
}

function getISOWeekThursday(date) {
  // Remove time components of date
  const thursday = new Date(date.getFullYear(), date.getMonth(), date.getDate())

  // Change date to Thursday same week
  thursday.setDate(thursday.getDate() - ((thursday.getDay() + 6) % 7) + 3)

  return thursday
}

export function getWeekOfYear(date) {
  const thursday = getISOWeekThursday(date)

  // Take January 4th as it is always in week 1 (see ISO 8601)
  const firstThursday = getISOWeekThursday(
    new Date(thursday.getFullYear(), 0, 4)
  )

  // Check if daylight-saving-time-switch occurred and correct for it
  const ds = thursday.getTimezoneOffset() - firstThursday.getTimezoneOffset()
  thursday.setMinutes(thursday.getMinutes() - ds)

  // Number of weeks between target Thursday and first Thursday
  const weekDiff = (thursday - firstThursday) / (MILLISECONDS_IN_DAY * 7)
  return 1 + Math.floor(weekDiff)
}

export function getISOWeekYear(date) {
  // The Thursday of a week always falls in the week's ISO year (see ISO 8601)
  return getISOWeekThursday(date).getFullYear()
}

function getDayIdentifier(date) {
  return date.getFullYear() * 10_000 + date.getMonth() * 100 + date.getDate()
}

function getDateIdentifier(date, onlyDate /* = false */) {
  const d = new Date(date)
  return onlyDate ? getDayIdentifier(d) : d.getTime()
}

export function isBetweenDates(date, from, to, opts = {}) {
  const d1 = getDateIdentifier(from, opts.onlyDate),
    d2 = getDateIdentifier(to, opts.onlyDate),
    cur = getDateIdentifier(date, opts.onlyDate)

  return Boolean(
    (cur > d1 || (opts.inclusiveFrom && cur === d1)) &&
    (cur < d2 || (opts.inclusiveTo && cur === d2))
  )
}

export function addToDate(date, mod) {
  return getChange(date, mod, 1)
}
export function subtractFromDate(date, mod) {
  return getChange(date, mod, -1)
}

export function startOfDate(date, unit, utc) {
  const t = new Date(date),
    prefix = `set${utc ? 'UTC' : ''}`

  switch (unit) {
    case 'year':
    case 'years': {
      t[`${prefix}Month`](0)
    }
    case 'month': // oxlint-disable-line no-fallthrough
    case 'months': {
      t[`${prefix}Date`](1)
    }
    case 'day': // oxlint-disable-line no-fallthrough
    case 'days':
    case 'date': {
      t[`${prefix}Hours`](0)
    }
    case 'hour': // oxlint-disable-line no-fallthrough
    case 'hours': {
      t[`${prefix}Minutes`](0)
    }
    case 'minute': // oxlint-disable-line no-fallthrough
    case 'minutes': {
      t[`${prefix}Seconds`](0)
    }
    case 'second': // oxlint-disable-line no-fallthrough
    case 'seconds': {
      t[`${prefix}Milliseconds`](0)
    }
  }
  return t
}

export function endOfDate(date, unit, utc) {
  const t = new Date(date),
    prefix = `set${utc ? 'UTC' : ''}`

  switch (unit) {
    case 'year':
    case 'years': {
      t[`${prefix}Month`](11)
    }
    case 'month': // oxlint-disable-line no-fallthrough
    case 'months': {
      t[`${prefix}Date`](daysInMonth(t, utc))
    }
    case 'day': // oxlint-disable-line no-fallthrough
    case 'days':
    case 'date': {
      t[`${prefix}Hours`](23)
    }
    case 'hour': // oxlint-disable-line no-fallthrough
    case 'hours': {
      t[`${prefix}Minutes`](59)
    }
    case 'minute': // oxlint-disable-line no-fallthrough
    case 'minutes': {
      t[`${prefix}Seconds`](59)
    }
    case 'second': // oxlint-disable-line no-fallthrough
    case 'seconds': {
      t[`${prefix}Milliseconds`](999)
    }
  }
  return t
}

export function getMaxDate(date, ...args) {
  const maxTimestamp = Math.max(
    new Date(date).getTime(),
    ...args.map(d => new Date(d).getTime())
  )

  return new Date(maxTimestamp)
}

export function getMinDate(date, ...args) {
  const minTimestamp = Math.min(
    new Date(date).getTime(),
    ...args.map(d => new Date(d).getTime())
  )

  return new Date(minTimestamp)
}

function getDiff(t, sub, interval) {
  return (
    (t.getTime() -
      t.getTimezoneOffset() * MILLISECONDS_IN_MINUTE -
      (sub.getTime() - sub.getTimezoneOffset() * MILLISECONDS_IN_MINUTE)) /
    interval
  )
}

export function getDateDiff(date, subtract, unit = 'days') {
  const t = new Date(date),
    sub = new Date(subtract)

  switch (unit) {
    case 'years':
    case 'year': {
      return t.getFullYear() - sub.getFullYear()
    }

    case 'months':
    case 'month': {
      return (
        (t.getFullYear() - sub.getFullYear()) * 12 +
        t.getMonth() -
        sub.getMonth()
      )
    }

    case 'days':
    case 'day':
    case 'date': {
      return getDiff(
        startOfDate(t, 'day'),
        startOfDate(sub, 'day'),
        MILLISECONDS_IN_DAY
      )
    }

    case 'hours':
    case 'hour': {
      return getDiff(
        startOfDate(t, 'hour'),
        startOfDate(sub, 'hour'),
        MILLISECONDS_IN_HOUR
      )
    }

    case 'minutes':
    case 'minute': {
      return getDiff(
        startOfDate(t, 'minute'),
        startOfDate(sub, 'minute'),
        MILLISECONDS_IN_MINUTE
      )
    }

    case 'seconds':
    case 'second': {
      return getDiff(startOfDate(t, 'second'), startOfDate(sub, 'second'), 1000)
    }
  }
}

export function getDayOfYear(date) {
  return getDateDiff(date, startOfDate(date, 'year'), 'days') + 1
}

export function inferDateFormat(date) {
  return isDate(date) ? 'date' : typeof date === 'number' ? 'number' : 'string'
}

export function getDateBetween(date, min, max) {
  const t = new Date(date)

  if (min || min === 0) {
    const low = new Date(min)
    if (t < low) {
      return low
    }
  }

  if (max || max === 0) {
    const high = new Date(max)
    if (t > high) {
      return high
    }
  }

  return t
}

export function isSameDate(date, date2, unit) {
  const t = new Date(date),
    d = new Date(date2)

  if (unit === void 0) {
    return t.getTime() === d.getTime()
  }

  switch (unit) {
    case 'second':
    case 'seconds': {
      if (t.getSeconds() !== d.getSeconds()) {
        return false
      }
    }
    case 'minute': // oxlint-disable-line no-fallthrough
    case 'minutes': {
      if (t.getMinutes() !== d.getMinutes()) {
        return false
      }
    }
    case 'hour': // oxlint-disable-line no-fallthrough
    case 'hours': {
      if (t.getHours() !== d.getHours()) {
        return false
      }
    }
    case 'day': // oxlint-disable-line no-fallthrough
    case 'days':
    case 'date': {
      if (t.getDate() !== d.getDate()) {
        return false
      }
    }
    case 'month': // oxlint-disable-line no-fallthrough
    case 'months': {
      if (t.getMonth() !== d.getMonth()) {
        return false
      }
    }
    case 'year': // oxlint-disable-line no-fallthrough
    case 'years': {
      if (t.getFullYear() !== d.getFullYear()) {
        return false
      }
      break
    }
    default: {
      throw new Error(`date isSameDate unknown unit ${unit}`)
    }
  }

  return true
}

export function daysInMonth(date, utc) {
  const prefix = utc ? 'UTC' : '',
    t = new Date(date)

  t[`set${prefix}Date`](1)
  t[`set${prefix}Month`](t[`get${prefix}Month`]() + 1)
  t[`set${prefix}Date`](0)

  return t[`get${prefix}Date`]()
}

function getOrdinal(n) {
  const lastTwoDigits = n % 100

  if (lastTwoDigits >= 11 && lastTwoDigits <= 13) {
    return `${n}th`
  }
  switch (n % 10) {
    case 1: {
      return `${n}st`
    }
    case 2: {
      return `${n}nd`
    }
    case 3: {
      return `${n}rd`
    }
  }
  return `${n}th`
}

const formatter = {
  // Year: 00, 01, ..., 99
  YY(date, dateLocale, forcedYear) {
    // workaround for < 1900 with new Date()
    const y = this.YYYY(date, dateLocale, forcedYear) % 100 // oxlint-disable-line new-cap
    return y >= 0 ? pad(y) : '-' + pad(Math.abs(y))
  },

  // Year: 1900, 1901, ..., 2099
  YYYY(date, _dateLocale, forcedYear) {
    // workaround for < 1900 with new Date()
    return forcedYear !== void 0 && forcedYear !== null
      ? forcedYear
      : date.getFullYear()
  },

  // Month: 1, 2, ..., 12
  M(date) {
    return date.getMonth() + 1
  },

  // Month: 1st, 2nd, ..., 12th
  Mo(date) {
    return getOrdinal(date.getMonth() + 1)
  },

  // Month: 01, 02, ..., 12
  MM(date) {
    return pad(date.getMonth() + 1)
  },

  // Month Short Name: Jan, Feb, ...
  MMM(date, dateLocale) {
    return dateLocale.monthsShort[date.getMonth()]
  },

  // Month Name: January, February, ...
  MMMM(date, dateLocale) {
    return dateLocale.months[date.getMonth()]
  },

  // Quarter: 1, 2, 3, 4
  Q(date) {
    return Math.ceil((date.getMonth() + 1) / 3)
  },

  // Quarter: 1st, 2nd, 3rd, 4th
  Qo(date) {
    return getOrdinal(this.Q(date)) // oxlint-disable-line new-cap
  },

  // Day of month: 1, 2, ..., 31
  D(date) {
    return date.getDate()
  },

  // Day of month: 1st, 2nd, ..., 31st
  Do(date) {
    return getOrdinal(date.getDate())
  },

  // Day of month: 01, 02, ..., 31
  DD(date) {
    return pad(date.getDate())
  },

  // Day of year: 1, 2, ..., 366
  DDD(date) {
    return getDayOfYear(date)
  },

  // Day of year: 1st, 2nd, ..., 366th
  DDDo(date) {
    return getOrdinal(getDayOfYear(date))
  },

  // Day of year: 001, 002, ..., 366
  DDDD(date) {
    return pad(getDayOfYear(date), 3)
  },

  // Day of week: 0, 1, ..., 6
  d(date) {
    return date.getDay()
  },

  // Day of week: 0th, 1st, ..., 6th
  do(date) {
    return getOrdinal(date.getDay())
  },

  // Day of week: Su, Mo, ...
  dd(date, dateLocale) {
    return dateLocale.days[date.getDay()].slice(0, 2)
  },

  // Day of week: Sun, Mon, ...
  ddd(date, dateLocale) {
    return dateLocale.daysShort[date.getDay()]
  },

  // Day of week: Sunday, Monday, ...
  dddd(date, dateLocale) {
    return dateLocale.days[date.getDay()]
  },

  // Day of ISO week: 1, 2, ..., 7
  E(date) {
    return date.getDay() || 7
  },

  // Week of Year: 1 2 ... 52 53
  w(date) {
    return getWeekOfYear(date)
  },

  // Week of Year: 1st 2nd ... 52nd 53rd
  wo(date) {
    return getOrdinal(getWeekOfYear(date))
  },

  // Week of Year: 01 02 ... 52 53
  ww(date) {
    return pad(getWeekOfYear(date))
  },

  // ISO Week Year: 70 71 ... 29 30
  GG(date, dateLocale, forcedYear) {
    // workaround for < 1900 with new Date()
    const y = this.GGGG(date, dateLocale, forcedYear) % 100 // oxlint-disable-line new-cap
    return y >= 0 ? pad(y) : '-' + pad(Math.abs(y))
  },

  // ISO Week Year: 1970 1971 ... 2029 2030
  GGGG(date, _dateLocale, forcedYear) {
    // workaround for < 1900 with new Date()
    return forcedYear !== void 0 && forcedYear !== null
      ? forcedYear
      : getISOWeekYear(date)
  },

  // Hour: 0, 1, ... 23
  H(date) {
    return date.getHours()
  },

  // Hour: 00, 01, ..., 23
  HH(date) {
    return pad(date.getHours())
  },

  // Hour: 1, 2, ..., 12
  h(date) {
    const hours = date.getHours()
    return hours === 0 ? 12 : hours > 12 ? hours % 12 : hours
  },

  // Hour: 01, 02, ..., 12
  hh(date) {
    return pad(this.h(date))
  },

  // Minute: 0, 1, ..., 59
  m(date) {
    return date.getMinutes()
  },

  // Minute: 00, 01, ..., 59
  mm(date) {
    return pad(date.getMinutes())
  },

  // Second: 0, 1, ..., 59
  s(date) {
    return date.getSeconds()
  },

  // Second: 00, 01, ..., 59
  ss(date) {
    return pad(date.getSeconds())
  },

  // 1/10 of second: 0, 1, ..., 9
  S(date) {
    return Math.floor(date.getMilliseconds() / 100)
  },

  // 1/100 of second: 00, 01, ..., 99
  SS(date) {
    return pad(Math.floor(date.getMilliseconds() / 10))
  },

  // Millisecond: 000, 001, ..., 999
  SSS(date) {
    return pad(date.getMilliseconds(), 3)
  },

  // Meridiem: AM, PM
  A(date) {
    return date.getHours() < 12 ? 'AM' : 'PM'
  },

  // Meridiem: am, pm
  a(date) {
    return date.getHours() < 12 ? 'am' : 'pm'
  },

  // Meridiem: a.m., p.m.
  aa(date) {
    return date.getHours() < 12 ? 'a.m.' : 'p.m.'
  },

  // Timezone: -01:00, +00:00, ... +12:00
  Z(date, _dateLocale, _forcedYear, forcedTimezoneOffset) {
    const tzOffset =
      forcedTimezoneOffset === void 0 || forcedTimezoneOffset === null
        ? date.getTimezoneOffset()
        : forcedTimezoneOffset

    return formatTimezone(tzOffset, ':')
  },

  // Timezone: -0100, +0000, ... +1200
  ZZ(date, _dateLocale, _forcedYear, forcedTimezoneOffset) {
    const tzOffset =
      forcedTimezoneOffset === void 0 || forcedTimezoneOffset === null
        ? date.getTimezoneOffset()
        : forcedTimezoneOffset

    return formatTimezone(tzOffset)
  },

  // Seconds timestamp: 512969520
  X(date) {
    return Math.floor(date.getTime() / 1000)
  },

  // Milliseconds timestamp: 512969520900
  x(date) {
    return date.getTime()
  }
}

// a mask compiles to literal strings + formatter fn refs, so repeated
// formatDate calls (bulk QTable formatters) skip the regex tokenization
const formatStore = new Map()

function compileMask(mask) {
  const parts = []
  let index = 0

  mask.replaceAll(token, (match, text, offset) => {
    if (offset > index) {
      parts.push(mask.slice(index, offset))
    }
    index = offset + match.length

    parts.push(
      match in formatter
        ? formatter[match]
        : text === void 0
          ? match
          : text.split(String.raw`\]`).join(']')
    )
  })

  if (index < mask.length) {
    parts.push(mask.slice(index))
  }

  return parts
}

export function formatDate(
  val,
  mask,
  dateLocale,
  __forcedYear,
  __forcedTimezoneOffset
) {
  if ((val !== 0 && !val) || val === Infinity || val === -Infinity) return

  const date = new Date(val)

  if (Number.isNaN(date.getTime())) return

  if (mask === void 0) {
    mask = defaultMask
  }

  const locale = getDateLocale(dateLocale, Lang.props)

  let parts = formatStore.get(mask)

  if (parts === void 0) {
    // masks can be generated on the fly, so guard against unbounded growth
    if (formatStore.size > 100) formatStore.clear()
    parts = compileMask(mask)
    formatStore.set(mask, parts)
  }

  let acc = ''

  for (const part of parts) {
    acc +=
      typeof part === 'function'
        ? part.call(
            formatter,
            date,
            locale,
            __forcedYear,
            __forcedTimezoneOffset
          )
        : part
  }

  return acc
}

export function clone(date) {
  return isDate(date) ? new Date(date) : date
}

export default {
  isValid,
  extractDate,
  buildDate,
  getDayOfWeek,
  getWeekOfYear,
  getISOWeekYear,
  isBetweenDates,
  addToDate,
  subtractFromDate,
  adjustDate,
  startOfDate,
  endOfDate,
  getMaxDate,
  getMinDate,
  getDateDiff,
  getDayOfYear,
  inferDateFormat,
  getDateBetween,
  isSameDate,
  daysInMonth,
  formatDate,
  clone
}
