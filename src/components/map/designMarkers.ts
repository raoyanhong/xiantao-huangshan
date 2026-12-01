/**
 * 地图点位视觉规范，统一取自 UI 原型《仙桃黄鳝一张图_UI原型_20261114》index.html。
 * 图标素材为 public/icons/map/png/ 下的独立 PNG 图片（2 倍分辨率、显示尺寸缩小约 1/4），
 * 由同目录的 SVG 源文件导出。浏览器/Cesium 按 URL 缓存纹理，同一图标只解码一次，
 * 避免运行时拼 SVG 字符串或每个点位重复生成 data URI。
 * 本文件只沉淀 URL 与尺寸数值，不包含业务判断。
 */
import { env } from '@/config/env';

/** 图标资源目录（PNG 位图，兼容子路径部署） */
const iconUrl = (name: string) => `${env.baseUrl}icons/map/png/${name}.png`;

/** 水滴 pin 显示尺寸：设计稿 40×52，先按 1/4 缩小再放大 1.5 倍 → 45×58.5；锚点底部尖角 */
export const PIN_SIZE = { width: 45, height: 58.5 } as const;

/** 水滴 pin 资源（与原型 SVG 逐字一致，已导出为独立文件） */
export const PIN_SEED = iconUrl('pin-seed');
/** 精深加工 · 加工企业（圆形楼宇图标，70×84 画布） */
export const PIN_PROC = iconUrl('pin-proc');
/** 加工企业打点显示尺寸：与 70×84 原图等比（45:54） */
export const PIN_PROC_SIZE = { width: 45, height: 54 } as const;
/** 健康养殖 · 养殖户（户） */
export const PIN_FARMER = iconUrl('pin-farmer');
/** 健康养殖 · 养殖户原有的蓝色水滴图标 */
export const PIN_FARMER_SQUARE = iconUrl('pin-farmer-blue');
/** 健康养殖 · 检测不合格的养殖户 */
export const PIN_FARMER_UNQUALIFIED = iconUrl('pin-farmer-yellow');

/** 直接按点位接口的检测状态选图标，旧记录缺少状态时沿用空值规则。 */
export const farmerPin = (detectionStatus?: string | null): string =>
  detectionStatus === '不合格' ? PIN_FARMER_UNQUALIFIED : PIN_FARMER_SQUARE;
/** 养殖会员打点显示尺寸：按 70×84 画布等比缩放 */
export const PIN_SIZE_SMALL = { width: 40, height: 48 } as const;

/** 选中点位的光晕圆 */
export const PIN_SELECT_RING = iconUrl('pin-select-ring');
/** 种苗繁育企业：圆形双鳝鱼图标（繁育主力方阵地图点位） */
export const PIN_ENTERPRISE = iconUrl('pin-enterprise');
/** 企业图标：3 倍高清 PNG（210×252），显示 45×54，与 70:84 原图同比例不拉伸 */
export const PIN_ENTERPRISE_SIZE = { width: 45, height: 54 } as const;

export interface LabelPreset {
  font: string;
  /** 文字颜色；缺省沿用白色 */
  textColor?: string;
  bg: { color: string; alpha: number };
  bgDark?: { color: string; alpha: number };
  paddingX: number;
  paddingY: number;
  offsetY: number;
  scale: number;
}

/** 标签规范（设计稿 styleSubj / styleProc / styleFarmer）
 *  图标按原始尺寸 1.5 倍显示后：标签与尖角距离按 1.5 倍取，字号保持接近原始值，避免遮挡邻近点位 */
export const LABELS = {
  // 图标中心对齐锚点、显示高 54px（半高 27）；标签顶边下移到 32px，留 5px 间距不遮挡图标
  seed: { font: '700 18px "Microsoft YaHei",sans-serif', textColor: '#164387', bg: { color: '#DCEEFF', alpha: 0.78 }, paddingX: 8, paddingY: 3, offsetY: 32, scale: 1 },
  farmer: {
    font: '600 14px "Microsoft YaHei",sans-serif',
    textColor: '#164387',
    bg: { color: '#E5F3FF', alpha: 0.94 },
    paddingX: 6,
    paddingY: 2,
    // 点位居中，标签从图标尖角下方 4px 开始绘制。
    offsetY: Math.ceil(PIN_SIZE_SMALL.height * 0.88 / 2) + 4,
    scale: 0.88,
  },
} satisfies Record<string, LabelPreset>;

export function createPinLabel(sdk: CesiumSdk, text: string, preset: LabelPreset, dark = false, disableDepthTestDistance = 0) {
  const background = dark && preset.bgDark ? preset.bgDark : preset.bg;
  const textColor = sdk.Color.fromCssColorString(preset.textColor || '#FFFFFF');
  return {
    text,
    font: preset.font,
    style: sdk.LabelStyle.FILL_AND_OUTLINE,
    fillColor: textColor,
    outlineColor: textColor,
    outlineWidth: 0,
    showBackground: true,
    backgroundColor: sdk.Color.fromCssColorString(background.color).withAlpha(background.alpha),
    backgroundPadding: new sdk.Cartesian2(preset.paddingX, preset.paddingY),
    horizontalOrigin: sdk.HorizontalOrigin.CENTER,
    verticalOrigin: preset.offsetY < 0 ? sdk.VerticalOrigin.BOTTOM : sdk.VerticalOrigin.TOP,
    pixelOffset: new sdk.Cartesian2(0, preset.offsetY),
    heightReference: sdk.HeightReference.NONE,
    disableDepthTestDistance,
  };
}

/** 监测点图标画布 70×84，按同比例缩放显示，避免拉伸 */
export const PIN_MONITOR_SIZE = { width: 40, height: 48 } as const;

/** 水质监测点：圆形监测图标（红/黄/绿/灰），颜色由接口 pointColor 决定（PNG 位图） */
export const PIN_WQ_RED = iconUrl('pin-water-quality-red');
export const PIN_WQ_YELLOW = iconUrl('pin-water-quality-yellow');
export const PIN_WQ_GREEN = iconUrl('pin-water-quality-green');
export const PIN_WQ_GRAY = iconUrl('pin-water-quality-gray');

/** pointColor → 独立 PNG 资源；未知色按 gray 处理，不猜颜色 */
export const waterQualityPin = (color: string): string =>
  color === 'red'
    ? PIN_WQ_RED
    : color === 'yellow'
      ? PIN_WQ_YELLOW
      : color === 'green'
        ? PIN_WQ_GREEN
        : PIN_WQ_GRAY;

/** 尾水监测点：圆形监测图标（红/黄/绿/灰），显示尺寸与水质一致 */
export const PIN_TW_GREEN = iconUrl('pin-tail-water-green');
export const PIN_TW_RED = iconUrl('pin-tail-water-red');
export const PIN_TW_YELLOW = iconUrl('pin-tail-water-yellow');
export const PIN_TW_GRAY = iconUrl('pin-tail-water-gray');
export const PIN_TW_SIZE = PIN_MONITOR_SIZE;

export const tailWaterPin = (color: string): string =>
  color === 'red'
    ? PIN_TW_RED
    : color === 'yellow'
      ? PIN_TW_YELLOW
      : color === 'green'
        ? PIN_TW_GREEN
        : PIN_TW_GRAY;

/** 抽样塘口：4 点菱形（默认青 / 选中深蓝） */
export const pondMarker = (color = '#00A399', _radius = 4.7) =>
  iconUrl(color === '#0A4F8A' ? 'pond-marker-selected' : 'pond-marker');

