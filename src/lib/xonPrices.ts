import type { SiteLocale } from '@/components/XonHome/content'
import { translate } from './xonCopy'

export const priceCategories = {
  ultrasound: ['УЗИ', 'UTT', 'Ultrasound', 'УДЗ', 'УЗИ'],
  ecg: ['ЭКГ', 'EKG', 'ECG', 'ЭКГ', 'ЭКГ'],
  neurology: ['Неврология', 'Nevrologiya', 'Neurology', 'Неврология', 'Асабшиносӣ'],
  procedures: ['Процедурный кабинет', 'Muolaja xonasi', 'Treatment room', 'Емшара кабинеті', 'Ҳуҷраи муолиҷа'],
  cardiology: ['Кардиология', 'Kardiologiya', 'Cardiology', 'Кардиология', 'Кардиология'],
  gastroenterology: ['Гастроэнтерология', 'Gastroenterologiya', 'Gastroenterology', 'Гастроэнтерология', 'Гастроэнтерология'],
  gynecology: ['Гинекология', 'Ginekologiya', 'Gynaecology', 'Гинекология', 'Гинекология'],
  pediatrics: ['Педиатрия', 'Pediatriya', 'Paediatrics', 'Педиатрия', 'Педиатрия'],
  ent: ['ЛОР', 'LOR', 'ENT', 'ЛОР', 'ЛОР'],
  allergy: ['Аллергология', 'Allergologiya', 'Allergy care', 'Аллергология', 'Аллергология'],
  laboratory: ['Лабораторные анализы', 'Laboratoriya tahlillari', 'Laboratory tests', 'Зертханалық талдаулар', 'Таҳлилҳои озмоишгоҳӣ'],
  other: ['Другие услуги', 'Boshqa xizmatlar', 'Other services', 'Басқа қызметтер', 'Дигар хизматҳо'],
} as const
export type PriceCategory = keyof typeof priceCategories

export function priceCategoryLabel(locale: SiteLocale, category?: string | null) {
  return translate(locale, category && Object.hasOwn(priceCategories, category) ? priceCategories[category as PriceCategory] : priceCategories.other)
}

export function priceCopy(locale: SiteLocale) {
  return {
    title: translate(locale, ['Услуги и цены', 'Xizmatlar va narxlar', 'Services and prices', 'Қызметтер мен бағалар', 'Хизматҳо ва нархҳо']),
    search: translate(locale, ['Поиск услуги, анализа или врача', 'Xizmat, tahlil yoki shifokorni izlash', 'Search services, tests or doctors', 'Қызметті, талдауды немесе дәрігерді іздеу', 'Ҷустуҷӯи хизмат, таҳлил ё духтур']),
    all: translate(locale, ['Все направления', 'Barcha yo‘nalishlar', 'All specialties', 'Барлық бағыттар', 'Ҳамаи самтҳо']),
    doctors: translate(locale, ['Все врачи', 'Barcha shifokorlar', 'All doctors', 'Барлық дәрігерлер', 'Ҳамаи духтурон']),
    empty: translate(locale, ['По вашему запросу ничего не найдено.', 'So‘rovingiz bo‘yicha hech narsa topilmadi.', 'No matching services found.', 'Сұранысыңыз бойынша ештеңе табылмады.', 'Барои дархости шумо чизе ёфт нашуд.']),
    reset: translate(locale, ['Сбросить фильтры', 'Filtrlarni tozalash', 'Clear filters', 'Сүзгілерді тазарту', 'Тоза кардани филтрҳо']),
    note: translate(locale, ['Цены указаны в сумах. Состав курса и необходимых процедур согласуется с врачом до начала лечения.', 'Narxlar so‘mda ko‘rsatilgan. Kurs va zarur muolajalar tarkibi davolash boshlanishidan oldin shifokor bilan kelishiladi.', 'Prices are in Uzbek sum. Agree the course and required procedures with your doctor before treatment starts.', 'Бағалар суммен көрсетілген. Курс пен қажетті емшаралар ем басталғанға дейін дәрігермен келісіледі.', 'Нархҳо бо сӯми Ӯзбекистон нишон дода шудаанд. Курс ва муолиҷаҳои зарурӣ пеш аз табобат бо духтур мувофиқа мешаванд.']),
    shown: translate(locale, ['Показано услуг', 'Ko‘rsatilgan xizmatlar', 'Services shown', 'Көрсетілген қызметтер', 'Хизматҳои нишон додашуда']),
    shared: translate(locale, ['Прайс направления', 'Yo‘nalish narxlari', 'Specialty price list', 'Бағыт бағалары', 'Нархномаи самт']),
  }
}

export function formatPrice(locale: SiteLocale, price: { price?: number | null; maxPrice?: number | null; priceLabel?: string | null; currency?: string | null }) {
  if (price.priceLabel) return price.priceLabel
  if (typeof price.price !== 'number') return translate(locale, ['По запросу', 'So‘rov bo‘yicha', 'On request', 'Сұраныс бойынша', 'Бо дархост'])
  const number = (value: number) => new Intl.NumberFormat(locale).format(value)
  const amount = price.maxPrice && price.maxPrice > price.price ? `${number(price.price)}–${number(price.maxPrice)}` : number(price.price)
  const currency = price.currency === 'USD' ? 'USD' : translate(locale, ['сум', 'so‘m', 'UZS', 'сум', 'сӯм'])
  return `${amount} ${currency}`
}

export type PriceView = {
  id: number
  title: string
  description?: string | null
  category: string
  categoryLabel: string
  subgroup?: string | null
  amount: string
  serviceID?: number | null
  service?: { title: string; href: string }
  doctors: { id: number; name: string; href: string }[]
}
