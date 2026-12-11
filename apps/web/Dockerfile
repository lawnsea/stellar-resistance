# Serves the web client's static build. CI builds and tests dist/ first, then
# builds this image from it, so the image holds exactly what was checked.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
