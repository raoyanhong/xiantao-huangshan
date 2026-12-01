/** 本应用使用的本地 GeoGlobe/Cesium SDK 接口；只声明当前调用范围。 */
type Vec3 = { x: number; y: number; z: number };
interface Cartesian3Ctor {
  new (x?: number, y?: number, z?: number): Vec3;
  magnitude(value: unknown): number;
  clone(value: unknown): unknown;
  subtract(left: unknown, right: unknown, result: Vec3): Vec3;
  multiplyByScalar(value: unknown, scalar: number, result: Vec3): Vec3;
  add(left: unknown, right: unknown, result: Vec3): Vec3;
  fromDegrees(longitude: number, latitude: number, height: number): unknown;
  fromDegreesArray(coordinates: number[]): unknown;
  fromDegreesArrayHeights(coordinates: number[]): unknown;
}
interface MapEvent<T> {
  addEventListener(listener: (value: T) => void): () => void;
}
type MapCameraChangedEvent = {
  addEventListener(listener: (value?: unknown) => void, scope?: unknown): () => void;
  removeEventListener(listener: (value?: unknown) => void, scope?: unknown): void;
  raiseEvent(): void;
};
interface MapViewer {
  terrainProvider: unknown;
  clock: { currentTime: unknown };
  entities: {
    values: Array<{ id?: string; position?: { getValue(time: unknown): unknown }; billboard?: unknown; label?: unknown }>;
    getById(id: string): MapViewer['entities']['values'][number] | undefined;
    add(options: {
    name?: string;
    id?: string;
    position?: unknown;
    label?: { scale?: number; pixelOffset?: unknown; text: string; font: string; heightReference: unknown; style: unknown; fillColor: unknown; outlineColor: unknown; outlineWidth: number; showBackground: boolean; backgroundColor: unknown; backgroundPadding?: unknown; horizontalOrigin?: unknown; verticalOrigin?: unknown; disableDepthTestDistance: number };
    billboard?: { image: string; width: number; height: number; scale?: number; scaleByDistance?: unknown; heightReference: unknown; verticalOrigin?: unknown; horizontalOrigin?: unknown; pixelOffset?: unknown; disableDepthTestDistance: number };
    polyline?: { positions: unknown; width: number; zIndex?: number; material: unknown; clampToGround: boolean };
    polygon?: { hierarchy: unknown; material: unknown; outline: boolean; height?: number; heightReference?: unknown };
    wall?: { positions: unknown; minimumHeights: number[]; maximumHeights: number[]; material: unknown; outline: boolean };
  }): unknown; remove(entity: unknown): boolean; suspendEvents(): void; resumeEvents(): void };
  imageryLayers: { addImageryProvider(provider: MapImageryProvider): MapImageryLayer; removeAll(destroy: boolean): void; remove(layer: MapImageryLayer, destroy: boolean): boolean; raiseToTop(layer: MapImageryLayer): void };
  /** 数据源集合：养殖户点聚合使用独立 CustomDataSource */
  dataSources: { add(dataSource: unknown): unknown; remove(dataSource: unknown, destroy?: boolean): boolean; removeAll(destroy?: boolean): void };
  camera: {
    changed: MapCameraChangedEvent;
    flyTo(options: { destination: unknown; duration?: number }): void;
    flyToBoundingSphere(boundingSphere: unknown, options?: { offset?: unknown; duration?: number }): void;
    setView(options: { destination: unknown; orientation: { heading: number; pitch: number; roll: number } | { direction: unknown; up: unknown } }): void;
    lookAt(target: unknown, offset: unknown): void;
    lookAtTransform(transform: unknown): void;
    pickEllipsoid(position: unknown, ellipsoid?: unknown): unknown;
    readonly viewMatrix: { readonly [index: number]: number };
    readonly frustum: { readonly projectionMatrix: { readonly [index: number]: number } };
    readonly positionCartographic: { height: number };
    readonly positionWC: { x: number; y: number; z: number };
    readonly directionWC: { x: number; y: number; z: number };
    readonly upWC: { x: number; y: number; z: number };
    zoomIn(amount: number): void;
  };
  scene: {
    canvas: HTMLCanvasElement;
    postRender: MapEvent<unknown>;
    mode: number;
    pickTranslucentDepth?: boolean;
    morphTo2D(duration?: number): void;
    pick(position: unknown): { id?: unknown } | undefined;
    globe: { show: boolean; baseColor?: unknown; ellipsoid?: unknown; tileLoadProgressEvent: MapEvent<number>; terrainProvider: unknown; depthTestAgainstTerrain: boolean };
    camera: { changed: MapCameraChangedEvent; moveEnd: { addEventListener(listener: () => void, scope?: unknown): () => void; removeEventListener(listener: () => void, scope?: unknown): void; raiseEvent(): void } };
    screenSpaceCameraController: { enableTilt: boolean; enableRotate: boolean; enableLook: boolean; zoomEventTypes?: unknown[] };
    requestRender(): void;
  };
  resize(): void;
  isDestroyed(): boolean;
  destroy(): void;
}
interface MapImageryLayer { show: boolean }
interface MapImageryProvider {
  errorEvent?: MapEvent<unknown>;
  actors?: Array<{ target?: { terminate(): void } }>;
  _moveEnd?: () => void;
}

