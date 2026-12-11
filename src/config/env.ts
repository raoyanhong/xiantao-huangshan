/**
 * 业务环境配置统一入口。
 * 全部取自运行时 public/config.js（window.__APP_CONFIG__），缺项用内置默认值兜底；
 */

/** 图层管理中的目录服务条目，字段与目录下发内容一致 */
export interface CatalogLayerItem {
  id: string
  name: string
  color: string
  source: string
  service: {
    type: 'wmts'
    url: string
    layer: string
    matrixSet: string
    style: string
    format: string
    /** 模板地址（{z}/{y}/{x}）的最大层级，默认 20 */
    maximumLevel?: number
  }
  useMapToken: boolean
}

export interface AdministrativeLayerItem {
  id: string
  name: string
  service: {
    type: 'wfs'
    url: string
    typeName: string
    version: string
    outputFormat: string
    srsName: string
    color: string
  }
  useMapToken: false
}

/** 市域立体侧壁（屏幕空间视觉台座） */
interface RuntimePlateauConfig {
  enabled?: unknown
  thickness?: unknown
}

interface RuntimeMapConfig {
  token?: unknown
  /** 立体侧壁开关与厚度，可由 config.js 覆盖 */
  plateau?: unknown
  /** 图层管理「国土空间」分组：目录服务 WMTS 列表，来自 config.js */
  catalogLayers?: unknown
  administrativeLayers?: unknown
  imageryUrl?: unknown
  imageryLayer?: unknown
  imageryAnnotationUrl?: unknown
  xtWmtsUrl?: unknown
  xtLayer?: unknown
  vectorTileUrl?: unknown
  vectorSpriteUrl?: unknown
  vectorGlyphsUrl?: unknown
  vectorAnnotationUrl?: unknown
  vectorTileSize?: unknown
  vectorMatrixOffset?: unknown
  camera?: unknown
}

interface RuntimeVideoConfig {
  uavLiveUrl?: unknown
  uavLiveProxy?: unknown
  uavHistory?: { baseUrl?: unknown; account?: unknown; password?: unknown; clientId?: unknown }
  /** 视频监控服务根地址（不含 /api 前缀）；留空表示同域 */
  baseUrl?: unknown
  /** 摄像头目录树编号，取流固定 domainId=1 */
  treeCode?: unknown
}

interface RuntimeIotTailWaterConfig {
  baseUrl?: unknown
  username?: unknown
  password?: unknown
}

interface RuntimeIotWaterQualityConfig {
  /** 水站监测设备水质列表服务根地址（不含 /api/v1/iot/water-quality） */
  baseUrl?: unknown
  /** productName 精确匹配值，产品改名时同步改这里 */
  productName?: unknown
  /** 是否启用真实接口；关闭时水质监测回退本地数据 */
  enabled?: unknown
}

interface RuntimeWeatherConfig {
  /** 气象预报接口完整地址（Open-Meteo 或同源反代） */
  baseUrl?: unknown
  /** 观测点名称 */
  location?: unknown
  latitude?: unknown
  longitude?: unknown
}

interface RuntimeAuthConfig {
  enabled?: unknown
  loginUrl?: unknown
  userApi?: unknown
  logoutUrl?: unknown
}

interface RuntimeConfig {
  portalUrl?: unknown
  /** 仙政通登录权限控制 */
  auth?: unknown
  /** 黄鳝一张图（xthsyzt）只读 API 基址 */
  hsApiBaseUrl?: unknown
  /** 是否启用黄鳝一张图真实接口（仅可映射模块生效） */
  useHsApi?: unknown
  map?: unknown
  video?: unknown
  /** 尾水监测 IoT 平台（服务器 B）账号与基址 */
  iotTailWater?: unknown
  /** 水站监测设备水质列表接口 */
  iotWaterQuality?: unknown
  /** 气象服务接口与观测点 */
  weather?: unknown
}

