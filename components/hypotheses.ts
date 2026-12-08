// Single source for the six X6 hypotheses, shared by HypothesisBoard and
// HypothesisChip so the wording never drifts between slides.

export type HypId = 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'

/**
 * open        not tested yet
 * unsupported not supported in the tested range
 * partial     effect exists but the intervention did not close the gap
 * localized   gap located (H4: L1–11, not L0)
 * fixed       intervention closes the Soft-load regression
 */
export type HypStatus = 'open' | 'unsupported' | 'partial' | 'localized' | 'fixed'

export const HYPOTHESES: { id: HypId, title: string, code: string }[] = [
  { id: 'H1', title: 'Soft-load 用平滑計數代替真實計數，把推力算歪了嗎？', code: 'R2-B2' },
  { id: 'H2', title: 'Soft-load 讓專家輸出的加權比例變得太集中了嗎？', code: 'R2-B4' },
  { id: 'H3', title: '平衡的梯度和語言模型的梯度在互相拉扯嗎？', code: 'R2-B3' },
  { id: 'H4', title: 'Soft-load 把第 0 層管得太緊了嗎？', code: 'R2-B5' },
  { id: 'H5', title: '強平衡壓掉了有用的領域分工嗎？', code: 'R2-B6' },
  { id: 'H6', title: '把負載拉平，會逼 token 去找不適合的專家嗎？', code: 'R2-B7' },
]

export const STATUS_TEXT: Record<HypStatus, string> = {
  open: '',
  unsupported: '測試範圍內未獲支持',
  partial: '有代價，但只罰超載補不回來',
  localized: '不在第 0 層，差距在第 1–11 層',
  fixed: '找到修法，補回 Soft-load 的退步',
}

/** One-line verdicts for the compact strip (a tile is ~135px wide) */
export const STATUS_SHORT: Record<HypStatus, string> = {
  open: '',
  unsupported: '未獲支持',
  partial: '有代價，未修補',
  localized: '差距在第 1–11 層',
  fixed: '補回；Aux 未定',
}
