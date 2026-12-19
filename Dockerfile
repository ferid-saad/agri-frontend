FROM nginx:1.27-alpine
RUN apk upgrade --no-cache
ENV AUTH_UPSTREAM=http://auth-service:3000 \
    IRRIGATION_UPSTREAM=http://irrigation-service:3001 \
    REPORTING_UPSTREAM=http://reporting-service:3002
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY public /usr/share/nginx/html
EXPOSE 80