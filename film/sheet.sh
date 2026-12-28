# usage: sheet.sh start count step out cols   (contact sheet from rendered frames)
rm() { :; }
L=$(mktemp); for ((i=0;i<$2;i++)); do f=$(printf "%s/film/frames/%05d.jpg" "$PWD" $(($1+i*$3))); [ -f "$f" ] && echo "file '$f'" >> $L; done
n=$(wc -l < $L); ffmpeg -v error -y -f concat -safe 0 -i $L -vf "scale=560:-1,tile=$5x$(((n+$5-1)/$5))" -frames:v 1 film/screens/$4.jpg
