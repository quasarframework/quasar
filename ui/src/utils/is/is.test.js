import { describe, expect, test } from 'vitest'

import is from './is.js'

describe('[is API]', () => {
  describe('[Functions]', () => {
    describe('[(function)deepEqual]', () => {
      test.each([
        ['Number', 5, 5],
        ['String', 'a', 'a'],
        ['Boolean', true, true],
        ['Null', null, null],
        ['Undefined', void 0, void 0],
        ['NaN', Number.NaN, Number.NaN],
        ['Infinity', Infinity, Infinity],
        ['Date', new Date(150), new Date(150)],
        ['RegExp', /./, /./],
        ['ArrayBuffer', Uint8Array.of(1).buffer, Uint8Array.of(1).buffer],
        ['Uint8Array', Uint8Array.of(1, 2), Uint8Array.of(1, 2)],
        [
          'object with a buffer property',
          { buffer: new ArrayBuffer(2) },
          { buffer: new ArrayBuffer(2) }
        ],
        [
          'DataView',
          new DataView(Uint8Array.of(0, 1, 0).buffer, 1, 1),
          new DataView(Uint8Array.of(2, 1, 2).buffer, 1, 1)
        ],
        ['Array', [1, 2, 3], [1, 2, 3]],
        [
          'Map',
          new Map([
            [1, 'one'],
            [2, 'two']
          ]),
          new Map([
            [1, 'one'],
            [2, 'two']
          ])
        ],
        [
          'Deep Map',
          new Map([
            [1, { a: { b: { c: { d: 5 } } } }],
            [2, 'two']
          ]),
          new Map([
            [1, { a: { b: { c: { d: 5 } } } }],
            [2, 'two']
          ])
        ],
        [
          'Map with object keys',
          new Map([[{ id: 1 }, 'one']]),
          new Map([[{ id: 1 }, 'one']])
        ],
        ['Object', { a: true, b: false }, { a: true, b: false }],
        [
          'Deep object',
          { a: { b: { c: { d: 5 } } } },
          { a: { b: { c: { d: 5 } } } }
        ],
        ['Array', [1, 2, 3], [1, 2, 3]],
        [
          'Deep array',
          [1, { a: true, b: { c: 1 } }],
          [1, { a: true, b: { c: 1 } }]
        ],
        ['Set', new Set([1, 2, 3]), new Set([1, 2, 3])],
        ['Set with objects', new Set([{ id: 1 }]), new Set([{ id: 1 }])]
      ])('deepEqual(%s) matching', (_, a, b) => {
        expect(is.deepEqual(a, b)).toBe(true)
      })

      test('distinguishes Maps and Sets by object key/element content', () => {
        expect(
          is.deepEqual(
            new Map([[{ id: 1 }, 'one']]),
            new Map([[{ id: 1 }, 'two']])
          )
        ).toBe(false)
        expect(
          is.deepEqual(
            new Map([[{ id: 1 }, 'one']]),
            new Map([[{ id: 2 }, 'one']])
          )
        ).toBe(false)

        // structurally equal keys are matched with their own values
        expect(
          is.deepEqual(
            new Map([
              [{ id: 1 }, 'a'],
              [{ id: 1 }, 'b']
            ]),
            new Map([
              [{ id: 1 }, 'b'],
              [{ id: 1 }, 'a']
            ])
          )
        ).toBe(true)
        expect(is.deepEqual(new Set([{ id: 1 }]), new Set([{ id: 2 }]))).toBe(
          false
        )
      })

      test('handles self-keyed Maps and self-containing Sets', () => {
        const aMap = new Map()
        aMap.set(aMap, 1)
        const bMap = new Map()
        bMap.set(bMap, 1)
        const cMap = new Map()
        cMap.set(cMap, 2)

        expect(is.deepEqual(aMap, bMap)).toBe(true)
        expect(is.deepEqual(aMap, cMap)).toBe(false)

        const aSet = new Set()
        aSet.add(aSet)
        const bSet = new Set()
        bSet.add(bSet)

        expect(is.deepEqual(aSet, bSet)).toBe(true)
      })

      test('matches many structurally equal objects without backtracking', () => {
        const aSet = new Set(Array.from({ length: 14 }, () => ({})))
        const bSet = new Set([
          ...Array.from({ length: 13 }, () => ({})),
          { x: 1 }
        ])

        expect(is.deepEqual(aSet, bSet)).toBe(false)
      })

      test('handles large Sets differing only in the last element', () => {
        const shared = Array.from({ length: 5000 }, (_, i) => ({ i }))
        const aSet = new Set([...shared, { i: -1 }])
        const bSet = new Set([...shared, { i: -2 }])

        expect(is.deepEqual(aSet, bSet)).toBe(false)
        expect(is.deepEqual(aSet, new Set([...shared, { i: -1 }]))).toBe(true)
      })

      test('treats two invalid Dates as equal', () => {
        expect(is.deepEqual(new Date(Number.NaN), new Date('invalid'))).toBe(
          true
        )
        expect(
          is.deepEqual(
            new Map([[new Date(Number.NaN), 1]]),
            new Map([[new Date('invalid'), 1]])
          )
        ).toBe(true)
        expect(is.deepEqual(new Date(Number.NaN), new Date(0))).toBe(false)
      })

      test('rejects large Sets and Maps with disjoint primitive entries', () => {
        const aSet = new Set(Array.from({ length: 10000 }, (_, i) => i))
        const bSet = new Set(Array.from({ length: 10000 }, (_, i) => i + 10000))
        expect(is.deepEqual(aSet, bSet)).toBe(false)

        const aMap = new Map(
          Array.from({ length: 10000 }, (_, i) => [i, i])
        )
        const bMap = new Map(
          Array.from({ length: 10000 }, (_, i) => [i + 10000, i])
        )
        expect(is.deepEqual(aMap, bMap)).toBe(false)
      })

      test('rematches identical Set elements when conversion is non-transitive', () => {
        const plain = { n: 1 }
        const left = Object.assign(Object.create({ valueOf: () => 1 }), {
          n: 1
        })
        const right = Object.assign(Object.create({ valueOf: () => 2 }), {
          n: 1
        })

        // plain compares equal to either, left and right do not compare
        // equal to each other, so plain must not be consumed identically
        expect(
          is.deepEqual(new Set([plain, left]), new Set([plain, right]))
        ).toBe(true)
      })

      test('rematches identical Map keys when conversion is non-transitive', () => {
        const plain = { n: 1 }
        const left = Object.assign(Object.create({ valueOf: () => 1 }), {
          n: 1
        })
        const right = Object.assign(Object.create({ valueOf: () => 2 }), {
          n: 1
        })

        expect(
          is.deepEqual(
            new Map([
              [plain, 1],
              [left, 1]
            ]),
            new Map([
              [plain, 1],
              [right, 1]
            ])
          )
        ).toBe(true)
      })

      test('rematch scan follows equality traversal rules', () => {
        const plain = { n: 1 }
        const left = Object.assign(Object.create({ valueOf: () => 1 }), {
          n: 1
        })
        const right = Object.assign(Object.create({ valueOf: () => 2 }), {
          n: 1
        })
        // conversion hidden behind a non-enumerable array index is
        // still seen, because array equality compares indexes
        const wrap = value => {
          const arr = []
          Object.defineProperty(arr, '0', { value })
          arr.length = 1
          return arr
        }
        const sharedPlain = wrap(plain)
        expect(
          is.deepEqual(
            new Set([sharedPlain, wrap(left)]),
            new Set([sharedPlain, wrap(right)])
          )
        ).toBe(true)

        // extra array properties are not read: array equality
        // ignores them, so a throwing getter there must not throw
        const shared = []
        Object.defineProperty(shared, 'unused', {
          enumerable: true,
          get() {
            throw new Error('must not be read')
          }
        })
        expect(
          is.deepEqual(
            new Set([shared, { id: 1 }]),
            new Set([shared, { id: 2 }])
          )
        ).toBe(false)
        expect(
          is.deepEqual(
            new Map([
              [shared, 1],
              [{ id: 1 }, 1]
            ]),
            new Map([
              [shared, 1],
              [{ id: 2 }, 1]
            ])
          )
        ).toBe(false)
      })

      test('rematch scan does not overflow on a deep shared chain', () => {
        const deep = {}
        let current = deep
        for (let i = 0; i < 20000; i++) {
          current.next = {}
          current = current.next
        }

        expect(
          is.deepEqual(new Set([deep, { id: 1 }]), new Set([deep, { id: 2 }]))
        ).toBe(false)
      })

      test('ordinary-object equality is symmetric with inherited keys', () => {
        const a = { x: 1 }
        const b = Object.assign(Object.create({ x: 1 }), { z: 5 })

        expect(is.deepEqual(a, b)).toBe(false)
        expect(is.deepEqual(b, a)).toBe(false)
        expect(is.deepEqual(new Set([a]), new Set([b]))).toBe(false)
        expect(is.deepEqual(new Set([b]), new Set([a]))).toBe(false)
      })

      test('Date with a custom valueOf uses the conversion check', () => {
        const custom = Object.assign(new Date(0), { valueOf: () => 1 })

        expect(is.deepEqual(custom, new Date(0))).toBe(false)
        expect(is.deepEqual(new Date(0), custom)).toBe(false)
        expect(is.deepEqual(new Date(0), new Date(0))).toBe(true)
      })

      test('rejects partially overlapping Sets with disjoint remainders', () => {
        const shared = Array.from({ length: 5000 }, (_, i) => ({ i }))
        const aSet = new Set([
          ...shared,
          ...Array.from({ length: 5000 }, (_, i) => ({ i: 10000 + i }))
        ])
        const bSet = new Set([
          ...shared,
          ...Array.from({ length: 5000 }, (_, i) => ({ i: 20000 + i }))
        ])

        expect(is.deepEqual(aSet, bSet)).toBe(false)
      })

      test.each([
        ['5, 6', 5, 6],
        ['5, str(5)', 5, '5'],
        ['5, null', 5, null],
        ['5, undefined', 5, void 0],
        ['5, NaN', 5, Number.NaN],
        ['5, Infinity', 5, Infinity],
        ['5, {}', 5, {}],
        ['5, []', 5, []],
        ['5, Date', 5, new Date()],
        ['5, /./', 5, /./],
        ['5, Map()', 5, new Map([[5, 'five']])],
        ['5, Set()', 5, new Set([5])],
        ['5, Fn', 5, () => 5]
      ])('deepEqual(%s)', (_, a, b) => {
        expect(is.deepEqual(a, b)).toBe(false)
      })

      test.each([
        ['ArrayBuffer', Uint8Array.of(1).buffer, Uint8Array.of(2).buffer],
        ['ArrayBuffer (length)', new ArrayBuffer(1), new ArrayBuffer(2)],
        [
          'DataView',
          new DataView(Uint8Array.of(1).buffer),
          new DataView(Uint8Array.of(2).buffer)
        ],
        [
          'DataView (length)',
          new DataView(new ArrayBuffer(2), 0, 1),
          new DataView(new ArrayBuffer(2), 0, 2)
        ],
        ['Uint8Array', Uint8Array.of(1), Uint8Array.of(2)],
        [
          'object with a buffer property',
          { buffer: Uint8Array.of(1).buffer },
          { buffer: Uint8Array.of(2).buffer }
        ]
      ])('distinguishes %s instances by content', (_, a, b) => {
        expect(is.deepEqual(a, b)).toBe(false)
      })

      test('handles objects without Object.prototype', () => {
        const a = Object.assign(Object.create(null), { value: 1 })
        const b = Object.assign(Object.create(null), { value: 1 })
        const c = Object.assign(Object.create(null), { value: 2 })

        expect(is.deepEqual(a, b)).toBe(true)
        expect(is.deepEqual(a, c)).toBe(false)
      })

      test.each(['valueOf', 'toString'])(
        'uses %s only when both objects override it',
        method => {
          const a = { value: 1 }
          const b = Object.assign(Object.create({ [method]: () => 'custom' }), {
            value: 1
          })

          expect(is.deepEqual(a, b)).toBe(true)
          expect(is.deepEqual(b, a)).toBe(true)
        }
      )

      test.each(['valueOf', 'toString'])(
        'compares a non-callable %s as a regular key',
        method => {
          const a = { [method]: 42, value: 1 }
          const b = { [method]: 42, value: 1 }
          const c = { [method]: 43, value: 1 }

          expect(is.deepEqual(a, b)).toBe(true)
          expect(is.deepEqual(a, c)).toBe(false)
        }
      )
    })

    describe('[(function)object]', () => {
      test.each([
        ['{}', {}, true],
        ['{ a: true }', { a: true }, true],
        ['[]', [], false],
        ['5', 5, false],
        ['null', null, false],
        ['undefined', void 0, false],
        ['NaN', Number.NaN, false],
        ['Infinity', Infinity, false],
        ['Symbol()', Symbol('q'), false]
      ])('has correct return value for %s', (_, value, expected) => {
        expect(is.object(value)).toBe(expected)
      })
    })

    describe('[(function)date]', () => {
      test.each([
        ['new Date()', new Date(), true],
        ['Date.now()', Date.now(), false],
        ['5', 5, false],
        ['{}', {}, false],
        ['null', null, false],
        ['undefined', void 0, false],
        ['NaN', Number.NaN, false],
        ['Infinity', Infinity, false],
        ['Symbol()', Symbol('q'), false]
      ])('has correct return value for %s', (_, value, expected) => {
        expect(is.date(value)).toBe(expected)
      })
    })

    describe('[(function)regexp]', () => {
      test.each([
        ['/./', /./, true],
        ['new RegExp()', new RegExp(), true],
        // oxlint-disable-next-line unicorn/new-for-builtins
        ['RegExp()', RegExp(), true],
        ['5', 5, false],
        ['{}', {}, false],
        ['null', null, false],
        ['undefined', void 0, false],
        ['NaN', Number.NaN, false],
        ['Infinity', Infinity, false],
        ['Symbol()', Symbol('q'), false]
      ])('has correct return value for %s', (_, value, expected) => {
        expect(is.regexp(value)).toBe(expected)
      })
    })

    describe('[(function)number]', () => {
      test.each([
        ['5', 5, true],
        ['5.5', 5.5, true],
        ['NaN', Number.NaN, false],
        ['Infinity', Infinity, false],
        ['Symbol()', Symbol('q'), false],
        ['{}', {}, false],
        ['null', null, false],
        ['undefined', void 0, false]
      ])('has correct return value for %s', (_, value, expected) => {
        expect(is.number(value)).toBe(expected)
      })
    })
  })
})
