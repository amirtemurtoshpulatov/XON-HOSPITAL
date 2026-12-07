import { ValidationError, type CollectionConfig } from 'payload'

import { canEditContent } from '../access/roles'
import { priceCategories } from '@/lib/xonPrices'

export const Prices: CollectionConfig = {
  slug: 'prices',
  labels: { singular: 'Цена', plural: 'Цены и программы' },
  admin: { group: 'Клиника', useAsTitle: 'title', defaultColumns: ['title', 'category', 'price', 'active'], description: 'Единый прайс для страницы «Цены», направлений и карточек врачей. Неактивные позиции посетителям не видны.' },
  access: { create: canEditContent, delete: canEditContent, read: ({ req }) => req.user ? true : { active: { equals: true } }, update: canEditContent },
  hooks: { beforeValidate: [({ data, originalDoc }) => {
    const minimum = data?.price === undefined ? originalDoc?.price : data.price
    const maximum = data?.maxPrice === undefined ? originalDoc?.maxPrice : data.maxPrice
    if (typeof minimum === 'number' && typeof maximum === 'number' && maximum < minimum) throw new ValidationError({ errors: [{ path: 'maxPrice', message: 'Максимальная стоимость не может быть меньше основной.' }] })
    return data
  }] },
  fields: [
    { name: 'title', label: 'Название', type: 'text', required: true, localized: true },
    { name: 'description', label: 'Описание', type: 'textarea', localized: true },
    { name: 'category', label: 'Раздел прайса', type: 'select', defaultValue: 'other', options: Object.entries(priceCategories).map(([value, labels]) => ({ value, label: labels[0] })) },
    { name: 'subgroup', label: 'Подраздел', type: 'text', localized: true },
    { name: 'price', label: 'Стоимость', type: 'number', min: 0 },
    { name: 'maxPrice', label: 'Максимальная стоимость (для диапазона)', type: 'number', min: 0 },
    { name: 'priceLabel', label: 'Подпись вместо точной цены', type: 'text', localized: true },
    { name: 'currency', label: 'Валюта', type: 'select', defaultValue: 'UZS', options: ['UZS', 'USD'] },
    { name: 'service', label: 'Направление', type: 'relationship', relationTo: 'services' },
    { name: 'doctors', label: 'Показывать в карточках врачей', type: 'relationship', relationTo: 'doctors', hasMany: true },
    { name: 'active', label: 'Показывать на сайте', type: 'checkbox', defaultValue: true },
    { name: 'sortOrder', label: 'Порядок', type: 'number', defaultValue: 100 },
    { name: 'importKey', label: 'Ключ импорта', type: 'text', unique: true, admin: { position: 'sidebar', readOnly: true } },
    { name: 'sourceNote', label: 'Источник и уточнения (не публикуются)', type: 'textarea', access: { read: ({ req }) => Boolean(req.user) }, admin: { position: 'sidebar' } },
  ],
}
