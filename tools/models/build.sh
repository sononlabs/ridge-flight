#!/bin/sh
# 두 단계 모델을 함께 굽는다.  sh tools/models/build.sh [이름,이름]
export PYTHONIOENCODING=utf-8 PYTHONUTF8=1; B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"; cd "$(dirname "$0")/../.."
for s in hi lo; do "$B" -b --factory-startup -P tools/models/build.py -- $s $1 2>&1 | grep -E "꼭짓점|저장|Error|error|line|Trace" & done; wait
