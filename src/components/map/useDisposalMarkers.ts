import { watch, type Ref } from 'vue'
import type { DisposalRow } from '@/api/modules/detection-disposals'
import { disposalCoordinates } from '@/modules/safety-chain/disposal'
import { PIN_FARMER_UNQUALIFIED } from './designMarkers'

export function useDisposalMarkers(
  viewer: Ref<MapViewer | undefined>,
  points: () => DisposalRow[],
  onSelect: (row: DisposalRow) => void,
) {
  const rowsByEntity = new Map<string, DisposalRow>()

  // 独立管理处置点位，避免其他业务图层重绘时把处置点清掉。
  watch([viewer, points], ([map, rows], _, onCleanup) => {
    const sdk = window.Cesium
    if (!map || map.isDestroyed() || !sdk || !rows.length) return
    const entities: unknown[] = []
    for (const row of rows) {
      const location = disposalCoordinates(row)
      const id = `disposal-${row.id}`
      if (!location || rowsByEntity.has(id)) continue
      entities.push(map.entities.add({
        id,
        name: row.eventTitle,
        position: sdk.Cartesian3.fromDegrees(location.lon, location.lat, 2),
        billboard: {
          image: PIN_FARMER_UNQUALIFIED,
          width: 28,
          height: 36,
          heightReference: sdk.HeightReference.NONE,
          verticalOrigin: sdk.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      }))
      rowsByEntity.set(id, row)
    }
    map.scene.requestRender()
    onCleanup(() => {
      rowsByEntity.clear()
      if (map.isDestroyed()) return
      entities.forEach(entity => map.entities.remove(entity))
      map.scene.requestRender()
    })
  }, { immediate: true })

  return (id: string) => {
    const row = rowsByEntity.get(id)
    if (row) onSelect(row)
  }
}
