#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p data
curl -fsSL 'https://www.onetcenter.org/dl_files/database/db_31_0_json/occupation_data.json' -o data/onet-31.json
curl -fsSL 'https://lichess.org/api/player' -o data/lichess.json
curl -fsSL 'https://api.nobelprize.org/2.1/nobelPrizes?nobelPrizeYear=2020&yearTo=2026&limit=100' -o data/nobel.json
python3 scripts/import_boards.py data/additional-boards.json
