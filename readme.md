RK3568 拥有一颗npu，刚好可以用来做监控的识别工作。可以支持至少一路1080P的视频监控。
不知道干什么用的x2盒子/oec/oect/荐片盒子又找到用处了
前提：
1. 参照 [官方文档1](https://docs.frigate-cn.video/frigate/hardware#rockchip-%E5%B9%B3%E5%8F%B0) [官方文档2](https://docs.frigate-cn.video/frigate/installation#rockchip-platform)
部署流程：(初期测试阶段，不必使用 127.0.0.1:prot:prot 形式的端口映射)
1. 单独部署frigate, mqtt, 做好相关配置
2. 部署gotify，创建一个app-token(如果不使用 gotify 跳过这一步)
3. 部署nginx，测试各项目的路由转发功能，以及公网访问能力(主要是/gotify与/snapshot路由)（注意nginx使用host网络模式才可以使用 127.0.0.1:port 转发到各容器）
4. 调整job项目下脚本参数，部署 job，测试整体流程

> gotify推送消息到手机app上需要服务能够在公网访问（/gotify路由），消息体携带的是图片的链接，也需要公网访问才能加载图片（/snapshot路由）

效果如下
![截图](./screenshot.jpg)