#!/usr/bin/env bash
set -euo pipefail

# 将 custom/ 幂等同步到目标服务器（零硬编码地址与私钥路径）
# 用法：
#   REMOTE_HOST="ubuntu@your-server" SSH_KEY="$HOME/.ssh/your_key" ./deploy.sh
#   REMOTE_HOST="my-ssh-alias" REMOTE_DIR="/opt/new-api/custom" ./deploy.sh

REMOTE_HOST="${REMOTE_HOST:?请通过环境变量 REMOTE_HOST 指定 SSH 目标（例如 ubuntu@example.com）}"
REMOTE_DIR="${REMOTE_DIR:-/opt/new-api/custom}"
SSH_KEY="${SSH_KEY:-}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=15)
if [[ -n "$SSH_KEY" ]]; then
  SSH_OPTS+=(-i "$SSH_KEY")
fi

echo "==> 同步 custom/ 至 ${REMOTE_HOST}:${REMOTE_DIR}"
ssh "${SSH_OPTS[@]}" "$REMOTE_HOST" "sudo install -d -m 0755 '${REMOTE_DIR}' '${REMOTE_DIR}/bg'"
export COPYFILE_DISABLE=1
tar -C "${SCRIPT_DIR}/custom" -cf - . \
  | ssh "${SSH_OPTS[@]}" "$REMOTE_HOST" "sudo tar -C '${REMOTE_DIR}' -xf - && sudo chown -R root:root '${REMOTE_DIR}' && sudo find '${REMOTE_DIR}' -type d -exec chmod 0755 {} + && sudo find '${REMOTE_DIR}' -type f -exec chmod 0644 {} +"

echo "==> 校验并平滑重载 Nginx"
ssh "${SSH_OPTS[@]}" "$REMOTE_HOST" "sudo nginx -t && sudo systemctl reload nginx"
echo "==> 部署完成（若修改了 CSS/JS，记得同步递增 Nginx sub_filter 中的 ?v= 版本号）"
