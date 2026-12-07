import { afterEach, describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { XonPriceCatalog } from '@/components/XonPriceCatalog'
import { formatPrice, type PriceView } from '@/lib/xonPrices'
import { priceData20261207 } from '@/scripts/priceData20261207'

vi.mock('next/link', () => ({ default: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => createElement('a', props, children) }))
afterEach(cleanup)
const items: PriceView[] = [
  { id: 1, title: 'Щитовидная железа', category: 'ultrasound', categoryLabel: 'УЗИ', amount: '150 000 сум', doctors: [{ id: 1, name: 'Тестовый врач', href: '/ru/doctors/test' }] },
  { id: 2, title: 'ЭКГ взрослым', category: 'ecg', categoryLabel: 'ЭКГ', amount: '80 000 сум', doctors: [] },
  { id: 3, title: 'Общий анализ крови', category: 'laboratory', categoryLabel: 'Лаборатория', amount: '50 000 сум', subgroup: 'Гематология', doctors: [] },
]
describe('Price catalogue', () => {
  it('combines service search, category and physician filters and can reset an empty result', () => {
    const ui = render(createElement(XonPriceCatalog, { locale: 'ru', items }))
    fireEvent.change(ui.getByRole('searchbox'), { target: { value: 'ЩИТОВИДНАЯ' } })
    expect(ui.getByText('Щитовидная железа')).toBeTruthy()
    expect(ui.queryByText('ЭКГ взрослым')).toBeNull()
    fireEvent.click(ui.getByRole('button', { name: 'ЭКГ' }))
    expect(ui.getByText('По вашему запросу ничего не найдено.')).toBeTruthy()
    fireEvent.click(ui.getByRole('button', { name: 'Сбросить фильтры' }))
    expect(ui.getByText('ЭКГ взрослым')).toBeTruthy()
    fireEvent.change(ui.getByRole('combobox'), { target: { value: '1' } })
    expect(ui.getByText('Щитовидная железа')).toBeTruthy()
    expect(ui.queryByText('Общий анализ крови')).toBeNull()
  })
  it('formats exact, zero and range prices without pretending a range is one fixed tariff', () => {
    expect(formatPrice('ru', { price: 0, currency: 'UZS' })).toBe('0 сум')
    expect(formatPrice('ru', { price: 500000, maxPrice: 1500000 })).toMatch(/500\s000–1\s500\s000 сум/)
    expect(formatPrice('en', { price: 10000000 })).toBe('10,000,000 UZS')
  })
  it('keeps imported source keys unique, courses correct and unconfirmed/unavailable items inactive', () => {
    expect(new Set(priceData20261207.map((row) => row.key)).size).toBe(priceData20261207.length)
    expect(priceData20261207.find((row) => row.key === 'neurology.cervical-hernia-course')?.price).toBe(10000000)
    expect(priceData20261207.find((row) => row.key === 'gynecology.cervical-biopsy')?.price).toBe(800000)
    expect(priceData20261207.filter((row) => row.price === 9999).every((row) => row.active === false)).toBe(true)
    expect(priceData20261207.filter((row) => ['cardiology','pediatrics','allergy'].includes(row.category)).every((row) => row.active === false)).toBe(true)
  })
})
