function toByteView(v) {
  return v.constructor === ArrayBuffer
    ? new Uint8Array(v)
    : new Uint8Array(v.buffer, v.byteOffset, v.byteLength)
}

function hasCustomConversion(aFn, bFn, nativeFn) {
  return (
    typeof aFn === 'function' &&
    aFn !== nativeFn &&
    typeof bFn === 'function' &&
    bFn !== nativeFn
  )
}


const nativeConversions = new Set([
  Object.prototype.valueOf,
  Object.prototype.toString,
  Array.prototype.toString,
  Date.prototype.valueOf,
  Date.prototype.toString,
  RegExp.prototype.toString,
  Number.prototype.valueOf,
  Number.prototype.toString,
  String.prototype.valueOf,
  String.prototype.toString,
  Boolean.prototype.valueOf,
  Boolean.prototype.toString
])

// Whether a value (or anything nested in it) carries a custom
// valueOf/toString. Only such values can compare non-transitively,
// so only they ever need an identical Map entry / Set element to be
// rematched against a different counterpart; ordinary data keeps the
// identical-first fast path without a cross-product scan.
function hasCustomConversionDeep(value, visited = new WeakSet()) {
  // iterative worklist: a deep ordinary-object chain must not
  // overflow the stack when the scan runs over shared elements
  const stack = [value]

  while (stack.length !== 0) {
    const current = stack.pop()

    if (
      current === null ||
      typeof current !== 'object' ||
      visited.has(current)
    ) {
      continue
    }
    visited.add(current)

    if (
      (typeof current.valueOf === 'function' &&
        !nativeConversions.has(current.valueOf)) ||
      (typeof current.toString === 'function' &&
        !nativeConversions.has(current.toString))
    ) {
      return true
    }

    // traverse the same properties equality compares: Map/Set
    // entries, array indexes (including non-enumerable and
    // inherited ones, but no extra array properties), and own
    // enumerable values of ordinary objects. Terminal types whose
    // properties equality does not enumerate are not descended into.
    if (current.constructor === Map) {
      for (const [key, entryValue] of current) {
        stack.push(key, entryValue)
      }
    } else if (current.constructor === Set) {
      for (const entryValue of current) {
        stack.push(entryValue)
      }
    } else if (current.constructor === Array) {
      for (let i = 0; i < current.length; i++) {
        stack.push(current[i])
      }
    } else if (
      current.constructor !== Date &&
      current.constructor !== RegExp &&
      current.constructor !== ArrayBuffer &&
      current.constructor !== DataView &&
      !ArrayBuffer.isView(current)
    ) {
      for (const entryValue of Object.values(current)) {
        stack.push(entryValue)
      }
    }
  }

  return false
}

function copySeen(seen) {
  const copy = new Map()
  seen.forEach((bSet, a) => {
    copy.set(a, new Set(bSet))
  })
  return copy
}

// One-to-one structural matching between the entries of two Maps/Sets
// whose keys/elements are not identical. Candidate edges are computed
// once per visited row and matched with augmenting paths (Kuhn's
// algorithm, iterative BFS), so the search is polynomial instead of
// permutation backtracking, does not recurse once per entry, and stops
// as soon as a row turns out to have no candidates instead of first
// building the full candidate graph.
function matchStructurally(aItems, bItems, isMatch) {
  const edgesCache = Array.from({ length: aItems.length }, () => null)
  const getEdges = aIndex => {
    if (edgesCache[aIndex] === null) {
      const candidates = []
      bItems.forEach((bItem, bIndex) => {
        if (isMatch(aItems[aIndex], bItem)) candidates.push(bIndex)
      })
      edgesCache[aIndex] = candidates
    }
    return edgesCache[aIndex]
  }

  const matchedB = Array.from({ length: bItems.length }, () => -1)

  for (let start = 0; start < aItems.length; start++) {
    if (getEdges(start).length === 0) return false

    const parentB = new Map()
    const parentA = new Map([[start, -1]])
    const queue = [start]
    let found = -1

    while (queue.length !== 0 && found === -1) {
      const aIndex = queue.shift()

      for (const bIndex of getEdges(aIndex)) {
        if (parentB.has(bIndex)) continue
        parentB.set(bIndex, aIndex)

        if (matchedB[bIndex] === -1) {
          found = bIndex
          break
        }

        const nextA = matchedB[bIndex]
        if (!parentA.has(nextA)) {
          parentA.set(nextA, bIndex)
          queue.push(nextA)
        }
      }
    }

    if (found === -1) return false

    let bIndex = found
    while (bIndex !== -1) {
      const aIndex = parentB.get(bIndex)
      const nextB = parentA.get(aIndex)
      matchedB[bIndex] = aIndex
      bIndex = nextB
    }
  }

  return true
}

