#!/bin/zsh
# frames of every place with the tone, into the worktree's own public/ (nothing published), after the layer queue
W=/Users/iaksenov/Documents/projects/sandtocity/_worktrees/tone/pipeline; P=/Users/iaksenov/Documents/projects/sandtocity/code/pipeline/.venv/bin/python
while pgrep -f "fine/chain[0-9a-z]*.sh|wk/refade.py" >/dev/null; do sleep 120; done
cd $W; export PYTHONDONTWRITEBYTECODE=1
for p in $($P -c "import sys; sys.path.insert(0,'scripts'); from export_web_samples import STORY; print(*STORY)"); do
  nice -n 10 $P scripts/export_web_samples.py --only $p 2>&1 | grep "→ $p"
done
echo "frames done $(date +%T)"
