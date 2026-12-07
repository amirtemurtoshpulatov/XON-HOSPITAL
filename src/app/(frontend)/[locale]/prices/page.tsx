import { notFound } from 'next/navigation'

import { XonInterior } from '@/components/XonInterior'
import { interiorCopy } from '@/components/XonInterior/copy'
import { XonPriceCatalog } from '@/components/XonPriceCatalog'
import { priceDirectory } from '@/lib/priceDirectory'
import { localeCodes, type SiteLocale } from '@/components/XonHome/content'

import { sectionMetadata } from '@/lib/xonSeo'

export function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  return sectionMetadata(params, '/prices')
}

export default async function PricesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params
  if (!localeCodes.includes(rawLocale as SiteLocale)) notFound()
  const locale = rawLocale as SiteLocale
  const copy = interiorCopy[locale].prices
  const prices = await priceDirectory(locale)

  return <XonInterior locale={locale} videoSection="prices" eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} index="04">
    <section className="xon-page-content xon-prices-directory">{prices.length ? <XonPriceCatalog locale={locale} items={prices} /> : <div className="xon-empty">{copy.empty}</div>}</section>
  </XonInterior>
}
