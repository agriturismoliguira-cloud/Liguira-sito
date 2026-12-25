#!/bin/bash
# Li Guira — passo 2: aggiornamenti automatici, archivio ogni 10 minuti, time-lapse settimanale.
set -e
WEB=/var/www/ulivo

echo "== 1. Aggiornamenti di sicurezza automatici"
apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq unattended-upgrades ffmpeg >/dev/null
echo 'APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";' > /etc/apt/apt.conf.d/20auto-upgrades
echo 'Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:00";' > /etc/apt/apt.conf.d/52liguira-reboot
DEBIAN_FRONTEND=noninteractive apt-get -y -qq upgrade >/dev/null || true

echo "== 2. Archivio: tengo ogni foto per 35 giorni (per i time-lapse)"
cat > /usr/local/bin/ulivo-pubblica <<'SCR'
#!/bin/bash
DIR=/srv/ulivo/foto; WEB=/var/www/ulivo
F=$(find "$DIR" -type f -iname '*.jp*g' -mmin +0.1 -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)
[ -z "$F" ] && exit 0
[ -f "$WEB/.ultima" ] && [ "$(cat $WEB/.ultima)" = "$F" ] && exit 0
convert "$F" -auto-orient -resize '1920x1920>' -quality 82 -strip "$WEB/tmp.jpg" && mv "$WEB/tmp.jpg" "$WEB/ultima.jpg"
date -r "$F" -Iseconds > "$WEB/ora.txt"
echo "$F" > "$WEB/.ultima"
mkdir -p "$WEB/archivio" /srv/ulivo/fotogrammi
H=$(date -r "$F" +%Y%m%d-%H); [ -f "$WEB/archivio/$H.jpg" ] || cp "$WEB/ultima.jpg" "$WEB/archivio/$H.jpg"
cp "$WEB/ultima.jpg" "/srv/ulivo/fotogrammi/$(date -r "$F" +%Y%m%d-%H%M).jpg"
find /srv/ulivo/fotogrammi -type f -mtime +35 -delete
find "$DIR" -type f -mtime +2 -delete; find "$DIR" -mindepth 1 -type d -empty -delete
SCR
chmod +x /usr/local/bin/ulivo-pubblica

echo "== 3. Time-lapse (solo foto di giorno, a colori)"
cat > /usr/local/bin/ulivo-timelapse <<'SCR'
#!/bin/bash
# Uso: ulivo-timelapse [giorni]   (predefinito 7)
GIORNI=${1:-7}; WEB=/var/www/ulivo; OUT=$WEB/timelapse; T=$(mktemp -d)
mkdir -p $OUT; n=0
for f in $(find /srv/ulivo/fotogrammi -name '*.jpg' -mtime -$GIORNI | sort); do
  s=$(convert "$f" -resize 200x -colorspace HSL -channel G -separate -format '%[fx:mean]' info: 2>/dev/null)
  awk "BEGIN{exit !($s > 0.05)}" || continue      # scarto le foto notturne (infrarossi, senza colore)
  n=$((n+1)); ln -s "$f" $(printf "$T/%05d.jpg" $n)
done
if [ $n -lt 24 ]; then echo "Troppe poche foto di giorno ($n)"; rm -rf $T; exit 0; fi
NOME=$(date +%Y-%m-%d)
ffmpeg -loglevel error -y -framerate 24 -i $T/%05d.jpg -vf "scale=1920:-2" -c:v libx264 -preset veryfast -crf 23 -pix_fmt yuv420p -movflags +faststart $OUT/$NOME.mp4
ffmpeg -loglevel error -y -framerate 24 -i $T/%05d.jpg -vf "crop=ih:ih,scale=1080:1080" -c:v libx264 -preset veryfast -crf 23 -pix_fmt yuv420p -movflags +faststart $OUT/$NOME-quadrato.mp4
cp $OUT/$NOME.mp4 $OUT/ultimo.mp4; cp $OUT/$NOME-quadrato.mp4 $OUT/ultimo-quadrato.mp4
echo "$NOME" > $OUT/ultimo.txt
rm -rf $T; echo "Time-lapse $NOME: $n fotogrammi"
SCR
chmod +x /usr/local/bin/ulivo-timelapse
# ogni domenica alle 22 (ora del server, UTC)
echo '0 22 * * 0 root /usr/local/bin/ulivo-timelapse 7 >> /var/log/ulivo-timelapse.log 2>&1' > /etc/cron.d/ulivo-timelapse

echo
echo "FATTO. Primo time-lapse domenica sera; lo ricevi su Telegram lunedi mattina."
