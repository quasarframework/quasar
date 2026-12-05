import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import frameDebounce from './frame-debounce.js'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.restoreAllMocks()
})

describe('[frameDebounce API]', () => {
  describe('[Functions]', () => {
    describe('[(function)default]', () => {
      test('has correct return value', () => {
        const fn = frameDebounce(() => {})

        expect(fn).toBeTypeOf('function')

        expect(fn.cancel).toBeTypeOf('function')
      })

      test('should debounce with fast timeout', () => {
        const callback = vi.fn()
        const fn = frameDebounce(callback)

        setTimeout(fn, 1)
        setTimeout(fn, 5)
        setTimeout(fn, 10)
        setTimeout(fn, 11)

        vi.advanceTimersByTime(17)

        expect(callback).toHaveBeenCalledTimes(1)
      })

      test('should not execute prior to timeout', () => {
        const callback = vi.fn()
        const fn = frameDebounce(callback)

        setTimeout(fn, 1)
        setTimeout(fn, 5)

        vi.advanceTimersByTime(7)
        expect(callback).not.toHaveBeenCalled()

        vi.advanceTimersByTime(100)
        expect(callback).toHaveBeenCalledTimes(1)
      })

      test('should cancel frame debounced function', () => {
        const callback = vi.fn()
        const fn = frameDebounce(callback)

        fn()
        fn()
        fn.cancel()
        vi.advanceTimersByTime(100)

        expect(callback).not.toHaveBeenCalled()
      })

      test('should execute with correct args when called again from within timeout', () => {
        const callback = vi.fn()
        const fn = frameDebounce(callback)

        fn(1)
        setTimeout(() => fn(1, 2, '3'), 1)
        vi.advanceTimersByTime(170)

        expect(callback).toHaveBeenCalledWith(1, 2, '3')
      })

      test('repeated rapid calls', () => {
        const callback = vi.fn()
        const fn = frameDebounce(callback)

        fn()
        fn()
        fn()
        fn()
        fn()

        vi.advanceTimersByTime(100)

        expect(callback).toHaveBeenCalledTimes(1)
      })

      test('schedules a call made by the callback on the following frame', () => {
        const firstContext = { name: 'first' }
        const nextContext = { name: 'next' }
        const callback = vi.fn(value => {
          if (value === 'first') {
            fn.call(nextContext, 'next')
          }
        })
        const fn = frameDebounce(callback)

        fn.call(firstContext, 'first')
        vi.advanceTimersByTime(17)

        expect(callback).toHaveBeenCalledExactlyOnceWith('first')
        expect(callback.mock.contexts[0]).toBe(firstContext)

        vi.advanceTimersByTime(17)

        expect(callback).toHaveBeenCalledTimes(2)
        expect(callback).toHaveBeenLastCalledWith('next')
        expect(callback.mock.contexts[1]).toBe(nextContext)
      })

      test('can schedule another call after the callback throws', () => {
        const callback = vi
          .fn()
          .mockImplementationOnce(() => {
            throw new Error('Callback failed')
          })
          .mockImplementation(() => {})
        const fn = frameDebounce(callback)

        fn('first')
        expect(() => vi.advanceTimersByTime(17)).toThrow('Callback failed')

        fn('next')
        vi.advanceTimersByTime(17)

        expect(callback).toHaveBeenCalledTimes(2)
        expect(callback).toHaveBeenLastCalledWith('next')
      })

      test('multiple independent instances', () => {
        const callback1 = vi.fn()
        const callback2 = vi.fn()
        const fn1 = frameDebounce(callback1)
        const fn2 = frameDebounce(callback2)

        fn1()
        fn1()

        fn2()
        fn2()
        fn2()

        vi.advanceTimersByTime(100)

        expect(callback1).toHaveBeenCalledTimes(1)
        expect(callback2).toHaveBeenCalledTimes(1)
      })

      test('no calls made', () => {
        const callback = vi.fn()
        frameDebounce(callback)

        vi.runAllTimers()

        expect(callback).not.toHaveBeenCalled()
      })
    })
  })
})
