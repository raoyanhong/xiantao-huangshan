# xiantao-huangshan
仙桃黄鳝一张图

## 处置看板无人机历史视频

处理中「历史视频」和已办结「视频」共用青鸟云录像接口。首次打开录像页签时从账号授权的录像目录随机抽取三到四条，跳过失效地址，同一次打开期间保留抽取结果。同屏显示两条，可以左右切换。视频显示录制日期，静音自动循环播放。

### 配置与部署

在 `public/config.js` 的 `video.uavHistory` 中配置青鸟云服务地址、账号、密码及 `clientId`。浏览器直接访问青鸟云，配置随静态文件公开。运行 `pnpm build` 后部署完整的 `dist`，部署后也可在 `dist/config.js` 调整连接配置。

### 青鸟云鉴权和自动续期

- 浏览器调用 `POST /openapi/v1/login` 获取 Token，通过 `POST /openapi/team/v1/getTeams` 获取授权团队，再按 `teamCode` 调用 `POST /openapi/data/v1/getVideoByTeamCode` 分页读取录像。页面缓存目录五分钟，并通过媒体小范围请求跳过失效地址。
- `7100` 环境实测 `Authorization` 直接发送原始 Token，同时发送文档给出的驼峰 `clientId`。文档里的 `Bearer ` 前缀在该环境返回 401。
- Token 固定有效期 **7 天**，连续 **6 小时**无鉴权请求会失效。页面打开期间每 **4 小时**尝试保活，达到期限或收到 401 时自动登录并重试一次。
- 同源标签页复用浏览器保存的会话，支持 Web Locks 的浏览器会合并跨标签页的重新登录。不同浏览器或设备用同一账号登录，仍可能使彼此的 Token 失效。

[青鸟云 OpenAPI V3.1.0](https://www.threebluebird.com:6699/web/#/697951922/248880592)
