import { env } from '@/config/env'

export type { CatalogLayerItem } from '@/config/env'

/**
 * 图层管理的目录服务来自运行时 config.js（map.catalogLayers）。
 * 部署后直接改 config.js 中的服务地址即可，无需重新构建。
 */
export const CATALOG_LAYERS = env.map.catalogLayers
export const ADMINISTRATIVE_LAYERS = env.map.administrativeLayers
export const TOWNSHIP_LAYER = ADMINISTRATIVE_LAYERS.find(layer => layer.service.typeName === 'topp:a_tow_a')
export const COMMUNITY_LAYER = ADMINISTRATIVE_LAYERS.find(layer => layer.service.typeName === 'topp:a_vil_a')
