#!/bin/bash
# Li Guira — da streaming a foto periodiche dell'uliveto.
# La telecamera Reolink carica uno scatto via FTP; il server tiene l'ultimo
# e lo pubblica su https://stream.liguira.it/ulivo/ultima.jpg
set -e
IP=167.233.50.184
DIR=/srv/ulivo            # cartella FTP della telecamera
WEB=/var/www/ulivo        # cartella pubblica

echo "== 1. Fermo lo streaming (go2rtc)"
systemctl disable --now go2rtc 2>/dev/null || true

echo "== 2. Installo FTP e strumenti foto"
apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq vsftpd imagemagick >/dev/null

echo "== 3. Utente FTP 'ulivo' (solo per la telecamera, senza accesso alla shell)"
grep -qx /usr/sbin/nologin /etc/shells || echo /usr/sbin/nologin >> /etc/shells
id ulivo >/dev/null 2>&1 || useradd -d $DIR -s /usr/sbin/nologin ulivo
mkdir -p $DIR/foto $WEB
chown root:root $DIR && chmod 755 $DIR
chown ulivo:ulivo $DIR/foto
echo
echo ">>> Scegli ORA la password che inserirai nell'app Reolink (non scriverla in chat):"
passwd ulivo

echo "== 4. Configuro vsftpd"
CERT=/etc/letsencrypt/live/stream.liguira.it
cat > /etc/vsftpd.conf <<CONF
listen=YES
listen_ipv6=NO
anonymous_enable=NO
local_enable=YES
write_enable=YES
local_umask=022
chroot_local_user=YES
userlist_enable=YES
userlist_deny=NO
userlist_file=/etc/vsftpd.userlist
pasv_enable=YES
pasv_min_port=40000
pasv_max_port=40100
pasv_address=$IP
xferlog_enable=YES
secure_chroot_dir=/var/run/vsftpd/empty
pam_service_name=vsftpd
ssl_enable=YES
allow_anon_ssl=NO
force_local_logins_ssl=NO
force_local_data_ssl=NO
rsa_cert_file=$CERT/fullchain.pem
rsa_private_key_file=$CERT/privkey.pem
require_ssl_reuse=NO
CONF
echo ulivo > /etc/vsftpd.userlist
systemctl restart vsftpd && systemctl enable vsftpd >/dev/null

echo "== 5. Firewall"
if command -v ufw >/dev/null; then ufw allow 21/tcp >/dev/null; ufw allow 40000:40100/tcp >/dev/null; fi

echo "== 6. Script che pubblica l'ultima foto (ogni minuto)"
cat > /usr/local/bin/ulivo-pubblica <<'SCR'
#!/bin/bash
DIR=/srv/ulivo/foto; WEB=/var/www/ulivo
F=$(find "$DIR" -type f -iname '*.jp*g' -mmin +0.1 -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)
[ -z "$F" ] && exit 0
[ -f "$WEB/.ultima" ] && [ "$(cat $WEB/.ultima)" = "$F" ] && exit 0
convert "$F" -auto-orient -resize '1920x1920>' -quality 82 -strip "$WEB/tmp.jpg" && mv "$WEB/tmp.jpg" "$WEB/ultima.jpg"
date -r "$F" -Iseconds > "$WEB/ora.txt"
echo "$F" > "$WEB/.ultima"
# tengo una foto ogni ora per l'archivio (per gli adottanti e per un time-lapse)
mkdir -p "$WEB/archivio"; H=$(date -r "$F" +%Y%m%d-%H)
[ -f "$WEB/archivio/$H.jpg" ] || cp "$WEB/ultima.jpg" "$WEB/archivio/$H.jpg"
# le foto grezze si cancellano dopo 2 giorni
find "$DIR" -type f -mtime +2 -delete; find "$DIR" -mindepth 1 -type d -empty -delete
SCR
chmod +x /usr/local/bin/ulivo-pubblica
echo '* * * * * root /usr/local/bin/ulivo-pubblica' > /etc/cron.d/ulivo

echo "== 7. nginx: /ulivo/ pubblico"
SITE=$(grep -l "listen 443" $(grep -l "stream.liguira.it" /etc/nginx/sites-enabled/*) | head -1)
echo "   file nginx: $SITE"
if ! grep -q "location /ulivo/" "$SITE"; then
  python3 - "$SITE" <<'PY'
import sys,re
p=sys.argv[1]; s=open(p).read()
blocco='''    location /ulivo/ {
        alias /var/www/ulivo/;
        add_header Cache-Control "public, max-age=60";
        add_header Access-Control-Allow-Origin "*";
        location ~ /\\. { deny all; }
    }
'''
i=s.find('listen 443')
j=s.find('\n', i)
s=s[:j+1]+blocco+s[j+1:]
open(p,'w').write(s)
PY
fi
nginx -t && systemctl reload nginx

echo
echo "FATTO. Ora configura l'FTP nell'app Reolink:"
echo "  server stream.liguira.it, porta 21, utente ulivo, cartella /foto"