/** 内置默认值：与 public/config.js 中的默认配置保持一致 */
const DEFAULTS = {
  hsApiBaseUrl: 'http://59.208.239.156:18018/apihs/v1',
  // 真实业务数据优先：默认启用 xthsyzt 接口，失败时各模块自动回退本地数据
  useHsApi: true,
  portalUrl: 'http://59.208.239.156:18018/cockpit/',
  auth: {
    enabled: true,
    loginUrl: 'http://59.208.239.156:18018/sso/?target=hssite',
    userApi: '/sso/user',
    logoutUrl: '/sso/logout',
  },
  map: {
    token: 'tip-token-dba86ed9c647bedef0136dfd5a2ba371',
    imageryUrl:
      'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/ef6e6c5436bd713bcdc8c11a70db7ab5/ngcc/yx/img_c/wmts',
    imageryLayer: 'img',
    imageryAnnotationUrl: 'http://59.255.48.160:81/cia_c/wmts?',
    xtWmtsUrl:
      'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/a1210f780ecd2d171aea053601f837a6/server/rest/services/xiantao2026_0d5m/MapServer/WMTS',
    xtLayer: 'xiantao2026_0d5m',
    vectorTileUrl:
      'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/541b1203ccce8ca0c49d2564147ad2c5/hbslys/wmts/WMTS/1.0.0/GetTile/public.hbslys/public.hbslys_Matrix_1/{z}/{y}/{x}.pbf',
    vectorSpriteUrl:
      'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/541b1203ccce8ca0c49d2564147ad2c5/hbslys/wmts/WMTS/1.0.0/GetSymbol/hbqp.hbslys/sprite',
    vectorGlyphsUrl:
      'http://hubei.onemap.mnr.cegn.cn/tip-gateway/proxy/541b1203ccce8ca0c49d2564147ad2c5/hbztk/fls/{fontstack}/{range}.pbf',
    vectorAnnotationUrl: 'http://59.255.48.160:81/cva_c/wmts?',
    vectorTileSize: 512,
    vectorMatrixOffset: 0,
    longitude: 113.4,
    latitude: 30.19,
    height: 130000,
    // 与 cockpit 一致：默认 24 屏幕像素，乘观察倾角余弦
    plateau: { enabled: true, thickness: 24 },
  },
  video: {
    uavLiveUrl:
      'http://www.threebluebird.com:6080/live/uav_1581F8HGX254M00A09SR.live.flv?vhost=__defaultVhost__',
    // 留空表示直连；HTTPS 页面访问 HTTP 流时需在 config.js 配同源反代前缀
    uavLiveProxy: '',
    // 视频监控服务：/api/v1/video/cameras 与 /api/v1/video/preview-url 的基址
    baseUrl: 'http://59.208.239.156:18018',
    treeCode: '0',
  },
  iotTailWater: {
    // 服务器 B（已含 /XPHapiv2 前缀）；该服务已对前端开放 CORS
    baseUrl: 'https://iot.whxph.com:44300/XPHapiv2',
    // 尾水监测只读账号（部署后可在 dist/config.js 覆盖）
    username: '仙桃尾水监测',
    password: '123456',
  },
  iotWaterQuality: {
    // 水质服务根地址（实测 GET /api/v1/iot/water-quality 可达）；生产可改同源反代前缀
    baseUrl: 'http://59.208.239.156:18018',
    productName: '水站监测设备',
    enabled: true,
  },
  weather: {
    // Open-Meteo 免密钥预报接口；内网无法直连时改为同源反代地址
    baseUrl: 'https://api.open-meteo.com/v1/forecast',
    location: '仙桃市',
    latitude: 30.3615,
    longitude: 113.4539,
  },
}

/** 读取 public/config.js 挂到 window 上的运行时配置；缺失或格式错误时不影响启动 */
function readRuntimeConfig(): RuntimeConfig {
  const raw = (window as Window & { __APP_CONFIG__?: unknown }).__APP_CONFIG__
  if (raw === undefined) {
    console.info('[config] 未加载 config.js，使用内置默认配置')
    return {}
  }
  if (!raw || typeof raw !== 'object') {
    console.warn('[config] config.js 内容格式不正确，已回落到默认配置')
    return {}
  }
  return raw as RuntimeConfig
}

