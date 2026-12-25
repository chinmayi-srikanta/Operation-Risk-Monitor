FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY server ./server
COPY database ./database

USER node
EXPOSE 3000
# Migrations run on every start; already-applied files are skipped.
CMD ["sh", "-c", "npm run db:migrate && npm start"]