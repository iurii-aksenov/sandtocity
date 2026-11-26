#!/bin/zsh
# frames of the Dubai, north and east places with the tone, into the worktree's own public/ (nothing published)
W=/Users/iaksenov/Documents/projects/sandtocity/_worktrees/tone/pipeline; P=/Users/iaksenov/Documents/projects/sandtocity/code/pipeline/.venv/bin/python
cd $W; export PYTHONDONTWRITEBYTECODE=1
for p in hatta khor_fakkan khor_kalba fujairah_port dibba wadi_wurayah uaq_creek rak_old_town rak_marjan mina_al_arab rak_farms jebel_jais; do
  nice -n 10 $P scripts/export_web_samples.py --only $p 2>&1 | grep -E "→ $p|Error|error"
done
echo "frames done $(date +%T)"
