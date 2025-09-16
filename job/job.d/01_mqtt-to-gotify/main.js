#!/usr/bin/node
//注意 要给该文件添加 可执行权限 chmod +x
const mqtt = require("mqtt");
const axios = require("axios");

// ==== 配置部分 ====
const GOTIFY_URL = "http://gotify:80"; //容器间通信
const GOTIFY_TOKEN = "<GOTIFY_APP_TOKEN>"; //先在gotify页面中创建一个app，这里填入 app-token，不是 client-token
const MQTT_URL = "mqtt://mqtt:1883"; //容器间通信
const MQTT_USERNAME = "MQTT_USERNAME"; 
const MQTT_PASSEORD = "MQTT_PASSEORD";
const NGINX_URL_PREFIX = "https://service.example.org/snapshot"; // 注意这里就是 nginx中配置的 对监控截图文件夹的转发 的外网访问路径

function startFrigateEventListener() {
    const clientId = "mqtt2gotify-job";
    const client = mqtt.connect(MQTT_URL, {
        clientId,
        clean: true,
        connectTimeout: 4000,
        username: MQTT_USERNAME,
        password: MQTT_PASSEORD,
        reconnectPeriod: 1000,
    });

    client.on("connect", () => {
        console.log("✅ Connected to MQTT");
        client.subscribe(["frigate/events"], () => {
            console.log(`Subscribe to topic 'frigate/events'`);
        });
    });
    // 主要方法 监听mqtt 并将消息发送到 gotify 
    // 可修改此部分 将消息推送到推送到其他服务 比如企业微信机器人 微信消息通知 短信平台 等等
    client.on("message", async (topic, message) => {
        try {
            const payload = JSON.parse(message.toString());
            const before = payload.before;
            const after = payload.after;
            if ( //为了防止频繁推送 仅在一次事件推送一次(刚产生snapshot时的那一次)
                payload.type === "update" &&
                (!before?.has_snapshot) &&
                after?.has_snapshot
            ) {
                const event = payload.after;
                //const snapshotUrl = `${NGINX_URL_PREFIX}/${event.camera}-${event.id}-clean.png`;
                const snapshotUrl = `${NGINX_URL_PREFIX}/${event.camera}-${event.id}.jpg`;
                const msgJson = {
                    title: `Frigate Alert`,
                    message: `## 📡Camera: ${event.camera} Label: ${event.label}\n![snapshot](${snapshotUrl})`,
                    priority: 3,
                    extras: { //参考 https://gotify.net/docs/msgextras
                        "client::display": {
                            "contentType": "text/markdown" //让 message 里的内容用 Markdown 渲染
                        },
                        "client::notification": {
                            "bigImageUrl": snapshotUrl, //在通知中显示一个大图
                            "click": {
                                "url": snapshotUrl //通知被点击时跳转到某个链接
                            }
                        },
                        "android::action": {
                            "onReceive": {"intentUrl": snapshotUrl} //在安卓客户端通知被点击时跳转到某个链接
                        }
                    }
                };
                await axios.post(`${GOTIFY_URL}/message?token=${GOTIFY_TOKEN}`, msgJson, {
                    headers: { "Content-Type": "application/json" }
                });
                console.log(`📤 Sent snapshot of event ${event.id} to Gotify`);
            }
        } catch (err) {
            console.log("❌ Error processing event:", err.message);
        }
    });
}
startFrigateEventListener();
