#!/usr/bin/env bash
# data/{dubai,north,east,abu_dhabi} → Google Drive (adds and updates, deletes nothing), then a size check.
cd "$(dirname "$0")/../.."
log='!Temp/drive/drive.log'
for r in dubai north east abu_dhabi; do
  echo "copy $r start $(date +%H:%M)"
  rclone copy data/$r gdrive:sandtocity-media/data/$r --transfers 4 --checkers 8 --drive-chunk-size 32M --timeout 90s --contimeout 30s --low-level-retries 20 --retries 5 --bwlimit "08:00,150k 00:30,off" \
    --stats 60s --stats-one-line --log-file "$log" --log-level NOTICE --stats-log-level NOTICE
  echo "copy $r rc=$? $(date +%H:%M)"
done
for r in dubai north east abu_dhabi; do
  rclone check data/$r gdrive:sandtocity-media/data/$r --one-way --size-only >> "$log" 2>&1
  echo "check $r rc=$? $(date +%H:%M)"
done
echo "all done $(date +%H:%M)"
