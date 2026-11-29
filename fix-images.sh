cd public/images
mkdir -p _old-svg
for svg in *.svg; do
  n="${svg%.svg}"; src=""
  if [ -f "$n" ]; then src="$n"
  elif [ -d "$n" ]; then src=$(find "$n" -maxdepth 1 -type f ! -name '.*' | head -1)
  else for e in jpg jpeg png webp; do [ -f "$n.$e" ] && { src="$n.$e"; break; }; done
  fi
  [ -z "$src" ] && { echo "KEEP drawing: $n (no new picture)"; continue; }
  t=$(file -b --mime-type "$src")
  case "$t" in
    image/jpeg) ext=jpg;; image/png) ext=png;; image/webp) ext=webp;;
    image/heic|image/heif|image/tiff|image/gif|image/bmp) ext=jpg; sips -s format jpeg "$src" --out "$n.conv.jpg" >/dev/null && src="$n.conv.jpg";;
    *) echo "SKIP $n: it is $t, not a picture"; continue;;
  esac
  cp "$src" "$n.new.$ext"
  [ -f "$n" ] && rm "$n"; [ -d "$n" ] && mv "$n" "_old-svg/$n-folder"
  for e in jpg jpeg png webp; do [ -f "$n.$e" ] && rm "$n.$e"; done
  rm -f "$n.conv.jpg"; mv "$n.new.$ext" "$n.$ext"; mv "$svg" _old-svg/
  echo "OK $n -> $n.$ext"
done
cd ../..
