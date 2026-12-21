import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import exportFile from './export-file.js'

let createObjectURL, revokeObjectURL, clickSpy, lastLink

beforeEach(() => {
  vi.useFakeTimers()

  // observe the real Object URL methods (the calls go through,
  // so a genuine blob: URL gets created and later revoked)
  createObjectURL = vi.spyOn(window.URL, 'createObjectURL')
  revokeObjectURL = vi.spyOn(window.URL, 'revokeObjectURL')

  lastLink = void 0
  // a real click would start an actual browser download,
  // so the activation is intercepted instead
  clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(function onClick() {
      captureLink(this)
    })
})

// captures the temporary node while it is still in the document
function captureLink(el) {
  lastLink = {
    el,
    connected: el.isConnected,
    href: el.getAttribute('href'),
    download: el.getAttribute('download'),
    target: el.getAttribute('target'),
    classList: [...el.classList],
    position: el.style.position
  }
}

afterEach(() => {
  // flush the delayed revoke so every created blob: URL gets released
  vi.runOnlyPendingTimers()
  vi.useRealTimers()

  vi.restoreAllMocks()
})

function getBlob() {
  return createObjectURL.mock.calls.at(-1)[0]
}

function getObjectUrl() {
  return createObjectURL.mock.results[0].value
}

describe('[exportFile API]', () => {
  describe('[Functions]', () => {
    describe('[(function)default]', () => {
      test('returns true and triggers a download', () => {
        expect(exportFile('my-file.txt', 'some data')).toBe(true)

        expect(clickSpy).toHaveBeenCalledTimes(1)
        expect(lastLink.connected).toBe(true)
        expect(lastLink.href).toMatch(/^blob:/)
        expect(lastLink.href).toBe(getObjectUrl())
        expect(lastLink.download).toBe('my-file.txt')
      })

      test('hides the temporary node while it is in the document', () => {
        exportFile('my-file.txt', 'some data')

        expect(lastLink.classList).toContain('hidden')
        expect(lastLink.position).toBe('fixed')
      })

      test('removes the temporary node and revokes the Object URL', () => {
        exportFile('my-file.txt', 'some data')

        expect(lastLink.el.isConnected).toBe(false)
        expect(revokeObjectURL).not.toHaveBeenCalled()

        // the revoke is delayed on purpose (iOS)
        vi.runOnlyPendingTimers()
        expect(revokeObjectURL).toHaveBeenCalledWith(getObjectUrl())
      })

      test('defaults to a binary mime type', () => {
        exportFile('my-file.bin', 'some data')

        expect(getBlob().type).toBe('application/octet-stream')
      })

      test('accepts the mime type as a string', () => {
        exportFile('my-file.txt', 'some data', 'text/plain')

        expect(getBlob().type).toBe('text/plain')
      })

      test('accepts the mime type through the options object', () => {
        exportFile('my-file.json', '{}', { mimeType: 'application/json' })

        expect(getBlob().type).toBe('application/json')
      })

      test('writes the raw data as-is', async () => {
        exportFile('my-file.txt', 'some data')

        await expect(getBlob().text()).resolves.toBe('some data')
      })

      test('prepends the byte order mark', () => {
        exportFile('my-file.csv', 'a,b', { byteOrderMark: '\uFEFF' })

        // Blob#text() strips a leading BOM when decoding, so compare the
        // byte length instead: the UTF-8 BOM takes up 3 extra bytes
        expect(getBlob().size).toBe(6)
      })

      test('does not prepend anything when no byte order mark is supplied', () => {
        exportFile('my-file.csv', 'a,b')

        expect(getBlob().size).toBe(3)
      })

      test('writes String data as UTF-8, whatever the deprecated encoding', async () => {
        const getBytes = async () => [
          ...new Uint8Array(await getBlob().arrayBuffer())
        ]

        exportFile('my-file.txt', 'héllo')
        const bytes = await getBytes()

        // the accented char takes 2 bytes
        expect(bytes).toStrictEqual([...new TextEncoder().encode('héllo')])

        exportFile('my-file.txt', 'héllo', { encoding: 'windows-1252' })
        await expect(getBytes()).resolves.toStrictEqual(bytes)
      })

      test('leaves binary data untouched when the deprecated encoding is supplied', async () => {
        const rawData = new Uint8Array([0, 255, 128, 10])

        exportFile('my-file.bin', rawData.buffer, { encoding: 'utf8' })
        expect([
          ...new Uint8Array(await getBlob().arrayBuffer())
        ]).toStrictEqual([...rawData])

        exportFile('my-file.bin', new Blob([rawData]), { encoding: 'utf8' })
        expect([
          ...new Uint8Array(await getBlob().arrayBuffer())
        ]).toStrictEqual([...rawData])
      })

      test('accepts a Blob as raw data', async () => {
        exportFile('my-file.txt', new Blob(['some data']))

        await expect(getBlob().text()).resolves.toBe('some data')
      })

      test('returns the error and still cleans up when the download fails', () => {
        const err = new Error('nope')
        clickSpy.mockImplementation(function onClick() {
          captureLink(this)
          throw err
        })

        expect(exportFile('my-file.txt', 'some data')).toBe(err)

        expect(lastLink.el.isConnected).toBe(false)
        vi.runOnlyPendingTimers()
        expect(revokeObjectURL).toHaveBeenCalledWith(getObjectUrl())
      })
    })
  })
})
