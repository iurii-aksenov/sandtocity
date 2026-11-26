#!/bin/zsh
# frames of the 17 Abu Dhabi places, into the worktree's own public/ (nothing published)
W=/Users/iaksenov/Documents/projects/sandtocity/_worktrees/tone/pipeline; P=/Users/iaksenov/Documents/projects/sandtocity/code/pipeline/.venv/bin/python
cd $W; export PYTHONDONTWRITEBYTECODE=1
for p in abu_dhabi_corniche saadiyat yas_island al_ain masdar_city mussafah ruwais sir_bani_yas liwa al_wathba jubail jebel_hafeet khalifa_port noor_solar barakah bu_tinah umm_al_zumul; do
  nice -n 10 $P scripts/export_web_samples.py --only $p 2>&1 | grep -E "→ $p|Error|error"
done
echo "frames done $(date +%T)"