export function isDeepEqual(a, b, seen = new Map()) {
  if (a === b) return true

  if (
    a !== null &&
    b !== null &&
    typeof a === 'object' &&
    typeof b === 'object'
  ) {
    if (a.constructor !== b.constructor) {
      return false
    }

    // pairs already being compared higher up (cycles) count as equal;
    // without this, self-keyed Maps / self-containing Sets recurse
    // until the stack overflows. A pair is only kept while its own
    // comparison is active: retaining completed sibling comparisons
    // would make every later branch copy the whole history.
    let seenWithA = seen.get(a)
    if (seenWithA !== void 0 && seenWithA.has(b)) {
      return true
    }
    if (seenWithA === void 0) {
      seenWithA = new Set()
      seen.set(a, seenWithA)
    }
    seenWithA.add(b)

    try {
      return compareObjects(a, b, seen)
    } finally {
      seenWithA.delete(b)
      if (seenWithA.size === 0) {
        seen.delete(a)
      }
    }
  }

  // true if both NaN, false otherwise
  // oxlint-disable-next-line no-self-compare
  return a !== a && b !== b
}

function compareObjects(a, b, seen) {
  let length, i

  if (a.constructor === Array) {
    length = a.length

    if (length !== b.length) {
      return false
    }

    for (i = length; i-- !== 0;) {
      if (!isDeepEqual(a[i], b[i], seen)) return false
    }

    return true
  }

  if (a.constructor === Map) {
    if (a.size !== b.size) {
      return false
    }

    const aEntries = [...a.entries()]
    const bEntries = [...b.entries()]

    // identical keys first (the common case); only the entries left
    // over need structural matching, e.g. two independent clones of
    // a Map with object keys
    const consumedBKeys = new Set()
    const remainingA = aEntries.filter(([key, value]) => {
      if (b.has(key) && isDeepEqual(value, b.get(key), copySeen(seen))) {
        consumedBKeys.add(key)
        return false
      }
      return true
    })
    const remainingB = bEntries.filter(([key]) => !consumedBKeys.has(key))

    // a primitive key only ever matches itself, so a remaining entry
    // with one (absent from b, or present with an unequal value) can
    // never be matched structurally; reject without building a
    // candidate graph over e.g. two large Maps with disjoint keys
    if (
      remainingA.some(([key]) => key === null || typeof key !== 'object')
    ) {
      return false
    }

    const isEntryMatch = ([aKey, aValue], [bKey, bValue]) =>
      isDeepEqual(aKey, bKey, copySeen(seen)) &&
      isDeepEqual(aValue, bValue, copySeen(seen))

    if (matchStructurally(remainingA, remainingB, isEntryMatch)) {
      return true
    }

    // As with Sets below, non-transitive custom conversion can make
    // an identical key the wrong one to consume first; only then
    // retry over all entries, so ordinary Maps keep the fast path.
    // one visited set for the whole scan, so a payload shared by
    // many entries is traversed once, not once per entry
    const scanVisited = new WeakSet()
    const conversionBearing = [...aEntries, ...bEntries].some(
      ([key, value]) =>
        hasCustomConversionDeep(key, scanVisited) ||
        hasCustomConversionDeep(value, scanVisited)
    )

    return (
      conversionBearing && matchStructurally(aEntries, bEntries, isEntryMatch)
    )
  }

  if (a.constructor === Set) {
    if (a.size !== b.size) {
      return false
    }

    const aValues = [...a.values()]
    const bValues = [...b.values()]

    // identical elements first (the common case); only the elements
    // left over need structural matching, e.g. two independent
    // clones of a Set of objects
    const remainingA = aValues.filter(value => !b.has(value))
    const remainingB = bValues.filter(value => !a.has(value))

    // a primitive element only ever matches itself, so one missing
    // from b can never be matched structurally; reject without
    // building a candidate graph over e.g. two large Sets with
    // disjoint elements
    if (
      remainingA.some(value => value === null || typeof value !== 'object')
    ) {
      return false
    }

    const isMatch = (aValue, bValue) =>
      isDeepEqual(aValue, bValue, copySeen(seen))

    if (matchStructurally(remainingA, remainingB, isMatch)) {
      return true
    }

    // Custom valueOf/toString conversion is not transitive, so an
    // element present in both Sets may still need to be rematched
    // against a different element instead of being consumed
    // identically. Only retry over all elements when such an element
    // actually compares equal to a leftover one, so large Sets of
    // ordinary objects keep the fast path above.
    // Without custom conversion anywhere, equality is transitive and
    // the identical-first result above already stands; scanning for a
    // rematch would be a quadratic cross-product over ordinary data.
    const scanVisited = new WeakSet()
    if (
      ![...aValues, ...bValues].some(value =>
        hasCustomConversionDeep(value, scanVisited)
      )
    ) {
      return false
    }

    const identical = aValues.filter(value => b.has(value))
    const canRematch = identical.some(
      value =>
        remainingA.some(other => other !== value && isMatch(other, value)) ||
        remainingB.some(other => other !== value && isMatch(value, other))
    )

    return canRematch && matchStructurally(aValues, bValues, isMatch)
  }

  if (a.constructor === ArrayBuffer || a.constructor === DataView) {
    if (a.byteLength !== b.byteLength) return false

    // neither has indexed access, so compare their exposed byte ranges
    a = toByteView(a)
    b = toByteView(b)
  }

  if (ArrayBuffer.isView(a)) {
    length = a.length

    if (length !== b.length) return false

    for (i = length; i-- !== 0;) {
      if (a[i] !== b[i]) return false
    }

    return true
  }

  if (a.constructor === RegExp) {
    return a.source === b.source && a.flags === b.flags
  }

  if (
    a.constructor === Date &&
    a.valueOf === Date.prototype.valueOf &&
    b.valueOf === Date.prototype.valueOf
  ) {
    const aTime = a.getTime()
    const bTime = b.getTime()
    // two invalid Dates both have NaN time and count as equal, like
    // NaN itself below; otherwise a cloned Map with an invalid Date
    // key would compare unequal to the original. A Date with a
    // custom valueOf falls through to the conversion checks below,
    // as it did before this branch existed.
    // oxlint-disable-next-line no-self-compare
    return aTime === bTime || (aTime !== aTime && bTime !== bTime)
  }

  if (hasCustomConversion(a.valueOf, b.valueOf, Object.prototype.valueOf)) {
    return a.valueOf() === b.valueOf()
  }

  if (
    hasCustomConversion(a.toString, b.toString, Object.prototype.toString)
  ) {
    return a.toString() === b.toString()
  }

  const keys = Object.keys(a).filter(key => a[key] !== void 0)
  length = keys.length

  if (length !== Object.keys(b).filter(key => b[key] !== void 0).length) {
    return false
  }

  for (i = length; i-- !== 0;) {
    const key = keys[i]
    // the key must be an own property of b too: reading an inherited
    // b[key] would make the comparison asymmetric, which the Set/Map
    // structural matching above would expose
    if (
      !Object.prototype.hasOwnProperty.call(b, key) ||
      !isDeepEqual(a[key], b[key], seen)
    ) {
      return false
    }
  }

  return true
}

// not perfect, but what we ARE interested is for Arrays not to slip in
// as spread operator will mess things up in various areas
export function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function isDate(v) {
  return Object.prototype.toString.call(v) === '[object Date]'
}

export function isRegexp(v) {
  return Object.prototype.toString.call(v) === '[object RegExp]'
}

export function isNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

export default {
  deepEqual: isDeepEqual,
  object: isObject,
  date: isDate,
  regexp: isRegexp,
  number: isNumber
}
