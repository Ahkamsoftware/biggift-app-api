FROM node:20-alpine

WORKDIR /app

# Install dependencies using package-lock.json (avoids stale bun.lockb conflicts)
COPY package.json package-lock.json ./
RUN npm ci --include=dev

# Copy frontend source
COPY . .

# Vite embeds VITE_* variables at build time.
# Railway passes service Variables as Docker build args when declared with ARG.
ARG VITE_API_ENV=production
ARG VITE_API_BASE_URL=https://biggift-app-api-production.up.railway.app
ENV VITE_API_ENV=$VITE_API_ENV
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

ENV NODE_ENV=production
EXPOSE 8080
USER node

CMD ["npm", "run", "start"]
