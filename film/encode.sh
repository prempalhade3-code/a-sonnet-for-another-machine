# X-ready master: H.264 High, 1080p30 CFR, yuv420p bt709, AAC-LC 48 kHz
D=178.6; O="A Sonnet for Another Machine.mp4"
ffmpeg -v error -y -framerate 30 -start_number 0 -i film/frames/%05d.jpg -i film/audio/mix.wav -t $D \
 -vf "scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p,setsar=1" -r 30 -fps_mode cfr \
 -c:v libx264 -preset slow -profile:v high -level 4.1 -b:v 10M -maxrate 12M -bufsize 20M -bf 2 -g 60 -keyint_min 30 -flags +cgop -aq-mode 3 \
 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
 -c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart -metadata title="A Sonnet for Another Machine" "$O"
ffprobe -v error -show_entries stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,bit_rate,sample_aspect_ratio,field_order,sample_rate,channels,duration -show_entries format=duration,size,bit_rate -of default=nw=1 "$O"
ffmpeg -hide_banner -i "$O" -vf "blackdetect=d=0.03:pix_th=0.06:pic_th=0.97,freezedetect=n=0.0003:d=0.4" -af "ebur128=peak=true,silencedetect=n=-50dB:d=0.5" -f null - 2>&1 | grep -E "black_|freeze_|silence_|I:|Peak:|LRA:" 
