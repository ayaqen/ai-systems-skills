#!/usr/bin/env sh
exec node "$(dirname "$0")/tools/skill-index.mjs" --validate
