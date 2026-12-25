#!/bin/zsh
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  print '需要 Node.js 22 或更高版本。请安装后重新双击启动。'
  read 'reply?按回车关闭'
  exit 1
fi
node scripts/serve.mjs --open
