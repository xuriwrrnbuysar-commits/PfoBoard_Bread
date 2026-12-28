import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  categoryLabel,
  creatorPortfolioCount,
  findMockCreator,
  findMockPortfolio,
  mockCategories,
  mockCreatorList,
  mockCreators,
  mockPortfolioList,
  mockPortfolios,
  mockReviews,
} from '#shared/mock'

describe('mock data integrity', () => {
  it('has unique categories including the all category', () => {
    const ids = mockCategories.map((category) => category.id)

    expect(new Set(ids).size).toBe(ids.length)
    expect(ids[0]).toBe('all')
    expect(categoryLabel('branding')).toBe('ออกแบบโลโก้และแบรนด์')
    expect(categoryLabel('missing')).toBe('บริการสร้างสรรค์')
  })

  it('has unique creators with valid ratings and review data', () => {
    const usernames = mockCreators.map((creator) => creator.username)
    expect(new Set(usernames).size).toBe(usernames.length)

    for (const creator of mockCreators) {
      expect(creator.rating).toBeGreaterThanOrEqual(0)
      expect(creator.rating).toBeLessThanOrEqual(5)
      expect(creator.completedJobs).toBeGreaterThanOrEqual(0)
      const reviewIds = creator.reviews.map((review) => review.id)
      expect(new Set(reviewIds).size).toBe(reviewIds.length)
      for (const review of creator.reviews) {
        expect(review.rating).toBeGreaterThanOrEqual(1)
        expect(review.rating).toBeLessThanOrEqual(5)
        expect(review.text.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('has portfolios that reference existing creators and categories', () => {
    const ids = mockPortfolios.map((portfolio) => portfolio.id)
    expect(new Set(ids).size).toBe(ids.length)

    const categoryIds = new Set(mockCategories.map((category) => category.id))
    const creatorUsernames = new Set(mockCreators.map((creator) => creator.username))

    for (const portfolio of mockPortfolios) {
      expect(categoryIds.has(portfolio.category)).toBe(true)
      expect(creatorUsernames.has(portfolio.creatorUsername)).toBe(true)
      expect(portfolio.startingPrice).toBeGreaterThan(0)
      expect(portfolio.images.length).toBeGreaterThan(0)
      expect(portfolio.tags.trim().length).toBeGreaterThan(0)
    }
  })

  it('references local artwork files that exist in public/', () => {
    const paths = new Set<string>()
    for (const category of mockCategories) paths.add(category.image)
    for (const creator of mockCreators) {
      for (const review of creator.reviews) void review
      if (creator.coverImage) paths.add(creator.coverImage)
    }
    for (const portfolio of mockPortfolios) {
      paths.add(portfolio.coverImage)
      for (const image of portfolio.images) paths.add(image)
    }

    for (const imagePath of paths) {
      expect(imagePath.startsWith('/')).toBe(true)
      expect(existsSync(join(process.cwd(), 'public', imagePath))).toBe(true)
    }
  })
})

describe('mock data queries', () => {
  it('finds creators, portfolios and reviews by key', () => {
    const creator = mockCreators[0]!
    const portfolio = mockPortfolios[0]!

    expect(findMockCreator(creator.username)?.name).toBe(creator.name)
    expect(findMockCreator('missing')).toBeNull()
    expect(findMockPortfolio(portfolio.id)?.title).toBe(portfolio.title)
    expect(findMockPortfolio('missing')).toBeNull()
    expect(mockReviews(creator.username)).toEqual(creator.reviews)
    expect(mockReviews('missing')).toEqual([])
  })

  it('filters portfolios by category, price, availability and search text', () => {
    const available = mockPortfolioList({ available: true, limit: 100 })
    expect(available.length).toBeGreaterThan(0)
    expect(available.every((item) => item.status === 'available')).toBe(true)

    const first = mockPortfolios[0]!
    const byCategory = mockPortfolioList({ category: first.category, limit: 100 })
    expect(byCategory.length).toBeGreaterThan(0)
    expect(byCategory.every((item) => item.category === first.category)).toBe(true)

    const bounded = mockPortfolioList({
      minPrice: first.startingPrice,
      maxPrice: first.startingPrice,
      limit: 100,
    })
    expect(bounded.every((item) => item.id === first.id || mockPortfolios.find((p) => p.id === item.id)?.startingPrice === first.startingPrice)).toBe(true)

    const byTitle = mockPortfolioList({ q: first.title, limit: 100 })
    expect(byTitle.some((item) => item.id === first.id)).toBe(true)

    const limited = mockPortfolioList({ limit: 2 })
    expect(limited).toHaveLength(2)
    expect(limited[0]!.likes).toBeGreaterThanOrEqual(limited[1]!.likes)
  })

  it('filters and sorts creators, and counts their portfolios', () => {
    const available = mockCreatorList({ available: true, limit: 100 })
    expect(available.every((creator) => creator.available)).toBe(true)
    expect(available).toHaveLength(available.filter((creator) => creator.available).length)
    for (let index = 1; index < available.length; index += 1) {
      expect(available[index - 1]!.rating).toBeGreaterThanOrEqual(available[index]!.rating)
    }

    const target = mockCreators[0]!
    const found = mockCreatorList({ q: target.username })
    expect(found).toHaveLength(1)
    expect(found[0]?.portfolioCount).toBe(creatorPortfolioCount(target.username))
    expect(mockCreatorList({ q: 'zzz-no-match-zzz' })).toEqual([])
  })
})
