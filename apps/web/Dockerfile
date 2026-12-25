FROM node:26-alpine AS build
WORKDIR /app
ARG API_URL=http://api:4000
ENV NEXT_TELEMETRY_DISABLED=1 API_URL=$API_URL
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci -w @bolsathi/web
COPY apps/web apps/web
RUN npm run build -w @bolsathi/web

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
COPY --from=build /app/apps/web/public apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
