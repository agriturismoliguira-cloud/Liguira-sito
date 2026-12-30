#!/bin/bash
# Li Guira — passo 3: versione verticale per i Reel, una foto al giorno per sempre, time-lapse di prova.
set -e
WEB=/var/www/ulivo
mkdir -p /srv/ulivo/verticali /srv/ulivo/giornaliere $WEB/timelapse

echo "== 1. Pubblicazione foto: aggiungo fotogramma verticale e foto del giorno"
cat > /usr/local/bin/ulivo-pubblica <<'SCR'
#!/bin/bash
DIR=/srv/ulivo/foto; WEB=/var/www/ulivo
F=$(find "$DIR" -type f -iname '*.jp*g' -mmin +0.1 -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)
[ -z "$F" ] && exit 0
[ -f "$WEB/.ultima" ] && [ "$(cat $WEB/.ultima)" = "$F" ] && exit 0
convert "$F" -auto-orient -resize '1920x1920>' -quality 82 -strip "$WEB/tmp.jpg" && mv "$WEB/tmp.jpg" "$WEB/ultima.jpg"
date -r "$F" -Iseconds > "$WEB/ora.txt"
echo "$F" > "$WEB/.ultima"
mkdir -p "$WEB/archivio" /srv/ulivo/fotogrammi /srv/ulivo/verticali /srv/ulivo/giornaliere
H=$(date -r "$F" +%Y%m%d-%H); [ -f "$WEB/archivio/$H.jpg" ] || cp "$WEB/ultima.jpg" "$WEB/archivio/$H.jpg"
M=$(date -r "$F" +%Y%m%d-%H%M)
cp "$WEB/ultima.jpg" "/srv/ulivo/fotogrammi/$M.jpg"
# verticale 9:16 dal file originale (piena risoluzione), centrato
HH=$(identify -format %h "$F" 2>/dev/null); [ -n "$HH" ] && convert "$F" -auto-orient -gravity center -crop "$((HH*9/16))x${HH}+0+0" +repage -resize 1080x1920 -quality 82 -strip "/srv/ulivo/verticali/$M.jpg" 2>/dev/null || true
# una foto al giorno, per sempre: la prima dopo mezzogiorno (ora di Roma)
G=$(TZ=Europe/Rome date -r "$F" +%Y%m%d); O=$(TZ=Europe/Rome date -r "$F" +%H)
if [ "$O" -ge 12 ] && [ ! -f "/srv/ulivo/giornaliere/$G.jpg" ]; then
  cp "$WEB/ultima.jpg" "/srv/ulivo/giornaliere/$G.jpg"
  [ -f "/srv/ulivo/verticali/$M.jpg" ] && cp "/srv/ulivo/verticali/$M.jpg" "/srv/ulivo/giornaliere/$G-verticale.jpg"
fi
find /srv/ulivo/fotogrammi /srv/ulivo/verticali -type f -mtime +35 -delete
find "$DIR" -type f -mtime +2 -delete; find "$DIR" -mindepth 1 -type d -empty -delete
SCR
chmod +x /usr/local/bin/ulivo-pubblica

echo "== 2. Recupero: verticali dalle foto originali ancora presenti, foto del giorno dai fotogrammi"
for f in $(find /srv/ulivo/foto -type f -iname '*.jp*g' | sort); do
  M=$(date -r "$f" +%Y%m%d-%H%M)
  HH=$(identify -format %h "$f" 2>/dev/null)
  [ -f "/srv/ulivo/verticali/$M.jpg" ] || { [ -n "$HH" ] && convert "$f" -auto-orient -gravity center -crop "$((HH*9/16))x${HH}+0+0" +repage -resize 1080x1920 -quality 82 -strip "/srv/ulivo/verticali/$M.jpg" 2>/dev/null; } || true
