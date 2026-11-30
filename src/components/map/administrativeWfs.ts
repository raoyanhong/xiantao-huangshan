import type { AdministrativeLayerItem } from '@/config/env';

interface Feature {
  properties?: Record<string, unknown>;
  geometry: { type: string; coordinates: unknown[] } | null;
}

/** 共用图数融合 GetFeature 请求；社区图层额外传入视域和上级镇街过滤。 */
export async function fetchAdministrativeFeatures(item: AdministrativeLayerItem, signal: AbortSignal, filter?: string) {
  const { service } = item;
  const url = new URL(service.url, window.location.href);
  const params = {
    service: 'WFS', request: 'GetFeature', version: service.version, typeName: service.typeName,
    outputFormat: service.outputFormat, srsName: service.srsName,
  };
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  if (filter) url.searchParams.set('CQL_FILTER', filter);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`WFS HTTP ${response.status}`);
  const data = await response.json();
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error('WFS 未返回 GeoJSON 要素集合');
  }
  return data as { type: 'FeatureCollection'; features: Feature[]; crs?: object };
}

const communitiesByTown = new Map<string, ReturnType<typeof fetchAdministrativeFeatures>>();

/** 社区边界线与统计气泡共用同一份镇街下辖区划。请求失败时允许重试。 */
export function fetchCommunityFeatures(layer: AdministrativeLayerItem, townCode: string) {
  const key = `${layer.service.url}|${layer.service.typeName}|${townCode}`;
  const cached = communitiesByTown.get(key);
  if (cached) return cached;
  const request = fetchAdministrativeFeatures(layer, AbortSignal.timeout(15000), `upcode = '${townCode}'`)
    .then(data => ({
      ...data,
      features: data.features.filter(feature => String(feature.properties?.upcode) === townCode),
    }))
    .catch(error => {
      communitiesByTown.delete(key);
      throw error;
    });
  communitiesByTown.set(key, request);
  return request;
}

/** 显示区划的各条边线，保留多面及内环，不创建填充面。 */
export function createAdministrativeLines(
  sdk: CesiumSdk, data: Awaited<ReturnType<typeof fetchAdministrativeFeatures>>,
  srsName: string, color: string, width: number,
) {
  const features = data.features.flatMap(feature => {
    const geometry = feature.geometry;
    if (!geometry) return [];
    if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') {
      const coordinates = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
      return [{ ...feature, geometry: { type: 'MultiLineString', coordinates } }];
    }
    return geometry.type === 'LineString' || geometry.type === 'MultiLineString' ? [feature] : [];
  });
  const collection = { ...data, features };
  // CGCS2000 响应使用经纬度坐标，本地 Cesium 不识别其 CRS 标记。
  if (srsName === 'EPSG:4490') delete collection.crs;
  return sdk.GeoJsonDataSource.load(collection, {
    stroke: sdk.Color.fromCssColorString(color), strokeWidth: width, clampToGround: false,
  });
}
