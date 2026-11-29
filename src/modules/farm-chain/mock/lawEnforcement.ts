/**
 * 执法仪设备 mock 数据。
 * 目前没有真实设备与流地址，后续接入真实接口时替换此文件的数据来源即可，
 * 组件只依赖 LawEnforcementDevice 结构（名称 / 编号 / 在线状态 / 所属单位）。
 */
export interface LawEnforcementDevice {
  /** 设备主键 */
  id: string
  /** 设备名称 */
  name: string
  /** 设备编号 */
  code: string
  /** 所属单位 */
  unit: string
  /** 在线状态 */
  online: boolean
}

export const lawEnforcementDevices: LawEnforcementDevice[] = [
  {
    id: 'zfy-001',
    name: '执法仪 01',
    code: 'ZFY-2024-001',
    unit: '仙桃市农业综合执法支队',
    online: true,
  },
  {
    id: 'zfy-002',
    name: '执法仪 02',
    code: 'ZFY-2024-002',
    unit: '张沟镇执法中队',
    online: true,
  },
  {
    id: 'zfy-003',
    name: '执法仪 03',
    code: 'ZFY-2024-003',
    unit: '彭场镇执法中队',
    online: false,
  },
  {
    id: 'zfy-004',
    name: '执法仪 04',
    code: 'ZFY-2024-004',
    unit: '胡场镇执法中队',
    online: false,
  },
  {
    id: 'zfy-005',
    name: '执法仪 05',
    code: 'ZFY-2024-005',
    unit: '沔城回族镇执法中队',
    online: true,
  },
  {
    id: 'zfy-006',
    name: '执法仪 06',
    code: 'ZFY-2024-006',
    unit: '通海口镇执法中队',
    online: true,
  },
  {
    id: 'zfy-007',
    name: '执法仪 07',
    code: 'ZFY-2024-007',
    unit: '陈场镇执法中队',
    online: true,
  },
  {
    id: 'zfy-008',
    name: '执法仪 08',
    code: 'ZFY-2024-008',
    unit: '毛嘴镇执法中队',
    online: true,
  },
  {
    id: 'zfy-009',
    name: '执法仪 09',
    code: 'ZFY-2024-009',
    unit: '长埫口镇执法中队',
    online: true,
  },
  {
    id: 'zfy-010',
    name: '执法仪 10',
    code: 'ZFY-2024-010',
    unit: '西流河镇执法中队',
    online: true,
  },
  {
    id: 'zfy-011',
    name: '执法仪 11',
    code: 'ZFY-2024-011',
    unit: '沙湖镇执法中队',
    online: false,
  },
  {
    id: 'zfy-012',
    name: '执法仪 12',
    code: 'ZFY-2024-012',
    unit: '杨林尾镇执法中队',
    online: true,
  },
]
