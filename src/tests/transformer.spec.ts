import { describe, expect, it } from 'vitest'

import { fitWithinRightEdge, offsetToPx } from '~/utils/transformer'

describe('offsetToPx', () => {
  it('should pass numbers through', () => {
    expect(offsetToPx(12, 100)).toBe(12)
  })

  it('should parse px values', () => {
    expect(offsetToPx('-20px', 100)).toBe(-20)
  })

  it('should resolve percentages against the base', () => {
    expect(offsetToPx('50%', 35)).toBe(17.5)
  })

  it('should return undefined for values it cannot resolve', () => {
    expect(offsetToPx('calc(1px + 1%)', 100)).toBeUndefined()
    expect(offsetToPx('', 100)).toBeUndefined()
  })
})

describe('fitWithinRightEdge', () => {
  it('should keep an offset that stays inside the boundary', () => {
    // the target ends at 1240 - 172.5 + 380 = 1447.5, before the boundary at 1450
    expect(fitWithinRightEdge(-172.5, 380, 1240, 1450)).toBe(-172.5)
  })

  it('should move the target left when it would cross the right edge', () => {
    // the target has to end at 1300 instead of 1447.5
    expect(fitWithinRightEdge(-172.5, 380, 1240, 1300)).toBe(-320)
  })
})