function pickString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') return value.trim().toLowerCase() !== 'false'
  return fallback
}

function pickNumber(value: unknown, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) ? num : fallback
}

/** 解析 config.js 的目录服务列表；缺字段或格式错误的条目直接跳过，不影响启动 */
function readCatalogLayers(value: unknown): CatalogLayerItem[] {
  if (!Array.isArray(value)) return []
  const result: CatalogLayerItem[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as Partial<CatalogLayerItem>
    const service = item.service
    if (typeof item.id !== 'string' || !item.id) continue
    if (typeof item.name !== 'string' || !item.name) continue
    if (!service || typeof service !== 'object') continue
    if (service.type !== 'wmts') continue
    if (typeof service.url !== 'string' || !service.url) continue
    if (typeof service.layer !== 'string' || !service.layer) continue
    result.push({
      id: item.id,
      name: item.name,
      color: pickString(item.color, '#A97142'),
      source: pickString(item.source, '目录服务'),
      service: {
        type: 'wmts',
        url: service.url,
        layer: service.layer,
        matrixSet: pickString(service.matrixSet, 'c'),
        style: pickString(service.style, 'default'),
        format: pickString(service.format, 'image/png'),
        maximumLevel: pickNumber(service.maximumLevel, 20),
      },
      useMapToken: typeof item.useMapToken === 'boolean' ? item.useMapToken : true,
    })
  }
  return result
}

/** 读取线上目录中的行政区划 WFS 配置，允许部署后调整服务地址。 */
function readAdministrativeLayers(value: unknown): AdministrativeLayerItem[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is AdministrativeLayerItem => {
    const service = item?.service
    return typeof item?.id === 'string' && !!item.id && typeof item.name === 'string' && !!item.name
      && service?.type === 'wfs' && item.useMapToken === false
      && [service.url, service.typeName, service.version, service.outputFormat, service.srsName, service.color]
        .every(field => typeof field === 'string' && !!field)
  })
}

/** 页面所在目录，兼容部署到子路径；dev / preview / 构建产物行为一致 */
function resolveBaseUrl(): string {
  const base = new URL('.', document.baseURI).pathname
  return base.endsWith('/') ? base : `${base}/`
}

const runtime = readRuntimeConfig()
const runtimeMap: RuntimeMapConfig =
  runtime.map && typeof runtime.map === 'object' ? (runtime.map as RuntimeMapConfig) : {}
const runtimeCamera: Record<string, unknown> =
  runtimeMap.camera && typeof runtimeMap.camera === 'object'
    ? (runtimeMap.camera as Record<string, unknown>)
    : {}
const runtimePlateau: RuntimePlateauConfig =
  runtimeMap.plateau && typeof runtimeMap.plateau === 'object'
    ? (runtimeMap.plateau as RuntimePlateauConfig)
    : {}
const runtimeVideo: RuntimeVideoConfig =
  runtime.video && typeof runtime.video === 'object' ? (runtime.video as RuntimeVideoConfig) : {}
const runtimeIot: RuntimeIotTailWaterConfig =
  runtime.iotTailWater && typeof runtime.iotTailWater === 'object'
    ? (runtime.iotTailWater as RuntimeIotTailWaterConfig)
    : {}
const runtimeIotWaterQuality: RuntimeIotWaterQualityConfig =
  runtime.iotWaterQuality && typeof runtime.iotWaterQuality === 'object'
    ? (runtime.iotWaterQuality as RuntimeIotWaterQualityConfig)
    : {}
const runtimeWeather: RuntimeWeatherConfig =
  runtime.weather && typeof runtime.weather === 'object'
    ? (runtime.weather as RuntimeWeatherConfig)
    : {}
const runtimeAuth: RuntimeAuthConfig =
  runtime.auth && typeof runtime.auth === 'object' ? (runtime.auth as RuntimeAuthConfig) : {}