/** CustomDataSource：用于给养殖户点位开启 EntityCluster 聚合 */
interface MapEntityCollection {
  add(options: Record<string, unknown>): unknown;
  remove(entity: unknown): boolean;
  removeAll(): void;
}
interface MapClusterBillboard {
  show?: boolean;
  position?: unknown;
  image?: string;
  width?: number;
  height?: number;
  verticalOrigin?: unknown;
  horizontalOrigin?: unknown;
  disableDepthTestDistance?: number;
}
interface MapClusterLabel {
  show?: boolean;
  text?: string;
  font?: string;
  style?: unknown;
  fillColor?: unknown;
  outlineColor?: unknown;
  outlineWidth?: number;
  showBackground?: boolean;
  backgroundColor?: unknown;
  horizontalOrigin?: unknown;
  verticalOrigin?: unknown;
  disableDepthTestDistance?: number;
}
interface MapCluster {
  billboard?: MapClusterBillboard;
  label?: MapClusterLabel;
  point?: { show?: boolean; position?: unknown };
}
interface MapEntityCluster {
  enabled?: boolean;
  pixelRange?: number;
  minimumClusterSize?: number;
  clusterBillboards?: boolean;
  clusterLabels?: boolean;
  clusterEvent: { addEventListener(listener: (entities: unknown[], cluster: MapCluster) => void): () => void };
}
interface MapCustomDataSource {
  show: boolean;
  entities: MapEntityCollection;
  clustering?: MapEntityCluster;
}
interface CesiumSdk {
  Cartesian2: new (x: number, y: number) => unknown;
  Event: new () => MapEvent<unknown>;
  WebMercatorTilingScheme: new () => unknown;
  ScreenSpaceEventHandler: new (canvas: HTMLCanvasElement) => MapScreenSpaceEventHandler;
  ScreenSpaceEventType: { LEFT_CLICK: unknown; MOUSE_MOVE: unknown };
  CameraEventType: { LEFT_DRAG: unknown; RIGHT_DRAG: unknown; MIDDLE_DRAG: unknown; WHEEL: unknown; PINCH: unknown };
  NearFarScalar: new (near: number, nearValue: number, far: number, farValue: number) => unknown;
  SceneTransforms: { worldToWindowCoordinates(scene: unknown, position: unknown, result?: unknown): { x: number; y: number } | undefined };
  LabelStyle: { FILL: unknown; FILL_AND_OUTLINE: unknown };
  HeightReference: { CLAMP_TO_GROUND: unknown; NONE: unknown };
  VerticalOrigin: { BOTTOM: unknown; CENTER: unknown; TOP: unknown };
  HorizontalOrigin: { LEFT: unknown; CENTER: unknown; RIGHT: unknown };
  GeographicTilingScheme: new () => MapTilingScheme;
  CustomHeightmapTerrainProvider: new (options: {
    width: number; height: number; tilingScheme: MapTilingScheme;
    callback(x: number, y: number, level: number): Float32Array;
  }) => unknown;
  HeadingPitchRange: new (heading: number, pitch: number, range: number) => unknown;
  BoundingSphere: new (center: unknown, radius: number) => unknown;
  Matrix4: { IDENTITY: unknown };
  MVTProvider: new (options: Record<string, unknown>) => MapImageryProvider;
  Map: new (container: HTMLElement, options: Record<string, unknown>) => MapViewer;
  WebMapTileServiceImageryProvider: new (options: Record<string, unknown>) => MapImageryProvider;
  UrlTemplateImageryProvider: new (options: Record<string, unknown>) => MapImageryProvider;
  GeoGeographicTilingScheme: new (options: { numberOfLevelZeroTilesX: number; numberOfLevelZeroTilesY: number }) => unknown;
  Rectangle: { fromDegrees(west: number, south: number, east: number, north: number): unknown };
  Cartesian3: Cartesian3Ctor;
  Color: { fromCssColorString(color: string): { withAlpha(alpha: number): unknown } };
  Cartographic: { fromCartesian(cartesian: unknown): { longitude: number; latitude: number } | undefined };
  Math: { toDegrees(radians: number): number };
  PolygonHierarchy: new (positions: unknown, holes?: unknown[]) => unknown;
  ImageMaterialProperty: new (options: { image: HTMLCanvasElement; transparent: boolean }) => unknown;
  CallbackPositionProperty: new (callback: () => unknown, isConstant: boolean) => unknown;
  CallbackProperty: new (callback: () => unknown, isConstant: boolean) => unknown;
  PolylineGlowMaterialProperty: new (options: { color: unknown; glowPower?: number }) => unknown;
  PolylineDashMaterialProperty: new (options: { color: unknown; dashLength?: number; dashPattern?: number }) => unknown;
  CustomDataSource: new (name?: string) => MapCustomDataSource;
  GeoJsonDataSource: {
    load(data: object, options: { stroke: unknown; strokeWidth: number; clampToGround: boolean }):
      Promise<{ show: boolean; name: string }>;
  };
  EntityCluster: new (options?: Record<string, unknown>) => MapEntityCluster;
}
interface MapTilingScheme {
  tileXYToRectangle(x: number, y: number, level: number): { west: number; east: number; south: number; north: number };
}
interface Window { Cesium?: CesiumSdk; CESIUM_BASE_URL?: string }
interface MapScreenSpaceEventHandler {
  setInputAction(callback: (event: { position: { x: number; y: number } }) => void, type: unknown): void;
  destroy(): void;
}
