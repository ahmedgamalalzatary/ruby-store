# One image per app: docker build --build-arg APP=store (or erp) .
# Both apps keep the database and photos in /data, a volume they share.

FROM node:24-alpine AS build
RUN npm install -g pnpm@12.4.1
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/store/package.json apps/store/
COPY apps/erp/package.json apps/erp/
COPY packages/db/package.json packages/db/
RUN pnpm install --frozen-lockfile
COPY . .
ARG APP
RUN pnpm --filter "@ruby/${APP}" build

FROM node:24-alpine AS run
ARG APP
ENV APP=${APP} \
    NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATA_DIR=/data \
    NODE_OPTIONS=--disable-warning=ExperimentalWarning
WORKDIR /app
COPY --from=build --chown=node:node /app/apps/${APP}/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=build --chown=node:node /app/apps/${APP}/public ./apps/${APP}/public
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
EXPOSE 3000
CMD ["sh", "-c", "exec node apps/$APP/server.js"]
