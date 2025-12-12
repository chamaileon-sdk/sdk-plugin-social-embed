FROM node:22-slim

WORKDIR /app
COPY package*.json ./
RUN npm pkg set scripts.prepare="echo 'Running husky'" && npm install --omit=dev 

COPY src ./src

RUN npx playwright install --with-deps

EXPOSE 12003

WORKDIR /app/src
CMD ["node", "server.js"]
