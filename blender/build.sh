#!/usr/bin/env bash
# Run one of the Blender scripts: ./blender/build.sh [greybox|realism] [options]
# Extra Python packages live in .blender-python, so nothing is installed system-wide.
set -euo pipefail
cd "$(dirname "$0")/.."
script=greybox
if [ $# -gt 0 ] && [ -f "blender/$1.py" ]; then script=$1; shift; fi
if [ ! -d .blender-python/PIL ] || [ ! -d .blender-python/numpy ] || [ ! -d .blender-python/contourpy ]; then
  uv pip install --python /usr/bin/python3 --target .blender-python numpy pillow contourpy
fi
export PYTHONPATH="$PWD/.blender-python"
if [ ! -d assets/generated ] || [ blender/artwork.py -nt assets/generated/wall_diff.jpg ] \
  || [ blender/thinkpad_layout.py -nt assets/generated/wall_diff.jpg ] || [ blender/keyboards.py -nt assets/generated/wall_diff.jpg ] || [ blender/books.py -nt assets/generated/wall_diff.jpg ] || [ blender/courses.py -nt assets/generated/wall_diff.jpg ] || [ blender/pins.py -nt assets/generated/wall_diff.jpg ]; then
  /usr/bin/python3 blender/artwork.py
fi
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P "blender/$script.py" -- "$@"
case " $* " in
  *" --export "*) node scripts/compress-model.mjs public/room/models/realism.glb assets/models/realism.glb && rm public/room/models/realism.glb && node scripts/pack-room.mjs ;;
esac
case " $* " in
  *" --bake "* | *" --probes "*) node scripts/pack-light.mjs ;;
esac
