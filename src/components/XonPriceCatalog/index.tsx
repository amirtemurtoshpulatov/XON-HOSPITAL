'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { SiteLocale } from '@/components/XonHome/content'
import { priceCopy, type PriceView } from '@/lib/xonPrices'
import './styles.css'

export function XonPriceCatalog({ locale, items, embedded = false }: { locale: SiteLocale; items: PriceView[]; embedded?: boolean }) {
  const ui = priceCopy(locale)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [doctor, setDoctor] = useState('')
  const categories = [...new Map(items.map((item) => [item.category, item.categoryLabel])).entries()]
  const doctors = [...new Map(items.flatMap((item) => item.doctors).map((item) => [item.id, item])).values()]
  const filtered = useMemo(() => {
    const search = query.toLocaleLowerCase().trim()
    return items.filter((item) => (!category || item.category === category) && (!doctor || item.doctors.some((entry) => String(entry.id) === doctor)) && (!search || [item.title, item.description, item.categoryLabel, item.subgroup, ...item.doctors.map((entry) => entry.name)].filter(Boolean).join(' ').toLocaleLowerCase().includes(search)))
  }, [items, query, category, doctor])
  const groups = new Map<string, { title: string; items: PriceView[] }>()
  for (const item of filtered) {
    const key = `${item.category}:${item.subgroup || ''}`
    const group = groups.get(key) || { title: [item.categoryLabel, item.subgroup].filter(Boolean).join(' · '), items: [] }
    group.items.push(item); groups.set(key, group)
  }
  const showFilters = !embedded || items.length > 8
  const GroupHeading = embedded ? 'h3' : 'h2'
  const ItemHeading = embedded ? 'h4' : 'h3'
  const reset = () => { setQuery(''); setCategory(''); setDoctor('') }

  return <div className="xon-price-catalog">
    {embedded && <h2>{ui.title}</h2>}
    <p className="xon-catalog-note">{ui.note}</p>
    {showFilters && <div className="xon-catalog-tools">
      <label className="xon-catalog-search"><Search size={19} aria-hidden="true" /><span className="sr-only">{ui.search}</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ui.search} /></label>
      {!embedded && doctors.length > 0 && <label className="xon-catalog-doctors"><span className="sr-only">{ui.doctors}</span><select value={doctor} onChange={(event) => setDoctor(event.target.value)} aria-label={ui.doctors}><option value="">{ui.doctors}</option>{doctors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
      {categories.length > 1 && <div className="xon-catalog-categories" aria-label={ui.all}><button type="button" aria-pressed={!category} onClick={() => setCategory('')}>{ui.all}</button>{categories.map(([key, label]) => <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{label}</button>)}</div>}
    </div>}
    {showFilters && <p className="xon-catalog-count" role="status">{ui.shown}: {filtered.length} / {items.length}</p>}
    {filtered.length ? <div className="xon-catalog-groups">{[...groups.entries()].map(([key, group]) => <section className="xon-catalog-group" key={key}>
      <GroupHeading>{group.title}</GroupHeading>
      <ul>{group.items.map((item) => <li key={item.id}>
        <div><ItemHeading>{item.title}</ItemHeading>{item.description && <p>{item.description}</p>}{!embedded && item.doctors.length > 0 && <div className="xon-catalog-doctor-links">{item.doctors.map((entry) => <Link key={entry.id} href={entry.href}>{entry.name}</Link>)}</div>}{!embedded && item.service && <Link className="xon-catalog-service-link" href={item.service.href}>{item.service.title} ↗</Link>}</div>
        <strong>{item.amount}</strong>
      </li>)}</ul>
    </section>)}</div> : <div className="xon-catalog-empty"><p>{ui.empty}</p><button type="button" onClick={reset}>{ui.reset}</button></div>}
  </div>
}