done
for f in $(find /srv/ulivo/fotogrammi -name '*.jpg' | sort); do
  G=$(TZ=Europe/Rome date -r "$f" +%Y%m%d); O=$(TZ=Europe/Rome date -r "$f" +%H)
  [ "$O" -ge 12 ] && [ ! -f "/srv/ulivo/giornaliere/$G.jpg" ] && cp "$f" "/srv/ulivo/giornaliere/$G.jpg"
done
echo "   verticali: $(ls /srv/ulivo/verticali | wc -l) · foto del giorno: $(ls /srv/ulivo/giornaliere | grep -vc verticale)"

echo "== 3. Time-lapse: orizzontale, quadrato e verticale"
cat > /usr/local/bin/ulivo-timelapse <<'SCR'
#!/bin/bash
# Uso: ulivo-timelapse [giorni] [nome]   (predefiniti: 7, data di oggi)
GIORNI=${1:-7}; NOME=${2:-$(date +%Y-%m-%d)}; WEB=/var/www/ulivo; OUT=$WEB/timelapse
mkdir -p $OUT
diurne() {  # elenca in $2 le foto di giorno (a colori, non troppo scure) della cartella $1
  local n=0
  for f in $(find "$1" -name '*.jpg' -mtime -$GIORNI | sort); do
    v=$(convert "$f" -resize 200x -colorspace HSL -format '%[fx:mean.g] %[fx:mean.b]' info: 2>/dev/null)
    s=${v% *}; l=${v#* }
    awk "BEGIN{exit !($s > 0.05 && $l > 0.18)}" || continue   # niente notte (infrarossi) né alba/tramonto troppo bui
    n=$((n+1)); ln -sf "$f" $(printf "$2/%05d.jpg" $n)
  done
  echo $n
}
T=$(mktemp -d); n=$(diurne /srv/ulivo/fotogrammi $T)
if [ "$n" -lt 24 ]; then echo "Troppe poche foto di giorno ($n)"; rm -rf $T; exit 0; fi
ffmpeg -loglevel error -y -framerate 24 -i $T/%05d.jpg -vf "scale=1920:-2,deflicker=size=5" -c:v libx264 -preset veryfast -crf 27 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -movflags +faststart $OUT/$NOME.mp4
ffmpeg -loglevel error -y -framerate 24 -i $T/%05d.jpg -vf "crop=ih:ih,scale=1080:1080,deflicker=size=5" -c:v libx264 -preset veryfast -crf 27 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -movflags +faststart $OUT/$NOME-quadrato.mp4
rm -rf $T
V=$(mktemp -d); nv=$(diurne /srv/ulivo/verticali $V)
if [ "$nv" -ge 24 ]; then
  ffmpeg -loglevel error -y -framerate 24 -i $V/%05d.jpg -vf "scale=1080:1920,deflicker=size=5" -c:v libx264 -preset veryfast -crf 27 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -movflags +faststart $OUT/$NOME-verticale.mp4
fi
rm -rf $V
if [ "${2:-}" = "" ]; then
  cp $OUT/$NOME.mp4 $OUT/ultimo.mp4; cp $OUT/$NOME-quadrato.mp4 $OUT/ultimo-quadrato.mp4
  [ -f $OUT/$NOME-verticale.mp4 ] && cp $OUT/$NOME-verticale.mp4 $OUT/ultimo-verticale.mp4
  echo "$NOME" > $OUT/ultimo.txt
fi
echo "Time-lapse $NOME: $n fotogrammi orizzontali, $nv verticali"
SCR
chmod +x /usr/local/bin/ulivo-timelapse

echo "== 4. Prova adesso (non tocca quello di domenica)"
/usr/local/bin/ulivo-timelapse 7 prova
ls -la $WEB/timelapse | grep prova || true
echo
echo "FATTO. Video di prova:"
echo "  stream.liguira.it/ulivo/timelapse/prova.mp4"
echo "  stream.liguira.it/ulivo/timelapse/prova-quadrato.mp4"
echo "  stream.liguira.it/ulivo/timelapse/prova-verticale.mp4"
