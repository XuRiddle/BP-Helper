FROM node:24-alpine@sha256:ebfe2f90462722a7a4de65e91990e97fe0d401c70e0e762c5b53302f905ec1c1 AS build
WORKDIR /workspace
RUN npm install --global pnpm@11.25.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc tsconfig.base.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
COPY packages/domain packages/domain
RUN pnpm install --frozen-lockfile
COPY apps/api apps/api
RUN pnpm --filter @bp-helper/api build
RUN pnpm --filter @bp-helper/api --prod deploy /runtime

FROM node:24-alpine@sha256:ebfe2f90462722a7a4de65e91990e97fe0d401c70e0e762c5b53302f905ec1c1
ENV NODE_ENV=production
WORKDIR /workspace/apps/api
COPY --from=build --chown=node:node /runtime ./
COPY --chown=node:node infra/postgres/migrations /workspace/infra/postgres/migrations
USER node
EXPOSE 3080
CMD ["node", "dist/server.js"]
