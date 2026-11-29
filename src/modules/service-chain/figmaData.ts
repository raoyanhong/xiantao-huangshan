import type { BankLoan, ServicePhoto } from './types'
import type { Expert } from '@/modules/seed-chain/types'

export interface FigmaPolicyKpi {
  label: string
  prefix?: string
  prefixTone?: 'red'
  value: string
  unit?: string
  isTextValue?: boolean
}

export interface FigmaAssocRow {
  label: string
  value: string
  tag: string
  tone?: 'red' | 'blue' | 'green' | 'purple'
}

export interface FigmaTechItem {
  name: string
  sessionValue: string
  sessionUnit: string
  participantValue: string
  participantUnit: string
}

export interface FigmaInsuranceItem {
  label: string
  amount: string
  amountUnit: string
  cagePrefix: string
  cageValue: string
  cageUnit: string
  cageTone: 'red' | 'green'
}

export interface ServiceFigmaData {
  policyKpis: FigmaPolicyKpi[]
  association: {
    photo: ServicePhoto
    rows: FigmaAssocRow[]
  }
  tech: FigmaTechItem[]
  banks: BankLoan[]
  insurance: FigmaInsuranceItem[]
  experts: Expert[]
}

/**
 * 产业服务专题（Figma 画板：黄鳝一张图-质量安全2026112704）终稿静态数据。
 * 后续对接真实接口时，可在 Panel.vue 中将 `useServiceChain()` 返回字段映射覆盖此处数据。
 */
export const SERVICE_FIGMA_DATA: ServiceFigmaData = {
  policyKpis: [
    { label: '省级农业出台', value: '<<鳝七条>>', isTextValue: true },
    { label: '市政府制定鳝', value: '22', unit: '条' },
    { label: '省市安排资金', prefix: '超', prefixTone: 'red', value: '1', unit: '亿元' },
    { label: '重点项目', value: '6', unit: '个' },
  ],
  association: {
    photo: {
      imageKey: 'service-collab-banner',
      caption: '中国渔业协会黄鳝产业分会协同发展大会',
    },
    rows: [
      { label: '入户会员', value: '5,151 个', tag: '持续开拓', tone: 'red' },
      { label: '协同发展', value: '8县市', tag: '5省市联动', tone: 'blue' },
      { label: '带动农户', value: '8,663户', tag: '全市推广', tone: 'green' },
      { label: '培训人次', value: '14,800人次', tag: '四类培训合计', tone: 'purple' },
    ],
  },
  tech: [
    { name: '统防统治', sessionValue: '58', sessionUnit: '场', participantValue: '5,698', participantUnit: '人次' },
    { name: '电商直播培训', sessionValue: '18', sessionUnit: '场', participantValue: '738', participantUnit: '人次' },
    { name: '绿色养殖', sessionValue: '25', sessionUnit: '场', participantValue: '2,990', participantUnit: '人次' },
    { name: '信息员培训', sessionValue: '15', sessionUnit: '场', participantValue: '1,125', participantUnit: '人次' },
  ],
  banks: [
    { name: '中国银行', customerValue: 19, count: 19, total: 1245 },
    { name: '中国邮政银行', customerValue: 419, count: 49, total: 8663 },
    { name: '中国工商银行', customerValue: 48, count: 48, total: 4950 },
    { name: '中国农业银行', customerValue: 625, count: 625, total: 17540 },
  ],
  insurance: [
    {
      label: '养殖保险承担金额',
      amount: '1.93',
      amountUnit: '亿元',
      cagePrefix: '承保',
      cageValue: '32.16',
      cageUnit: '网箱',
      cageTone: 'red',
    },
    {
      label: '收入保险承保金额',
      amount: '2.40',
      amountUnit: '亿元',
      cagePrefix: '承保',
      cageValue: '11.98',
      cageUnit: '网箱',
      cageTone: 'green',
    },
  ],
  experts: [
    {
      name: '李创举',
      category: '院所专家',
      title: '研究员、博士生导师 · 长江所',
      description: '研究方向为鱼类分子遗传，主持国家重点研发计划子课题与国家自然科学基金项目，发表论文30余篇。',
      avatar: '/experts/li-chuangju.jpg',
    },
    {
      name: '顾泽茂',
      category: '院所专家',
      title: '院长，水产学院教授，博士生导师',
      description: '湖北省虾稻产业协会会长，国家现代产业技术体系特色淡水鱼岗位科学家，教育部新世纪优秀人才、湖北省杰出青年科学基金和武汉市3551人才计划获得者。',
      avatar: '/experts/gu-zemao.jpg',
    },
    {
      name: '甘金华',
      category: '院所专家',
      title: '博士，硕士生导师',
      description: '中国水产科学研究院长江水产研究所研究员，水产品检测与质量安全研究室主任。主攻水产品质量安全与营养品质评价、药物残留检测与风险评估，参与编制《鳊鱼质量安全管控技术性指导意见》。',
      avatar: '/experts/gan-jinhua.jpg',
    },
    {
      name: '田海峰',
      category: '院所专家',
      title: '研究员、博士生导师 · 长江所',
      description: '中国水产科学研究院长江水产研究所副研究员。长期从事黄鳝、大鲵遗传学与繁育研究，以第一作者完成黄鳝基因组染色体图谱等研究，为《黄鳝》种质标准主要起草人。',
      avatar: '/experts/tian-haifeng.jpg',
    },
    {
      name: '郭红会',
      category: '院所专家',
      title: '研究员、博士生导师 · 长江所',
      description: '从事黄鳝健康养殖与新品种选育方面的研究，参与国家重点研发计划、湖北省重点研发等多项研究工作，相关研究成果发表论文20余篇，授权发明专利2项。',
      avatar: '/experts/guo-honghui.jpg',
    },
    {
      name: '胡振',
      category: '院所专家',
      title: '研究员、博士生导师 · 长江所',
      description: '省水产养殖种质资源普查办公室常务副主任、技术专家组组长。主抓水产技术推广与种质资源调查，推动“稻虾鳝”模式纳入省级和全国渔业主推技术。',
      avatar: '/experts/hu-zhen.jpg',
    },
    {
      name: '杨代勤',
      category: '院所专家',
      title: '研究员、博士生导师 · 长江所',
      description: '国家现代农业产业技术体系岗位科学家。首创池塘网箱养殖黄鳝模式和人工仿生态繁育黄鳝苗种技术，获湖北省科技进步一等奖1项。',
      avatar: '/experts/yang-daiqin.jpg',
    },
    {
      name: '苏应兵',
      category: '院所专家',
      title: '副教授、硕士生导师',
      description: '湖北省黄鳝工程技术研究中心副主任。主攻水生动物养殖技术推广与疾病防控，出版《黄鳝健康养殖技术100问》等著作。',
      avatar: '/experts/su-yingbing.jpg',
    },
  ],
}
