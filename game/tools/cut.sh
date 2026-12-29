#!/bin/sh
# Turns a Kling film into a game pack: tools/cut.sh <film.mp4> <id> "<first>-<last> ..." [width] [crf]
# Ranges are frames at 24 fps, last one excluded; "10-40@1.5" plays that piece faster. Sound is cut with the picture, 12 ms fades hide the joins.
set -e; IN=$1; ID=$2; R=$3; W=${4:-720}; Q=${5:-33}; F=""; V=""; n=0
for r in $R; do x=1; case $r in *@*) x=${r#*@}; r=${r%@*};; esac; a=${r%-*}; b=${r#*-}; s=$(awk "BEGIN{printf \"%.5f\",$a/24}"); e=$(awk "BEGIN{printf \"%.5f\",$b/24}"); l=$(awk "BEGIN{printf \"%.5f\",($b-$a)/24/$x-0.012}")
F="$F[0:v]trim=start_frame=$a:end_frame=$b,setpts=(PTS-STARTPTS)/$x,fps=24[v$n];[0:a]atrim=$s:$e,asetpts=PTS-STARTPTS,atempo=$x,afade=t=in:d=0.012,afade=t=out:st=$l:d=0.012[a$n];"; V="$V[v$n][a$n]"; n=$((n+1)); done
[ "$(ffprobe -v error -select_streams v -show_entries stream=width -of csv=p=0 "$IN" | tr -d ,)" -ge "$W" ] && SH="" || SH=",unsharp=5:5:0.6"
mkdir -p "$(dirname "$0")/../packs/cut"
ffmpeg -v error -y -i "$IN" -filter_complex "$F${V}concat=n=$n:v=1:a=1[v][a];[v]scale=$W:-2:flags=lanczos$SH[vo];[a]alimiter=limit=0.9:level=true[ao]" -map "[vo]" -map "[ao]" -r 24 -pix_fmt yuv420p -c:v libvpx-vp9 -crf "$Q" -b:v 0 -deadline good -cpu-used 4 -row-mt 1 -tile-columns 2 -threads 8 -g 48 -c:a libopus -b:a 112k "$(dirname "$0")/../packs/cut/$ID.webm"
