# 换源
echo "使用aliyun软件源"
sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories
# 安装软件
apk add nodejs npm
# 设置 npm源
#echo "使用淘宝npm镜像源"
npm config set registry http://registry.npm.taobao.org
# cd到工作目录，执行 install package
cd /job.d/01_mqtt-to-gotify && /usr/bin/npm install
