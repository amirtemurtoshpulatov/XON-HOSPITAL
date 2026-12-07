import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildConfig, getPayload, type Payload } from 'payload'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Users } from '@/collections/Users'
import { Prices } from '@/collections/Prices'
import type { Price, User } from '@/payload-types'

let payload: Payload, directory: string, active: Price, hidden: Price, editor: User, manager: User
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'xon-price-test-'))
  payload = await getPayload({ key: directory, config: buildConfig({ secret: 'test-only-price-secret', collections: [Users, Prices, { slug: 'services', fields: [{ name: 'title', type: 'text' }] }, { slug: 'doctors', fields: [{ name: 'name', type: 'text' }] }], localization: { locales: ['ru','uz','en','kk','tg'], defaultLocale: 'ru', fallback: false }, db: sqliteAdapter({ client: { url: `file:${directory}/test.db` }, push: true }), typescript: { autoGenerate: false } }) })
  await payload.create({ collection: 'users', data: { email: 'owner@example.invalid', password: 'test-password-only', role: 'owner' } })
  editor = await payload.create({ collection: 'users', data: { email: 'editor@example.invalid', password: 'test-password-only', role: 'editor' } })
  manager = await payload.create({ collection: 'users', data: { email: 'manager@example.invalid', password: 'test-password-only', role: 'manager' } })
  active = await payload.create({ collection: 'prices', locale: 'ru', data: { title: 'Synthetic active price', price: 100, active: true, sourceNote: 'Internal source note', importKey: 'test.active' } })
  hidden = await payload.create({ collection: 'prices', locale: 'ru', data: { title: 'Synthetic unconfirmed price', price: 9999, active: false, importKey: 'test.hidden' } })
}, 60000)
afterAll(async () => { if (payload) await payload.destroy(); if (directory) await rm(directory, { recursive: true, force: true }) })

describe('Published price access', () => {
  it('returns only active prices anonymously and hides source notes', async () => {
    const result = await payload.find({ collection: 'prices', locale: 'ru', overrideAccess: false })
    expect(result.docs.map((row) => row.id)).toEqual([active.id])
    expect(result.docs[0].sourceNote).toBeUndefined()
    await expect(payload.findByID({ collection: 'prices', id: hidden.id, overrideAccess: false })).rejects.toThrow()
    expect((await payload.findByID({ collection: 'prices', id: hidden.id, user: editor, overrideAccess: false })).id).toBe(hidden.id)
  })
  it('lets content editors change prices but denies managers and anonymous writes', async () => {
    expect((await payload.update({ collection: 'prices', id: active.id, user: editor, overrideAccess: false, data: { price: 150 } })).price).toBe(150)
    await expect(payload.update({ collection: 'prices', id: active.id, user: manager, overrideAccess: false, data: { price: 10 } })).rejects.toThrow()
    await expect(payload.update({ collection: 'prices', id: active.id, overrideAccess: false, data: { price: 10 } })).rejects.toThrow()
  })
  it('rejects inverted price ranges and duplicate import keys', async () => {
    await expect(payload.create({ collection: 'prices', data: { title: 'Invalid range', price: 1000, maxPrice: 500 } })).rejects.toThrow()
    await expect(payload.update({ collection: 'prices', id: active.id, data: { maxPrice: 100 } })).rejects.toThrow()
    await expect(payload.create({ collection: 'prices', data: { title: 'Duplicate source', importKey: 'test.active' } })).rejects.toThrow()
  })
})
