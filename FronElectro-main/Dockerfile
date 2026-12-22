FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm install --legacy-peer-deps

COPY . .
RUN npm run build -- --configuration=production

FROM nginx:alpine
ENV PORT=80 \
    EMPRESARIAL_API_URL=http://backend:4000 \
    DMS_API_URL=http://host.docker.internal:8081 \
    NGINX_ENVSUBST_FILTER="^(PORT|EMPRESARIAL_API_URL|DMS_API_URL)$"

COPY --from=build /app/dist/frontend-web/browser /usr/share/nginx/html
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
