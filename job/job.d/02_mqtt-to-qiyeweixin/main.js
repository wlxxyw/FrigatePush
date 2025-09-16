#!/usr/bin/node
//注意 要给该文件添加 可执行权限 chmod +x
const mqtt = require("mqtt");
const axios = require("axios");
const fs = require('fs');
const crypto = require('crypto');

// ==== 配置部分 ====
const MQTT_URL = "mqtt://mqtt:1883"; //容器间通信
const MQTT_USERNAME = "MQTT_USERNAME"; 
const MQTT_PASSEORD = "MQTT_PASSEORD";
const STORAGE_CLIPS_PREFIX = "/storage/clips";
const WEBHOOK_KEY="QI_YE_WEI_XIN_WEBHOOK_KEY"

function startFrigateEventListener() {
    const clientId = "mqtt2webhook-job";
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
                //const snapshotPath = `${STORAGE_CLIPS_PREFIX}/${event.camera}-${event.id}-clean.png`;
                const snapshotPath = `${STORAGE_CLIPS_PREFIX}/${event.camera}-${event.id}.jpg`;
                const buffer = fs.readFileSync(snapshotPath);
                const md5 = crypto.createHash('md5').update(buffer).digest('hex');
                const base64 = buffer.toString('base64');
                const msgJson = {
                    "msgtype": "image",
                    "image": {
                        "base64": base64,
                        "md5": md5
                    }
                };
                await axios.post(`https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=${WEBHOOK_KEY}`, msgJson, {
                    headers: { "Content-Type": "application/json" }
                });
                console.log(`📤 Sent snapshot of event ${event.id} to QiYeWeiXin`);
            }
        } catch (err) {
            console.log("❌ Error processing event:", err.message);
        }
    });
}
startFrigateEventListener();
