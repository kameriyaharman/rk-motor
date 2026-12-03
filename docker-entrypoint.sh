#!/bin/sh
set -e
PORT="${PORT:-80}"
sed -ri "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf
# uploads may be a fresh volume: restore its protection and permissions
mkdir -p /var/www/html/api/uploads
cp /usr/local/share/uploads.htaccess /var/www/html/api/uploads/.htaccess
chown -R www-data:www-data /var/www/html/api/uploads
php /var/www/html/api/database/migrate.php || echo "migration skipped"
exec apache2-foreground
