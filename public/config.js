/**
 * 运行时配置（生产包默认值）。
 * 部署后可直接编辑 dist/config.js，刷新页面即生效，无需重新构建。
 * 所有字段缺失、留空或文件损坏时，应用回落到 src/config/env.ts 里的内置默认值，不会白屏。
 *
 * ⚠ HTTPS 部署注意：
 * 本文件中的地图、直播、接口地址默认仍是 HTTP。若页面以 HTTPS 访问，浏览器会拦截
 * HTTP 资源（混合内容），需由部署侧配置同源 HTTPS 反代，并把对应地址改成反代地址。
 * 需要人工确认/填写的项已在注释中标注「部署时确认」，不要直接使用未经确认的地址。
 */
window.__APP_CONFIG__ = {
  /* ─────────── 一、数据与跳转 ─────────── */
  // 黄鳝一张图只读接口基址
  hsApiBaseUrl: 'http://59.208.239.156:18018/apihs/v1',
  // 仅「可映射模块」走真实接口，请求失败自动回退本地数据，不会白屏。
  useHsApi: true,
  // 「回到首页」整页跳转地址（省门户）。
  portalUrl: 'http://59.208.239.156:18018/cockpit/',

  /* ─────────── 一·二、仙政通登录权限控制 ─────────── */
  auth: {
    // 是否启用鉴权：部署到 18018 同源下必须为 true。
    // 本地 dev 构建自动跳过（跨端口无法携带 SSO Cookie），无需改动此项。
    enabled: true,
    // 无权限时整页跳转的仙政通登录入口（target=hssite 为服务端已注册应用）。
    loginUrl: 'http://59.208.239.156:18018/sso/?target=hssite',
    // 权限判定接口（相对路径，须与页面同源）。200 + code=0 表示有权限；401 表示未登录。
    // 登录态由服务端 HttpOnly Cookie XIANTAO_SSO_SESSION 承载，前端不读取、不存储。
    userApi: '/sso/user',
    // 退出登录：同域 POST，须带 X-SSO-Logout:1 请求头，后端销毁会话并删除 HttpOnly Cookie。
    logoutUrl: '/sso/logout',
  },

  /* ─────────── 二、地图服务 ─────────── */
  map: {
    // 地图网关访问 token，自动拼接到瓦片请求。默认同下
    token: 'tip-token-dba86ed9c647bedef0136dfd5a2ba371',
    // 全国影像 WMTS 地址
    imageryUrl:
      'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/ef6e6c5436bd713bcdc8c11a70db7ab5/ngcc/yx/img_c/wmts',
    // 全国影像图层名
    imageryLayer: 'img',
    // 影像注记 WMTS 地址
    imageryAnnotationUrl: 'http://59.255.48.160:81/cia_c/wmts?',
    // 仙桃 2026 年 0.5m 影像 WMTS 地址
    xtWmtsUrl:'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/a1210f780ecd2d171aea053601f837a6/server/rest/services/xiantao2026_0d5m/MapServer/WMTS',
    // 仙桃 0.5m 影像图层名
    xtLayer: 'xiantao2026_0d5m',
    // 图层管理「国土空间」分组的目录服务
    // 地址自带 token 时必须设 useMapToken: false，避免注入 map.token。
    catalogLayers: [
      {
        id: 'catalog-service-423',
        name: '永久基本农田（国家节点）',
        color: '#A97142',
        source: '国家节点',
        service: {
          type: 'wmts',
          url: 'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/e5051bc851c8ba5c9a7cafe16ca09416/ngcc/gh/yjjbnt_20251202/{z}/{y}/{x}?token=tip-token-b80a90488a9021507d6c787b4d06b8d8',
          layer: 'yjjbnt_20251202',
          matrixSet: 'defaulto28mm',
          style: 'default',
          format: 'image/png',
          maximumLevel: 20,
        },
        useMapToken: false,
      },
    ],
    // 图数融合：乡镇街服务同时供市界、区划筛选及镇街边线使用，所有图层按边线绘制。
    administrativeLayers: [
      {
        id: "szggjcss-layer-538a44cd10dc2a",
        name: "专属管理区域（图数融合）",
        service: {
          type: "wfs",
          url: "http://59.208.239.137:80/agserver/topp/ows/wfs",
          typeName: "topp:专署管理区域",
          version: "1.0.0",
          outputFormat: "application/json",
          srsName: "EPSG:4490",
          color: "#682ED4",
        },
        useMapToken: false,
      },
      {
        id: "szggjcss-layer-4185b55caa5c5b",
        name: "社区居村（图数融合）",
        service: {
          type: "wfs",
          url: "http://59.208.239.137:80/agserver/topp/ows/wfs",
          typeName: "topp:a_vil_a",
          version: "1.0.0",
          outputFormat: "application/json",
          srsName: "EPSG:4490",
          color: "#2E81D4",
        },
        useMapToken: false,
      },
      {
        id: "szggjcss-layer-b4711bcfa70246",
        name: "社区网格（图数融合）",
        service: {
          type: "wfs",
          url: "http://59.208.239.137:80/agserver/topp/ows/wfs",
          typeName: "topp:xzqh_sqwg(1)",
          version: "1.0.0",
          outputFormat: "application/json",
          srsName: "EPSG:4490",
          color: "#D42EB8",
        },
        useMapToken: false,
      },
      {
        id: "szggjcss-layer-0903ffe1f02cf4",
        name: "区县行政区划（图数融合）",
        service: {
          type: "wfs",
          url: "http://59.208.239.137:80/agserver/topp/ows/wfs",
          typeName: "topp:a_cou_a",
          version: "1.0.0",
          outputFormat: "application/json",
          srsName: "EPSG:4490",
          color: "#33D42E",
        },
        useMapToken: false,
      },
      {
        id: "szggjcss-layer-a2c12f39323abf",
        name: "市州区划（图数融合）",
        service: {
          type: "wfs",
          url: "http://59.208.239.137:80/agserver/topp/ows/wfs",
          typeName: "topp:a_pre_a",
          version: "1.0.0",
          outputFormat: "application/json",
          srsName: "EPSG:4490",
          color: "#2ED46D",
        },
        useMapToken: false,
      },
      {
        id: "szggjcss-layer-4717a8ed241ddf",
        name: "中心城区范围线（图数融合）",
        service: {
          type: "wfs",
          url: "http://59.208.239.137:80/agserver/topp/ows/wfs",
          typeName: "topp:中心城区范围线",
          version: "1.0.0",
          outputFormat: "application/json",
          srsName: "EPSG:4490",
          color: "#D4392E",
        },
        useMapToken: false,
      },
      {
        id: "szggjcss-layer-9ce73cc10b2a99",
        name: "乡镇街（图数融合）",
        service: {
          type: "wfs",
          url: "http://59.208.239.137:80/agserver/topp/ows/wfs",
          typeName: "topp:a_tow_a",
          version: "1.0.0",
          outputFormat: "application/json",
          srsName: "EPSG:4490",
          color: "#2ED470",
        },
        useMapToken: false,
      },
    ],
    // 矢量底图瓦片模板
    vectorTileUrl:'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/541b1203ccce8ca0c49d2564147ad2c5/hbslys/wmts/WMTS/1.0.0/GetTile/public.hbslys/public.hbslys_Matrix_1/{z}/{y}/{x}.pbf',
    // 矢量底图 sprite 符号地址
    vectorSpriteUrl:'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/541b1203ccce8ca0c49d2564147ad2c5/hbslys/wmts/WMTS/1.0.0/GetSymbol/hbqp.hbslys/sprite',
    // 矢量底图 glyphs 字体地址
    vectorGlyphsUrl:'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/541b1203ccce8ca0c49d2564147ad2c5/hbztk/fls/{fontstack}/{range}.pbf',
    // 矢量注记 WMTS 地址
    vectorAnnotationUrl:'http://59.255.48.160:81/cva_c/wmts?',
    // 矢量瓦片尺寸
    vectorTileSize: 512,
    // 矢量瓦片矩阵层级偏移
    vectorMatrixOffset: 0,
    /* ── 市域立体侧壁（与数智仙桃一张图同款屏幕空间台座）── */
    // enabled：是否绘制渐变侧壁与青色市界描边；thickness：侧壁视觉厚度（屏幕像素，最大 80，正俯视时自动变薄）
    plateau: {
      enabled: true,
      thickness: 24,
    },
    /* ── 相机初始视角── */
    camera: {
      longitude: 113.4,
      latitude: 30.19,
      height: 130000,
    },
  },

  /* ─────────── 三、无人机实时直播 ─────────── */
  video: {
    // 无人机 HTTP-FLV 实时流地址（绝对地址或同源路径均可）。
    uavLiveUrl:'https://www.threebluebird.com:6080/live/uav_1581F8HGX254M00A09SR.live.flv?vhost=__defaultVhost__',
    uavLiveProxy: '',

    // 历史录像由浏览器直连青鸟云，这组配置随站点公开。
    uavHistory: {
      baseUrl: 'https://www.threebluebird.com:7100',
      account: 'yizhangtu',
      password: 'yizhangtu@2026',
      clientId: 'e5cd7e4891bf95d1d19206ce24a7b32e',
    },

    // ── 视频监控（企业详情 HLS 取流）────────────────────────────
    baseUrl: 'http://59.208.239.156:18018',
    treeCode: '0',
  },

  /* ─────────── 四、尾水监测 IoT 平台 ─────────── */
  iotTailWater: {
    baseUrl: 'https://iot.whxph.com:44300/XPHapiv2',
    // 尾水监测账号
    username: '仙桃尾水监测',
    password: '123456',
  },

  /* ─────────── 五、水质监测（物联水站设备） ─────────── */
  iotWaterQuality: {
    baseUrl: 'http://59.208.239.156:18018',
    productName: '水站监测设备',
    enabled: true,
  },

  /* ─────────── 六、气象服务 ─────────── */
  weather: {
    // 实时预报接口；浏览器无法直连外网时改为内网同源反代地址。
    baseUrl: 'https://api.open-meteo.com/v1/forecast',
    location: '仙桃市',
    latitude: 30.3615,
    longitude: 113.4539,
  },
};
