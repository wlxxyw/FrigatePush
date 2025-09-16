#!/bin/sh
# 执行初始化脚本
INIT_DIR=/init.d
if [ -d "$INIT_DIR" ];then
  find "$INIT_DIR" -maxdepth 1 -type f -executable | sort | while read -r script; do
    echo "executing $script..."
    "$script" # 前台执行命令
  done
fi
# 执行job脚本
JOB_DIR=/job.d
if [ -d "$JOB_DIR" ];then
  find "$JOB_DIR" -maxdepth 1 | sort | while read -r item; do
    if [ -f "$item" ] && [ -x "$item" ]; then
      echo "executing $item..."
      (cd "$JOB_DIR" && "./$(basename "$item")") & # 后台执行命令
    elif [ -d "$item" ]; then
      executable=$(find "$item" -maxdepth 1 -type f \( -name "main.*" -o -name "index.*" \) -executable | head -n 1)
      if [ -n "$executable" ]; then
        echo "executing $executable..."
        (cd "$item" && "./$(basename "$executable")") & # 后台执行命令
      fi
    fi
  done
fi
echo "All jobs started, keeping container alive..."
#防止容器退出
tail -f /dev/null
