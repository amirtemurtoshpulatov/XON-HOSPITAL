# Развёртывание XON HOSPITAL

Сайт требует Node.js-сервер и PostgreSQL. Обычный статический FTP-хостинг не подходит, потому что админка, авторизация и заявки работают на сервере.

## Рекомендуемая схема

- приложение: Railway, Render, DigitalOcean App Platform, VPS с Docker или аналогичный Node.js-хостинг;
- база: управляемый PostgreSQL с ежедневными резервными копиями;
- медиа: постоянный диск/volume или S3-совместимое хранилище;
- домен: `xon-hospital.uz`;
- HTTPS: бесплатный Let's Encrypt у хостинга или через Cloudflare.

## Обязательные переменные

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB
PAYLOAD_SECRET=ДЛИННАЯ_СЛУЧАЙНАЯ_СТРОКА
NEXT_PUBLIC_SERVER_URL=https://xon-hospital.uz
CRON_SECRET=ДРУГАЯ_СЛУЧАЙНАЯ_СТРОКА
PREVIEW_SECRET=ЕЩЁ_ОДНА_СЛУЧАЙНАЯ_СТРОКА
GOOGLE_SHEETS_WEBHOOK_URL=
```

Не загружайте файл `.env` в GitHub.

## Демо-версия на Render

В корне репозитория есть `render.yaml`. Он автоматически создаёт Node.js web service, PostgreSQL, секреты и заполняет базу стартовыми врачами и услугами.

1. Нажмите **Deploy to Render** в `README.md`.
2. Войдите через GitHub и разрешите доступ к репозиторию.
3. Создайте Blueprint и дождитесь зелёного статуса.
4. Откройте `/admin` и создайте первого владельца CMS.

Бесплатный Render подходит только для демо: web service засыпает без трафика, бесплатная PostgreSQL истекает через 30 дней, а загруженные из CMS файлы не переживут перезапуск. Для боевого сайта используйте платную PostgreSQL с backup и S3-хранилище.

## Docker

Для локальной проверки production-схемы:

```bash
docker compose up --build
```

Контейнер поднимает приложение и PostgreSQL. Пароль в `docker-compose.yml` предназначен только для локального запуска; в production задайте отдельные секреты у хостинга.

## VPS / Fornex

Боевой сервер использует `compose.production.yml`: приложение, PostgreSQL и Caddy с автоматическим HTTPS.

1. Скопируйте `.env.production.example` в `.env.production` и замените все секреты.
2. Пока DNS не подключён, задайте `SITE_ADDRESS=http://SERVER_IP` и тот же адрес в `NEXT_PUBLIC_SERVER_URL`.
3. После подключения DNS установите `SITE_ADDRESS=xon-hospital.uz`, `WWW_SITE_ADDRESS=www.xon-hospital.uz` и `https://xon-hospital.uz` в `CANONICAL_ORIGIN`, `NEXT_PUBLIC_SERVER_URL` и `SITE_CANONICAL_URL`.
4. Запустите:

```bash
docker compose --env-file .env.production -f compose.production.yml up -d --build
```

Проверка состояния и журналов:

```bash
docker compose --env-file .env.production -f compose.production.yml ps
docker compose --env-file .env.production -f compose.production.yml logs --tail=200 web
```

Каталоги PostgreSQL, медиа и сертификаты Caddy хранятся в именованных Docker volumes и не удаляются при обновлении контейнеров.

Сервис `migrate` применяет миграции Payload перед запуском приложения. Чтобы заполнить новую базу стартовыми материалами, выполните:

```bash
docker compose --env-file .env.production -f compose.production.yml run --rm --no-deps -e SEED_MODE=if-empty migrate pnpm seed:clinic
```

## Без Docker

```bash
corepack enable
pnpm install
pnpm build
pnpm start
```

## Первый администратор

Для VPS укажите публичный IP владельца CMS в `ADMIN_SETUP_IP` и пересоздайте контейнер Caddy. Владелец с этого IP может открыть `/admin` и создать первый аккаунт с уникальным паролем. После регистрации удалите `ADMIN_SETUP_IP` и снова пересоздайте Caddy. Создание следующих администраторов доступно авторизованным пользователям.

## Обновление и откат

Сервер Fornex разворачивает ветку `codex/vps-production`. После проверки и отправки изменений в эту ветку выполните на VPS:

```bash
cd /opt/xon-hospital
git pull --ff-only origin codex/vps-production
docker compose --env-file .env.production -f compose.production.yml up -d --build
```

1. Сделать backup PostgreSQL и каталога медиа.
2. Развернуть новую версию в staging.
3. Проверить `/`, `/ru`, `/admin` и тестовую заявку.
4. Переключить production на новую версию.
5. Для отката вернуть предыдущий Docker image/commit и восстановить backup только при несовместимой миграции.

## Прайс клиники — 7 декабря 2026

Единый источник цен — коллекция Payload **«Цены и программы»**. Одна позиция может быть связана с направлением и несколькими врачами; изменение стоимости обновляет общий прайс и связанные страницы. Поле «Показывать на сайте» управляет публикацией, «Максимальная стоимость» задаёт верхнюю границу диапазона. Названия и подразделы переводятся через переключатель языка в CMS. «Источник и уточнения» доступны только авторизованным сотрудникам.

Миграция `20261207_074159_price_catalog` добавляет поля и связи, сохраняя существующие цены. После резервной копии сначала примените миграцию, затем запустите новую web-версию и только после этого импортируйте прайс — новая версия скрывает неактивные позиции и в публичном API.

```bash
docker compose --env-file .env.production -f compose.production.yml run --rm --no-deps migrate pnpm exec tsx src/scripts/importPrices20261207.ts
docker compose --env-file .env.production -f compose.production.yml run --rm --no-deps -e DRY_RUN=1 migrate pnpm exec tsx src/scripts/importPrices20261207.ts
```

Импорт добавляет отсутствующие позиции по уникальному `importKey`, не перезаписывает последующие изменения сотрудников и публикует позицию только после сохранения всех пяти переводов в одной транзакции. Повторный запуск не создаёт дубликатов. Семь лабораторных тарифов 9 999 сум и три консультации временно отсутствующих специалистов остаются неактивными. Врачей УЗИ следует назначить вручную после подтверждения двух имён владельцем; список услуг УЗИ общий.

## Индексация сайта

1. Добавьте доменный ресурс `xon-hospital.uz` в [Google Search Console](https://search.google.com/search-console/). Подтвердите владение записью TXT в DNS-зоне у текущего DNS-провайдера.
2. В разделе «Файлы Sitemap» отправьте `https://xon-hospital.uz/sitemap.xml`.
3. В «Проверке URL» запросите индексацию для `https://xon-hospital.uz/ru` и `https://xon-hospital.uz/uz`. По остальным страницам следите за отчётом «Индексирование страниц».
4. Публикуйте новые материалы в нужных языковых версиях. Публичные страницы, врачи, услуги и статьи автоматически попадают в sitemap при наличии опубликованного контента на соответствующем языке.
