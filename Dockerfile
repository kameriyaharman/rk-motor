# One container = website (/) + ERP (/erp/) + PHP API (/api/). Used by Railway; same layout as cPanel public_html.
FROM node:20-bookworm-slim AS web
WORKDIR /src
COPY erp/package*.json erp/
RUN cd erp && npm ci
COPY website/package*.json website/
RUN cd website && npm ci
COPY erp erp
COPY website website
COPY api/content api/content
RUN cd erp && VITE_API_URL=/api npx vite build && VITE_API_URL=/api npx vite build --config vite.admin.config.js
COPY api/content/default.json website/lib/content.default.json
RUN cd website && NEXT_PUBLIC_API_URL=/api npx next build

FROM php:8.3-apache
RUN docker-php-ext-install pdo_mysql \
 && a2enmod rewrite headers expires \
 && sed -ri 's!AllowOverride None!AllowOverride All!g' /etc/apache2/apache2.conf \
 && printf 'upload_max_filesize=10M\npost_max_size=80M\nmemory_limit=256M\nexpose_php=Off\n' > /usr/local/etc/php/conf.d/bkm.ini \
 && echo 'ServerTokens Prod' >> /etc/apache2/apache2.conf
COPY --from=web /src/website/out/ /var/www/html/
COPY --from=web /src/erp/dist/ /var/www/html/erp/
COPY --from=web /src/erp/dist-admin/ /var/www/html/admin/
COPY api/ /var/www/html/api/
RUN rm -rf /var/www/html/api/tests /var/www/html/api/config.php \
 && sed -i "s#https://bkmotors.in/api#/api#" /var/www/html/erp/config.js /var/www/html/admin/config.js \
 && cp /var/www/html/api/uploads/.htaccess /usr/local/share/uploads.htaccess \
 && chown -R www-data:www-data /var/www/html
COPY docker-entrypoint.sh /usr/local/bin/bkm-start
RUN chmod +x /usr/local/bin/bkm-start
CMD ["bkm-start"]
