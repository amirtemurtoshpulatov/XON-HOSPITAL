import { cache } from 'react'
import { cms } from './clinicContent'
import { formatPrice, priceCategoryLabel, type PriceView } from './xonPrices'
import type { SiteLocale } from '@/components/XonHome/content'
import { doctorProfile } from './xonDoctors'
import { serviceCopy } from './xonServices'

export const priceDirectory = cache(async (locale: SiteLocale): Promise<PriceView[]> => {
  const payload = await cms()
  const [prices, services, doctors] = await Promise.all([
    payload.find({ collection: 'prices', locale, fallbackLocale: false, depth: 0, pagination: false, sort: 'sortOrder', where: { active: { equals: true } }, overrideAccess: false }),
    payload.find({ collection: 'services', locale, fallbackLocale: false, depth: 0, pagination: false, select: { title: true, slug: true } }),
    payload.find({ collection: 'doctors', locale, fallbackLocale: false, depth: 0, pagination: false, select: { name: true, slug: true, specialty: true, createdAt: true, updatedAt: true } }),
  ])
  const serviceByID = new Map(services.docs.map((service) => [service.id, service]))
  const doctorByID = new Map(doctors.docs.map((doctor) => [doctor.id, doctor]))
  return prices.docs.filter((price) => price.title).map((price) => {
    const serviceID = typeof price.service === 'object' ? price.service?.id : price.service
    const service = serviceID ? serviceByID.get(serviceID) : null
    const serviceTitle = service && (service.title || serviceCopy(locale, service.slug)?.title)
    return {
      id: price.id, title: price.title, description: price.description,
      category: price.category || 'other', categoryLabel: priceCategoryLabel(locale, price.category),
      subgroup: price.subgroup, amount: formatPrice(locale, price), serviceID,
      ...(serviceTitle && service ? { service: { title: serviceTitle, href: `/${locale}/services/${service.slug}` } } : {}),
      doctors: (price.doctors || []).flatMap((item) => {
        const doctor = doctorByID.get(typeof item === 'object' ? item.id : item)
        const profile = doctor && doctorProfile(locale, doctor.slug, doctor)
        return doctor && profile?.name ? [{ id: doctor.id, name: profile.name, href: `/${locale}/doctors/${doctor.slug}` }] : []
      }),
    }
  })
})

export async function pricesForService(locale: SiteLocale, serviceID: number) {
  return (await priceDirectory(locale)).filter((price) => price.serviceID === serviceID)
}

export async function pricesForDoctor(locale: SiteLocale, doctorID?: number | null) {
  if (!doctorID) return []
  return (await priceDirectory(locale)).filter((price) => price.doctors.some((doctor) => doctor.id === doctorID))
}
