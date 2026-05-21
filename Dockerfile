FROM node:20 AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build -- --configuration production

FROM nginx:alpine

COPY --from=build /app/dist/dyvion-appweb/browser /usr/share/nginx/html

COPY docker-entrypoint.d/10-default-api-gateway.sh /docker-entrypoint.d/10-default-api-gateway.sh
RUN chmod +x /docker-entrypoint.d/10-default-api-gateway.sh
COPY nginx.conf /etc/nginx/templates/default.conf.template

EXPOSE 80
