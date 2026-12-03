# Multi-stage production build for React frontend
FROM node:20-alpine AS builder

WORKDIR /app

# Build arguments for environment variables
ARG REACT_APP_API_URL=http://localhost:3001/api
ENV REACT_APP_API_URL=$REACT_APP_API_URL

COPY package*.json ./
RUN npm install --legacy-peer-deps

COPY tsconfig.json ./
COPY public ./public
COPY src ./src

RUN npm run build

# Nginx alpine runner
FROM nginx:alpine AS runner

COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
