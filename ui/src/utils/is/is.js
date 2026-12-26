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

function copySeen(seen) {
  const copy = new Map()
  seen.forEach((bSet, a) => {
    copy.set(a, new Set(bSet))
  })
  return copy
}

// One-to-one structural matching between the entries of two Maps/Sets
// whose keys/elements are not identical. Candidate edges are computed
// once and matched with augmenting paths (Kuhn's algorithm, iterative
// BFS), so the search is polynomial instead of permutation backtracking
// and does not recurse once per entry.
function matchStructurally(aItems, bItems, isMatch) {
  const edges = aItems.map(aItem => {
    const candidates = []
    bItems.forEach((bItem, bIndex) => {
      if (isMatch(aItem, bItem)) candidates.push(bIndex)
    })
    return candidates
  })

  const matchedA = Array.from({ length: aItems.length }, () => -1)
  const matchedB = Array.from({ length: bItems.length }, () => -1)

  for (let start = 0; start < aItems.length; start++) {
    const parentB = new Map()
    const parentA = new Map([[start, -1]])
    const queue = [start]
    let found = -1

    while (queue.length !== 0 && found === -1) {
      const aIndex = queue.shift()

      for (const bIndex of edges[aIndex]) {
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
      matchedA[aIndex] = bIndex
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
    // until the stack overflows
    let seenWithA = seen.get(a)
    if (seenWithA !== void 0 && seenWithA.has(b)) {
      return true
    }
    if (seenWithA === void 0) {
      seenWithA = new Set()
      seen.set(a, seenWithA)
    }
    seenWithA.add(b)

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

      return matchStructurally(
        remainingA,
        remainingB,
        ([aKey, aValue], [bKey, bValue]) =>
          isDeepEqual(aKey, bKey, copySeen(seen)) &&
          isDeepEqual(aValue, bValue, copySeen(seen))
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

      return matchStructurally(remainingA, remainingB, (aValue, bValue) =>
        isDeepEqual(aValue, bValue, copySeen(seen))
      )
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
      if (!isDeepEqual(a[key], b[key], seen)) return false
    }

    return true
  }

  // true if both NaN, false otherwise
  // oxlint-disable-next-line no-self-compare
  return a !== a && b !== b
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
