import assert from 'node:assert'
import { describe, test } from 'vitest'
import validateData from '../../src/server/router/validate-data.js'

describe('validateData', () => {
  test('should throw an error if data contains /', () => {
    assert.throws(() => validateData({ 'a/b': [] }), /found \//)
  })

  test('should throw an error if data is an array', () => {
    assert.throws(() => validateData([]), /Data must be an object. Found array/)
  })

  test("shouldn't throw an error", () => {
    assert.doesNotThrow(() => validateData({ a: [] }))
  })
})
