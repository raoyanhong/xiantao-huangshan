/** MVT响应在SDK缓存前检查；网关的JSON/XML错误正文也可能以HTTP 200返回。 */
function assertVectorTile(buffer: ArrayBuffer): void {
  const bytes = new Uint8Array(buffer);
  const invalid = () => { throw new Error('矢量瓦片响应不是有效的MVT/PBF数据'); };
  type Message = 'tile' | 'layer' | 'feature' | 'value';
  const wires: Record<Message, Record<number, number>> = {
    tile: { 3: 2 },
    layer: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 0, 15: 0 },
    feature: { 1: 0, 2: 2, 3: 0, 4: 2 },
    value: { 1: 2, 2: 5, 3: 1, 4: 0, 5: 0, 6: 0, 7: 0 },
  };
  function fields(start: number, end: number, message: Message) {
    let position = start;
    function varint(uint32 = false): number {
      let value = 0;
      for (let i = 0; i < (uint32 ? 5 : 10); i++) {
        if (position >= end) return invalid();
        const byte = bytes[position++]!;
        if (uint32) value += (byte & 127) * 2 ** (7 * i);
        if (!(byte & 128)) {
          if ((uint32 && value > 0xffffffff) || (!uint32 && i === 9 && byte > 1)) return invalid();
          return value;
        }
      }
      return invalid();
    }
    while (position < end) {
      const tag = varint(true), field = Math.floor(tag / 8), wire = tag % 8;
      if (!field || (wires[message][field] !== undefined && wires[message][field] !== wire)) invalid();
      if (wire === 0) varint();
      else if (wire === 1) position += 8;
      else if (wire === 5) position += 4;
      else if (wire === 2) {
        const length = varint(true), limit = position + length;
        if (limit > end) invalid();
        if (message === 'tile' && field === 3) fields(position, limit, 'layer');
        else if (message === 'layer' && field === 2) fields(position, limit, 'feature');
        else if (message === 'layer' && field === 4) fields(position, limit, 'value');
        position = limit;
      } else invalid(); // MVT没有protobuf group；SDK的PBF解析器也不支持它。
      if (position > end) invalid();
    }
  }
  // 零字节是合法的空瓦片；不把服务返回的错误文本当成空瓦片。
  fields(0, bytes.length, 'tile');
}

export async function prepareVectorTile(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(buffer);
  // 正常Content-Encoding由浏览器解压；兼容响应未声明编码的gzip瓦片。
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    buffer = await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  assertVectorTile(buffer);
  return buffer;
}

interface TilePromise {
  then(callback: (buffer: ArrayBuffer) => Promise<ArrayBuffer>): TilePromise;
}
interface VectorTileProvider extends MapImageryProvider {
  requestImage?: (...args: unknown[]) => unknown;
  _resource?: { getDerivedResource(...args: unknown[]): { fetchArrayBuffer(...args: unknown[]): TilePromise | undefined } };
}

/** 适配本地SDK的Resource，保留鉴权、请求参数和Cesium when/otherwise Promise类型。 */
export function protectVectorTileRequests<T extends VectorTileProvider>(provider: T): T {
  const resource = provider._resource;
  if (resource) {
    const derive = resource.getDerivedResource;
    resource.getDerivedResource = function (...args) {
      const tile = derive.apply(this, args), fetchBuffer = tile.fetchArrayBuffer;
      tile.fetchArrayBuffer = function (...options) {
        return fetchBuffer.apply(this, options)?.then(prepareVectorTile);
      };
      return tile;
    };
  }
  const request = provider.requestImage;
  if (request) provider.requestImage = function (...args) {
    try { return request.apply(this, args); }
    // SDK的缓存命中分支会同步解析；转为加载失败，让Cesium保留父级瓦片继续渲染。
    catch (error) { return Promise.reject(error); }
  };
  return provider;
}
