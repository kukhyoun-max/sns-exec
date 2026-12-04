#!/usr/bin/env bash
# 실장 요약 보드 빌드: page.html → index.html(실제 배포본)
#   bash build.sh            → index.html: 보드 서버에서 받아 계산(API 주소는 sns-board/build.sh에서 읽음)
#   bash build.sh sample <sns.json> <out.html> → 시안: 그 sns.json으로 계산한 값을 넣은 한 장
set -e
cd "$(dirname "$0")"
if [ "$1" = sample ]; then
  node -e "
const fs=require('fs');const m=require('./model.js')(JSON.parse(fs.readFileSync(process.argv[1],'utf8')));m.sample='시안 · '+m.updated+' 기록의 실제 데이터로 계산한 값이에요.';
const j=JSON.stringify(m).replace(/</g,'\\\\u003c');fs.writeFileSync(process.argv[2],fs.readFileSync('page.html','utf8').replace('__MODEL__',()=>j).replace('__RUNTIME__',''));" "$2" "$3"
  exit 0
fi
API=$(sed -n 's/^API_URL="\(.*\)"$/\1/p' "../../../sns-board/build.sh")
[ -n "$API" ] || { echo "API 주소를 못 찾음"; exit 1; }
node -e "
const fs=require('fs');const rt='<script>window.EXEC_API='+JSON.stringify(process.argv[1])+';</script>\n<script>'+fs.readFileSync('model.js','utf8')+'</script>';
fs.writeFileSync('index.html',fs.readFileSync('page.html','utf8').replace('<script id=\"data\" type=\"application/json\">__MODEL__</script>','').replace('__RUNTIME__',()=>rt));" "$API"
echo "index.html 만듦"
