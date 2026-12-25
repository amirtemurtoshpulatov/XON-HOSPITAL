# To use this Dockerfile, you have to set `output: 'standalone'` in your next.config.js file.
# From https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile

FROM node:22.23.5-alpine AS base

# Install dependencies only when needed
FROM base AS deps
# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN \
  if [ -f pnpm-lock.yaml ]; then corepack enable && corepack prepare pnpm@11.25.0 --activate && pnpm i --frozen-lockfile; \
  else echo "Lockfile not found." && exit 1; \
  fi


# Source and CLI used by the one-shot database maintenance service.
FROM deps AS tooling
COPY . .

# Rebuild the source code only when needed
FROM tooling AS builder

# Payload initializes while Next.js builds. Production data is loaded at
# request time, so the build uses an isolated throwaway SQLite database and a
# non-production secret. Neither value is copied into the runtime image.
ENV DATABASE_URL=file:/tmp/xon-build.db
ENV PAYLOAD_SECRET=xon-build-only-placeholder
ARG NEXT_PUBLIC_SERVER_URL=https://xon-hospital.uz
ENV NEXT_PUBLIC_SERVER_URL=${NEXT_PUBLIC_SERVER_URL}

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
# ENV NEXT_TELEMETRY_DISABLED 1

# The webpack cache is only useful for another build, and is not copied into
# the standalone runtime. Drop it before committing this layer on small VPSes.
RUN NODE_OPTIONS="--no-deprecation --max-old-space-size=1024" pnpm exec next build --webpack && rm -rf .next/cache

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
# Uncomment the following line in case you want to disable telemetry during runtime.
# ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Remove this line if you do not have this folder
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Payload writes uploaded images to this persistent mount at runtime.
RUN mkdir -p /app/public/media && chown -R nextjs:nodejs /app/public/media

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# The SQLite adapter is available as a local-development fallback. Next.js'
# output tracer cannot discover libsql's platform-selected native package, so
# copy the Alpine Linux binary explicitly into the location Node resolves from.
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/.pnpm/@libsql+linux-x64-musl@0.4.7/node_modules/@libsql/linux-x64-musl /app/node_modules/.pnpm/libsql@0.4.7/node_modules/@libsql/linux-x64-musl

USER nextjs

EXPOSE 3000

ENV PORT 3000

# server.js is created by next build from the standalone output
# https://nextjs.org/docs/pages/api-reference/next-config-js/output
CMD HOSTNAME="0.0.0.0" node server.js