const wmtsUrl = pickString(runtimeMap.imageryUrl, DEFAULTS.map.imageryUrl)
const xtWmtsUrl = pickString(runtimeMap.xtWmtsUrl, DEFAULTS.map.xtWmtsUrl)
const vectorTileUrl = pickString(runtimeMap.vectorTileUrl, DEFAULTS.map.vectorTileUrl)

export const env = {
  /** 静态资源前缀，按部署目录推导 */
  baseUrl: resolveBaseUrl(),
  /** 黄鳝一张图只读 API 基址：改 config.js 即可切换公网 / 内网 */
  hsApiBaseUrl: pickString(runtime.hsApiBaseUrl, DEFAULTS.hsApiBaseUrl),
  /** 是否启用黄鳝一张图真实接口（仅可映射模块走真实接口，失败回退 mock） */
  useHsApi: pickBoolean(runtime.useHsApi, DEFAULTS.useHsApi),
  /** 「回到首页」跳转地址：改 config.js 即可换环境，留空用默认值 */
  portalUrl: pickString(runtime.portalUrl, DEFAULTS.portalUrl),
  /**
   * 仙政通登录权限控制。
   * enabled 仅在非 dev 构建下生效：dev 端口（5277）与 18018 不同源，无法携带 SSO Cookie，
   * 强行开启会导致本地开发被重定向。生产构建部署到 18018 同源后自动启用。
   */
  auth: {
    enabled: import.meta.env.DEV ? false : pickBoolean(runtimeAuth.enabled, DEFAULTS.auth.enabled),
    loginUrl: pickString(runtimeAuth.loginUrl, DEFAULTS.auth.loginUrl),
    userApi: pickString(runtimeAuth.userApi, DEFAULTS.auth.userApi),
    logoutUrl: pickString(runtimeAuth.logoutUrl, DEFAULTS.auth.logoutUrl),
  },
  video: {
    /** 无人机 HTTP-FLV 实时流地址：绝对地址或同源路径 */
    uavLiveUrl: pickString(runtimeVideo.uavLiveUrl, DEFAULTS.video.uavLiveUrl),
    /** 同源反代前缀（如 /uav-live）：留空则直连；HTTPS 页面访问 HTTP 流时必须配置 */
    uavLiveProxy: pickString(runtimeVideo.uavLiveProxy, DEFAULTS.video.uavLiveProxy),
    uavHistory: {
      baseUrl: pickString(runtimeVideo.uavHistory?.baseUrl, ''),
      account: pickString(runtimeVideo.uavHistory?.account, ''),
      password: pickString(runtimeVideo.uavHistory?.password, ''),
      clientId: pickString(runtimeVideo.uavHistory?.clientId, ''),
    },
    /** 视频监控接口基址（AK/SK 在服务端签名，前端只取地址） */
    baseUrl: pickString(runtimeVideo.baseUrl, DEFAULTS.video.baseUrl),
    /** 摄像头目录树编号 */
    treeCode: pickString(runtimeVideo.treeCode, DEFAULTS.video.treeCode),
  },
  iotTailWater: {
    /** IoT 平台接口基址（服务器 B，已含 /XPHapiv2 前缀） */
    baseUrl: pickString(runtimeIot.baseUrl, DEFAULTS.iotTailWater.baseUrl),
    /** 尾水监测账号 */
    username: pickString(runtimeIot.username, DEFAULTS.iotTailWater.username),
    password: pickString(runtimeIot.password, DEFAULTS.iotTailWater.password),
  },
  iotWaterQuality: {
    /** 水质列表服务根地址，不含 /api/v1/iot/water-quality */
    baseUrl: pickString(runtimeIotWaterQuality.baseUrl, DEFAULTS.iotWaterQuality.baseUrl),
    /** 产品名称，精确匹配 */
    productName: pickString(runtimeIotWaterQuality.productName, DEFAULTS.iotWaterQuality.productName),
    /** 是否走真实接口 */
    enabled: pickBoolean(runtimeIotWaterQuality.enabled, DEFAULTS.iotWaterQuality.enabled),
  },
  weather: {
    /** 预报接口地址：改 config.js 可切到内网反代 */
    baseUrl: pickString(runtimeWeather.baseUrl, DEFAULTS.weather.baseUrl),
    /** 观测点名称（仅展示，不参与请求） */
    location: pickString(runtimeWeather.location, DEFAULTS.weather.location),
    latitude: pickNumber(runtimeWeather.latitude, DEFAULTS.weather.latitude),
    longitude: pickNumber(runtimeWeather.longitude, DEFAULTS.weather.longitude),
  },
  map: {
    wmtsUrl,
    configured: Boolean(wmtsUrl),
    token: pickString(runtimeMap.token, DEFAULTS.map.token),
    /** 图层管理目录服务：由 public/config.js 的 map.catalogLayers 提供，可在部署后直接改地址 */
    catalogLayers: readCatalogLayers(runtimeMap.catalogLayers),
    administrativeLayers: readAdministrativeLayers(runtimeMap.administrativeLayers),
    /** 乡镇街道行政区划 WFS：市界、乡镇界线与区划筛选共用 */
    xt: {
      // 必须用仙桃 0.5m 影像服务地址；此前误用全国影像地址，该服务没有该图层，返回白底瓦片
      wmtsUrl: xtWmtsUrl,
      configured: Boolean(xtWmtsUrl),
      layer: pickString(runtimeMap.xtLayer, DEFAULTS.map.xtLayer),
      // 服务覆盖范围仅仙桃市（市界外为白底瓦片），按市界包围盒裁切，避免白块盖住全国影像
      bounds: [112.94, 30.06, 113.86, 30.55] as const,
    },
    vector: {
      tileUrl: vectorTileUrl,
      spriteUrl: pickString(runtimeMap.vectorSpriteUrl, DEFAULTS.map.vectorSpriteUrl),
      glyphsUrl: pickString(runtimeMap.vectorGlyphsUrl, DEFAULTS.map.vectorGlyphsUrl),
      matrixSet: 'public.hbslys_Matrix_1',
      layer: 'public.hbslys',
      tileSize: pickNumber(runtimeMap.vectorTileSize, DEFAULTS.map.vectorTileSize),
      matrixOffset: pickNumber(runtimeMap.vectorMatrixOffset, DEFAULTS.map.vectorMatrixOffset),
      maximumLevel: 20,
    },
    vectorAnnotation: {
      url: pickString(runtimeMap.vectorAnnotationUrl, DEFAULTS.map.vectorAnnotationUrl),
      layer: 'cva',
      format: 'tiles',
      matrixSet: 'c',
      matrixLabels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19'],
    },
    imageryAnnotation: {
      url: pickString(runtimeMap.imageryAnnotationUrl, DEFAULTS.map.imageryAnnotationUrl),
      layer: 'cia',
      format: 'tiles',
      matrixSet: 'c',
      matrixLabels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18'],
    },
    layer: pickString(runtimeMap.imageryLayer, DEFAULTS.map.imageryLayer),
    style: 'default',
    format: 'image/jpgpng',
    matrixSet: 'default',
    // 服务1级为经纬度2×1网格，客户端0级映射到服务1级，跳过异常的服务0级。
    matrixLabels: Array.from({ length: 20 }, (_, level) => String(level + 1)),
    bounds: [-180, -90, 180, 90] as const,
    longitude: pickNumber(runtimeCamera.longitude, DEFAULTS.map.longitude),
    latitude: pickNumber(runtimeCamera.latitude, DEFAULTS.map.latitude),
    height: pickNumber(runtimeCamera.height, DEFAULTS.map.height),
    plateau: {
      enabled: pickBoolean(runtimePlateau.enabled, DEFAULTS.map.plateau.enabled),
      thickness: pickNumber(runtimePlateau.thickness, DEFAULTS.map.plateau.thickness),
    },
  },
} as const
