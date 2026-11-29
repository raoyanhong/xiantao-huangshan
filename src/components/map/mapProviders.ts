import { env } from '@/config/env';
import vectorStyle from '@/config/vector-style.json';
import type { CatalogLayerItem } from '@/config/env';
import { protectVectorTileRequests } from './vectorTileSafety';

export interface ImageryConfig {
  credit: string;
  url: string;
  layer: string;
  bounds?: readonly [number, number, number, number];
  format?: string;
  style?: string;
  matrixSet?: string;
  matrixLabels?: readonly string[];
  tilingScheme?: unknown;
  tileWidth?: number;
  tileHeight?: number;
}

/** 保留瓦片模板占位符；不向代码或日志写入访问参数。 */
function preparedUrl(value: string, useMapToken: boolean): string {
  if (!value) throw new Error('地图服务尚未配置');
  const url = new URL(value, window.location.href);
  // useMapToken=false 的目录服务自带 token，禁止注入环境 token
  if (useMapToken && env.map.token && !url.searchParams.has('token') && !url.searchParams.has('tk')) {
    url.searchParams.set('token', env.map.token);
  }
  return url.toString().replace(/%7B([\w-]+)%7D/gi, '{$1}');
}

export function serviceUrl(value: string): string {
  return preparedUrl(value, true);
}

export function createImagery(sdk: CesiumSdk, config: ImageryConfig, useMapToken = true): MapImageryProvider {
  const labels = config.matrixLabels || env.map.matrixLabels;
  return new sdk.WebMapTileServiceImageryProvider({
    credit: config.credit,
    url: preparedUrl(config.url, useMapToken),
    layer: config.layer,
    style: config.style || 'default',
    format: config.format || env.map.format,
    tileMatrixSetID: config.matrixSet || env.map.matrixSet,
    tileMatrixLabels: [...labels],
    tileWidth: config.tileWidth || 256,
    tileHeight: config.tileHeight || 256,
    tilingScheme: config.tilingScheme || new sdk.GeoGeographicTilingScheme({
      numberOfLevelZeroTilesX: 2,
      numberOfLevelZeroTilesY: 1,
    }),
    rectangle: sdk.Rectangle.fromDegrees(...(config.bounds || [-180, -90, 180, 90] as const)),
    maximumLevel: labels.length - 1,
  });
}

export interface VectorStyleDefinition {
  sources: Record<string, { type: string; tiles?: string[]; url?: string; [key: string]: unknown }>;
  layers: { id: string; source?: string; type?: string; [key: string]: unknown }[];
  sprite?: string;
  glyphs?: string;
  [key: string]: unknown;
}
export function normalizeVectorStyle(input: VectorStyleDefinition): VectorStyleDefinition {
  const style = structuredClone(input);
  // MVT渲染器只接收矢量/GeoJSON，阴影与栅格资源不能传入其Worker。
  style.sources = Object.fromEntries(Object.entries(style.sources).filter(([, source]) => source.type === 'vector' || source.type === 'geojson'));
  style.layers = style.layers.filter(layer => (!layer.source || !!style.sources[layer.source]) && !['hillshade', 'raster', 'sky'].includes(layer.type || ''));
  return style;
}
export function createVector(sdk: CesiumSdk, viewer: MapViewer, options?: { style: VectorStyleDefinition; tileUrl: string; tileSize?: number; maximumLevel?: number }): MapImageryProvider {
  const config = env.map.vector;
  const style = normalizeVectorStyle(options?.style || vectorStyle);
  const tileUrl = serviceUrl(options?.tileUrl || config.tileUrl);
  const maximumLevel = options?.maximumLevel ?? config.maximumLevel;
  const tileSize = options?.tileSize || config.tileSize;
  const mapboxstyle = {
    ...style,
    sources: options ? style.sources : { geostar: { ...style.sources.geostar, tiles: [tileUrl] } },
    ...(!options && config.spriteUrl ? { sprite: serviceUrl(config.spriteUrl) } : {}),
    ...(!options && config.glyphsUrl ? { glyphs: serviceUrl(config.glyphsUrl) } : {}),
  };
  return protectVectorTileRequests(new sdk.MVTProvider({
    viewer,
    url: tileUrl,
    mapboxstyle,
    layer: config.layer,
    tileMatrixSetID: config.matrixSet,
    tileMatrixLabels: Array.from({ length: maximumLevel + 1 }, (_, level) => String(level + config.matrixOffset)),
    tilingScheme: new sdk.GeoGeographicTilingScheme({ numberOfLevelZeroTilesX: 1, numberOfLevelZeroTilesY: 0.5 }),
    tileWidth: tileSize,
    tileHeight: tileSize,
    maximumLevel,
    // 文字和符号由独立cva注记层提供，避免与底图内置标注重复。
    symbolVisibility: 'none',
    // 当前SDK的Worker分支仅在moveEnd派发视野内任务，新瓦片晚于事件入队时会停住。
    // 直接模式按requestImage逐瓦片请求并渲染，首屏和后续视野更新均由Cesium驱动。
    useWebWorker: false,
  }));
}

export const createVectorAnnotation = (sdk: CesiumSdk) => createImagery(sdk, {
  ...env.map.vectorAnnotation, credit: '矢量注记',
});

export const createImageryAnnotation = (sdk: CesiumSdk) => createImagery(sdk, {
  ...env.map.imageryAnnotation, credit: '影像注记',
});

export const createHbImagery = (sdk: CesiumSdk) => createImagery(sdk, {
  credit: '全国影像', url: env.map.wmtsUrl,
  layer: env.map.layer, bounds: env.map.bounds,
  style: 'default', format: 'tiles', matrixSet: 'c',
  // 全国影像首级为全球经纬度2×1网格，客户端0级对应服务1级。
  matrixLabels: Array.from({ length: 18 }, (_, level) => String(level + 1)),
});

export const createXtImagery = (sdk: CesiumSdk) => createImagery(sdk, {
  credit: '仙桃2026年0.5米影像', url: env.map.xt.wmtsUrl,
  layer: env.map.xt.layer, bounds: env.map.xt.bounds,
});

/** 目录服务叠加层：模板地址（{z}/{y}/{x}）走 UrlTemplate；KVP 地址走 WMTS */
export const createCatalogImagery = (sdk: CesiumSdk, item: CatalogLayerItem): MapImageryProvider => {
  const { service } = item;
  if (/\{[zxy]\}/i.test(service.url)) {
    // default028mm（含目录中的 defaulto28mm 写法）为 WebMercator 2×1 起始网格
    const webMercator = /default[0o]28mm/i.test(service.matrixSet);
    return new sdk.UrlTemplateImageryProvider({
      credit: item.name,
      url: preparedUrl(service.url, item.useMapToken),
      tilingScheme: webMercator
        ? new sdk.WebMercatorTilingScheme()
        : new sdk.GeoGeographicTilingScheme({ numberOfLevelZeroTilesX: 2, numberOfLevelZeroTilesY: 1 }),
      minimumLevel: 0,
      maximumLevel: service.maximumLevel ?? 20,
      tileWidth: 256,
      tileHeight: 256,
    });
  }
  return createImagery(sdk, {
    credit: item.name,
    url: service.url,
    layer: service.layer,
    matrixSet: service.matrixSet,
    style: service.style,
    format: service.format,
  }, item.useMapToken);
};
