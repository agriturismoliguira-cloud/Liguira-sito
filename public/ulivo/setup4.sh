#!/bin/bash
# Li Guira — passo 4: taglio il 22% a sinistra delle foto dell'uliveto (piattaforma non finita, scritta Reolink).
# Per togliere il taglio: TAGLIO=0 bash s4.sh
set -e
TAGLIO=${TAGLIO:-22}
echo "$TAGLIO" > /etc/ulivo-taglio
WEB=/var/www/ulivo

echo "== 1. Pubblicazione: taglio a sinistra prima di tutto il resto"
cat > /usr/local/bin/ulivo-pubblica <<'SCR'
#!/bin/bash
DIR=/srv/ulivo/foto; WEB=/var/www/ulivo; T=$(cat /etc/ulivo-taglio 2>/dev/null || echo 0)
F=$(find "$DIR" -type f -iname '*.jp*g' -mmin +0.1 -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)
[ -z "$F" ] && exit 0
[ -f "$WEB/.ultima" ] && [ "$(cat $WEB/.ultima)" = "$F" ] && exit 0
TMP=$(mktemp --suffix=.jpg)
convert "$F" -auto-orient -gravity east -crop "$((100-T))%x100%+0+0" +repage -quality 92 "$TMP"
touch -r "$F" "$TMP"
convert "$TMP" -resize '1920x1920>' -quality 82 -strip "$WEB/tmp.jpg" && mv "$WEB/tmp.jpg" "$WEB/ultima.jpg"
date -r "$F" -Iseconds > "$WEB/ora.txt"
echo "$F" > "$WEB/.ultima"
mkdir -p "$WEB/archivio" /srv/ulivo/fotogrammi /srv/ulivo/verticali /srv/ulivo/giornaliere
H=$(date -r "$F" +%Y%m%d-%H); [ -f "$WEB/archivio/$H.jpg" ] || cp "$WEB/ultima.jpg" "$WEB/archivio/$H.jpg"
M=$(date -r "$F" +%Y%m%d-%H%M)
cp "$WEB/ultima.jpg" "/srv/ulivo/fotogrammi/$M.jpg"
HH=$(identify -format %h "$TMP" 2>/dev/null); [ -n "$HH" ] && convert "$TMP" -gravity center -crop "$((HH*9/16))x${HH}+0+0" +repage -resize 1080x1920 -quality 82 -strip "/srv/ulivo/verticali/$M.jpg" 2>/dev/null || true
G=$(TZ=Europe/Rome date -r "$F" +%Y%m%d); O=$(TZ=Europe/Rome date -r "$F" +%H)
if [ "$O" -ge 12 ] && [ ! -f "/srv/ulivo/giornaliere/$G.jpg" ]; then
  cp "$WEB/ultima.jpg" "/srv/ulivo/giornaliere/$G.jpg"
  [ -f "/srv/ulivo/verticali/$M.jpg" ] && cp "/srv/ulivo/verticali/$M.jpg" "/srv/ulivo/giornaliere/$G-verticale.jpg"
fi
rm -f "$TMP"
find /srv/ulivo/fotogrammi /srv/ulivo/verticali -type f -mtime +35 -delete
find "$DIR" -type f -mtime +2 -delete; find "$DIR" -mindepth 1 -type d -empty -delete
SCR
chmod +x /usr/local/bin/ulivo-pubblica

if [ "$TAGLIO" -gt 0 ] && [ ! -f /srv/ulivo/.tagliate ]; then
  echo "== 2. Taglio anche le foto già salvate (archivio, fotogrammi, foto del giorno)"
  for f in $WEB/ultima.jpg $WEB/archivio/*.jpg /srv/ulivo/fotogrammi/*.jpg $(ls /srv/ulivo/giornaliere/*.jpg 2>/dev/null | grep -v verticale); do
    [ -f "$f" ] || continue
    convert "$f" -gravity east -crop "$((100-TAGLIO))%x100%+0+0" +repage -resize 1920x -quality 85 "$f.tmp.jpg" && touch -r "$f" "$f.tmp.jpg" && mv "$f.tmp.jpg" "$f"
  done
  echo "== 3. Rifaccio i verticali dalle foto originali ancora presenti"
  for f in $(find /srv/ulivo/foto -type f -iname '*.jp*g' | sort); do
    M=$(date -r "$f" +%Y%m%d-%H%M); HH=$(identify -format %h "$f" 2>/dev/null); WW=$(identify -format %w "$f" 2>/dev/null)
    [ -n "$HH" ] || continue
    VW=$((HH*9/16)); X=$(( WW*TAGLIO/100 + (WW - WW*TAGLIO/100 - VW)/2 ))
    convert "$f" -auto-orient -crop "${VW}x${HH}+${X}+0" +repage -resize 1080x1920 -quality 82 -strip "/srv/ulivo/verticali/$M.jpg" 2>/dev/null || true
  done
  touch /srv/ulivo/.tagliate
fi
echo "== 4. Nuovo time-lapse di prova"
/usr/local/bin/ulivo-timelapse 7 prova
echo
echo "FATTO. Guarda: liguira.it/ulivo/ultima.jpg  e  stream.liguira.it/ulivo/timelapse/prova.mp4"
