import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'
import { localeCodes } from '@/components/XonHome/content'
import { serviceCopy } from '@/lib/xonServices'
import { priceData20261207 } from './priceData20261207'
import type { PriceCategory } from '@/lib/xonPrices'

const serviceForCategory: Partial<Record<PriceCategory, string>> = {
  ultrasound: 'ultrasound', ecg: 'ecg', neurology: 'neurology', procedures: 'procedures',
  gastroenterology: 'gastroenterology', gynecology: 'gynecology', ent: 'ent', laboratory: 'laboratory',
}

async function main() {
  const payload = await getPayload({ config })
  const dryRun = process.env.DRY_RUN === '1'
  for (const [slug, category] of [['ecg','diagnostics'],['procedures','treatment']] as const) {
    const existing = (await payload.find({ collection: 'services', where: { slug: { equals: slug } }, depth: 0, limit: 1 })).docs[0]
    if (existing) continue
    if (dryRun) { payload.logger.info(`New service preview: ${slug}`); continue }
    const ru = serviceCopy('ru', slug)!
    const record = await payload.create({ collection: 'services', locale: 'ru', data: { slug, category, title: ru.title, summary: ru.text, sortOrder: 200, featured: false } })
    for (const locale of localeCodes.filter((item) => item !== 'ru')) {
      const copy = serviceCopy(locale, slug)!
      await payload.update({ collection: 'services', id: record.id, locale, data: { title: copy.title, summary: copy.text } })
    }
  }
  const services = (await payload.find({ collection: 'services', depth: 0, pagination: false })).docs
  const serviceMap = new Map(services.map((service) => [service.slug, service]))
  let created = 0
  let inactive = 0
  let preserved = 0
  for (const [index, item] of priceData20261207.entries()) {
    const existing = (await payload.find({ collection: 'prices', where: { importKey: { equals: item.key } }, depth: 0, limit: 1 })).docs[0]
    if (existing) { preserved++; continue }
    const serviceSlug = serviceForCategory[item.category]
    const service = serviceSlug ? serviceMap.get(serviceSlug) : undefined
    // Ultrasound providers are awaiting names from the owner. Never infer them from the billing screenshot's selected executor.
    const doctors = item.category === 'ultrasound' ? [] : (service?.doctors || []).map((doctor) => typeof doctor === 'object' ? doctor.id : doctor)
    if (!dryRun) {
      if (serviceSlug && !service) throw new Error(`Missing service ${serviceSlug}; refusing incomplete price association`)
      const transactionID = await payload.db.beginTransaction()
      const req = transactionID ? { transactionID } : undefined
      try {
        const record = await payload.create({ collection: 'prices', locale: 'ru', req, data: {
          importKey: item.key, title: item.title[0], description: item.description?.[0], subgroup: item.subgroup?.[0],
          price: item.price, maxPrice: item.maxPrice, currency: 'UZS', category: item.category,
          service: service?.id, doctors, active: false, sortOrder: index + 1,
          sourceNote: `Прайс клиники, снимки от2026-12-07. ${item.note || ''}`,
        } })
        for (const [i, locale] of localeCodes.entries()) {
          if (locale === 'ru') continue
          await payload.update({ collection: 'prices', id: record.id, locale, req, data: {
            title: item.title[i], description: item.description?.[i], subgroup: item.subgroup?.[i],
          } })
        }
        if (item.active !== false) await payload.update({ collection: 'prices', id: record.id, req, data: { active: true } })
        if (transactionID) await payload.db.commitTransaction(transactionID)
      } catch (error) {
        if (transactionID) await payload.db.rollbackTransaction(transactionID)
        throw error
      }
    }
    created++
    if (item.active === false) inactive++
  }
  payload.logger.info(`Prices ${dryRun ? 'preview' : 'import'}: ${created} new (${created - inactive} active, ${inactive} inactive), ${preserved} existing preserved`)
}

main().then(() => process.exit(0)).catch((error) => { console.error(error); process.exit(1) })
