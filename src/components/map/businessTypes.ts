import type { TailWaterMapPoint } from '@/api/tailwater-map';
import type { BreedingSubject } from '@/modules/seed-chain/types';
import type { ProcessCompany } from '@/modules/process-chain/types';
import type {
  FarmerRecord,
  PondRecord,
  WaterQualityDevice,
} from '@/modules/farm-chain/types';

/** 地图业务点位点击后回传给 MapView 的统一载荷 */
export type MapPick =
  | { type: 'seed'; subject: BreedingSubject }
  | { type: 'proc'; company: ProcessCompany; index: number }
  | { type: 'farmer'; farmer: FarmerRecord }
  | { type: 'pond'; pond: PondRecord }
  | { type: 'waterQuality'; device: WaterQualityDevice }
  | { type: 'tailwater'; point: TailWaterMapPoint };

/** 非种苗档案弹窗状态（种苗继续使用 SubjectDetailPopup；养殖户改为右侧抽屉） */
export type ArchivePopupState =
  | { kind: 'proc'; company: ProcessCompany; index: number }
  | { kind: 'pond'; pond: PondRecord };

export type PopupState = { kind: 'seed'; subject: BreedingSubject } | ArchivePopupState;
