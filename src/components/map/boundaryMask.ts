interface MaskArea { outer: number[][]; inner: number[][][] }
const TILE_SIZE = 256;
const RADIANS_TO_DEGREES = 180 / Math.PI;
/** 直接参与地表影像合成，避免抬高的透明面片在倾斜、旋转时产生视差。 */
export function createBoundaryMask(sdk: CesiumSdk, areas: MaskArea[], createCanvas = () => document.createElement('canvas')) {
  const tilingScheme = new sdk.GeographicTilingScheme();
  const shapes = areas.map(area => ({
    ...area,
    ...area.outer.reduce((bounds, [longitude, latitude]) => ({
      west: Math.min(bounds.west, longitude!), east: Math.max(bounds.east, longitude!),
      south: Math.min(bounds.south, latitude!), north: Math.max(bounds.north, latitude!),
    }), { west: Infinity, east: -Infinity, south: Infinity, north: -Infinity }),
  }));
  return {
    tilingScheme,
    rectangle: sdk.Rectangle.fromDegrees(-180, -90, 180, 90),
    tileWidth: TILE_SIZE, tileHeight: TILE_SIZE,
    minimumLevel: 0, maximumLevel: 20,
    ready: true, readyPromise: Promise.resolve(true), hasAlphaChannel: true,
    errorEvent: new sdk.Event(),
    getTileCredits: () => undefined,
    pickFeatures: () => undefined,
    requestImage(x: number, y: number, level: number) {
      const rectangle = tilingScheme.tileXYToRectangle(x, y, level);
      const west = rectangle.west * RADIANS_TO_DEGREES, east = rectangle.east * RADIANS_TO_DEGREES;
      const south = rectangle.south * RADIANS_TO_DEGREES, north = rectangle.north * RADIANS_TO_DEGREES;
      const canvas = createCanvas();
      canvas.width = canvas.height = TILE_SIZE;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('无法创建范围遮罩');
      context.fillStyle = 'rgba(35, 67, 77, 0.6)';
      context.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      context.globalCompositeOperation = 'destination-out';
      context.fillStyle = '#000';
      for (const shape of shapes) {
        if (shape.east < west || shape.west > east || shape.north < south || shape.south > north) continue;
        context.beginPath();
        for (const ring of [shape.outer, ...shape.inner]) {
          ring.forEach(([longitude, latitude], index) => {
            const px = (longitude! - west) / (east - west) * TILE_SIZE;
            const py = (north - latitude!) / (north - south) * TILE_SIZE;
            if (index === 0) context.moveTo(px, py);
            else context.lineTo(px, py);
          });
          context.closePath();
        }
        // 每个独立行政区面分别擦除；内环不擦除，多个面按并集保持透明。
        context.fill('evenodd');
      }
      return Promise.resolve(canvas);
    },
  };
}
