/** 气泡实际渲染与避让统一使用地图画布的 CSS 像素。 */
export const REGION_CARD_WIDTH = 168;
export const REGION_CARD_HEIGHT = 50;
export const REGION_DISTRICT_LIFT = 34;

const ENTER_DISTRICT_HEIGHT = 75000;
const EXIT_DISTRICT_HEIGHT = 85000;
const CARD_GAP = 8;
const VIEW_INSET = 4;

export type RegionStatLevel = 'district' | 'community' | 'point';

export interface RegionStatCard {
  key: string;
  name: string;
  level: 'district' | 'community';
  farmerCount: number | null;
  pondCount: number | null;
  area: number | null;
  x: number;
  y: number;
}

type CardRect = { left: number; top: number; right: number; bottom: number };

/** 总览缩入和缩出用不同高度，减轻临界缩放时的反复显隐。 */
export function showDistrictCardsAtHeight(height: number, wasVisible: boolean) {
  return wasVisible ? height <= EXIT_DISTRICT_HEIGHT : height < ENTER_DISTRICT_HEIGHT;
}

function rectAt(card: RegionStatCard, x: number, y: number): CardRect {
  const bottom = y - (card.level === 'district' ? REGION_DISTRICT_LIFT : 0);
  return {
    left: x - REGION_CARD_WIDTH / 2,
    top: bottom - REGION_CARD_HEIGHT,
    right: x + REGION_CARD_WIDTH / 2,
    bottom,
  };
}

function overlaps(a: CardRect, b: CardRect) {
  return a.left < b.right + CARD_GAP
    && a.right + CARD_GAP > b.left
    && a.top < b.bottom + CARD_GAP
    && a.bottom + CARD_GAP > b.top;
}

/** 从原锚点开始，在附近尝试少量候选位置，避免气泡偏离所属区域太远。 */
const OFFSETS = [
  [0, 0], [0, -26], [0, 26], [-36, 0], [36, 0],
  [-36, -26], [36, -26], [-36, 26], [36, 26],
] as const;

export function placeRegionStatCards(cards: RegionStatCard[], width: number, height: number) {
  const placed: CardRect[] = [];
  const result: RegionStatCard[] = [];
  const ordered = [...cards].sort((a, b) => (b.area ?? 0) - (a.area ?? 0) || a.key.localeCompare(b.key));

  for (const card of ordered) {
    if (card.x < 0 || card.x > width || card.y < 0 || card.y > height) continue;
    for (const [dx, dy] of OFFSETS) {
      const x = card.x + dx;
      const y = card.y + dy;
      const rect = rectAt(card, x, y);
      if (
        rect.left < VIEW_INSET || rect.right > width - VIEW_INSET
        || rect.top < VIEW_INSET || rect.bottom > height - VIEW_INSET
      ) continue;
      if (placed.some(other => overlaps(rect, other))) continue;

      placed.push(rect);
      result.push({ ...card, x, y });
      break;
    }
  }
  return result;
}
