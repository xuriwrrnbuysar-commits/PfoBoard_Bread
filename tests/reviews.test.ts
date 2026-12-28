import { describe, expect, it } from 'vitest'
import {
  averageRating,
  formatOrderReviewText,
  parseReviewTags,
  roundRating,
} from '../server/utils/reviews'

describe('rating helpers', () => {
  it('rounds ratings to one decimal place', () => {
    expect(roundRating(4.24)).toBe(4.2)
    expect(roundRating(4.25)).toBe(4.3)
    expect(roundRating(5)).toBe(5)
  })

  it('averages ratings and returns 0 for an empty list', () => {
    expect(averageRating([])).toBe(0)
    expect(averageRating([5])).toBe(5)
    expect(averageRating([5, 4, 4])).toBe(4.3)
    expect(averageRating([5, 4])).toBe(4.5)
  })
})

describe('parseReviewTags', () => {
  it('keeps only non-empty string tags from a JSON array', () => {
    expect(parseReviewTags('["รวดเร็ว", "", "  ", 3, "คุ้มค่า"]')).toEqual(['รวดเร็ว', 'คุ้มค่า'])
  })

  it('returns an empty array for invalid or non-array JSON', () => {
    expect(parseReviewTags('not-json')).toEqual([])
    expect(parseReviewTags('{"tag":"x"}')).toEqual([])
    expect(parseReviewTags('')).toEqual([])
  })
})

describe('formatOrderReviewText', () => {
  it('uses the trimmed comment when provided', () => {
    expect(formatOrderReviewText('  งานสวยมาก  ', '["รวดเร็ว"]')).toBe('งานสวยมาก')
  })

  it('falls back to praise tags when the comment is empty', () => {
    expect(formatOrderReviewText('   ', '["รวดเร็ว","คุ้มค่า"]')).toBe(
      'จุดเด่นที่ประทับใจ: รวดเร็ว • คุ้มค่า',
    )
  })

  it('falls back to the default Thai text when neither comment nor tags exist', () => {
    expect(formatOrderReviewText('', '[]')).toBe('ผู้ว่าจ้างให้คะแนนงานนี้โดยไม่ระบุความคิดเห็น')
    expect(formatOrderReviewText('', 'invalid')).toBe('ผู้ว่าจ้างให้คะแนนงานนี้โดยไม่ระบุความคิดเห็น')
  })
})
