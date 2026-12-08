<script setup lang="ts">
/**
 * Caption under the SwiGLU pause-node diagram (Ch3 slide 2): what the current
 * node is, what stopping there costs and tells, and, where it matters later,
 * which experiment stops there. Text follows the node table in report-plan
 * Ch3 (直覺意義 / 試跑成本 vs 資訊完整度 / 出現於哪些實驗).
 */
import { computed } from 'vue'

type NodeId = 'down' | 'gate' | 'up' | 'act' | 'inter' | 'out'

const props = withDefaults(defineProps<{ node?: NodeId }>(), { node: 'down' })

const TEXT: Record<NodeId, { what: string, trade: string, use?: string }> = {
  down: {
    what: 'gate 矩陣拆成低秩的 Aₑ·Bₑ 之後，前半段 xAₑ 的輸出',
    trade: '最便宜；但只是 128 維的壓縮表示，還沒過非線性',
    use: 'AoE 原論文和 Ch2 的 R2 停在這裡',
  },
  gate: {
    what: 'gate 分支的線性投影',
    trade: '便宜；只看輸入和專家的線性匹配，不知道 SiLU 會不會把它關掉',
  },
  up: {
    what: 'up 分支的線性投影，也就是專家準備輸出的「值」',
    trade: '和 gate 一樣便宜，兩者平行',
  },
  act: {
    what: 'gate 過完 SiLU',
    trade: '中等；看得到哪些神經元真的打開',
  },
  inter: {
    what: 'gate 與 up 兩支相乘後的中間層',
    trade: '偏貴，兩支都得先算完',
    use: 'Ch4 的 UoE 在這裡取前 16 維評分',
  },
  out: {
    what: '專家的最終輸出',
    trade: '資訊最完整，但等於 32 位全部算完，失去稀疏的意義',
    use: '只當作參考上界',
  },
}

const t = computed(() => TEXT[props.node])
</script>

<template>
  <div class="nc">
    <div class="nc-node">{{ node }}</div>
    <div>
      <p class="nc-what">{{ t.what }}</p>
      <p class="nc-trade">{{ t.trade }}<template v-if="t.use">。{{ t.use }}</template></p>
    </div>
  </div>
</template>

<style scoped>
.nc {
  display: grid;
  grid-template-columns: 72px 1fr;
  align-items: baseline;
  min-height: 72px;
}

.nc p {
  margin: 0;
  text-align: left;
}

.nc-node {
  font-family: var(--slidev-code-font-family);
  font-size: 20px;
  font-weight: 600;
  color: var(--viz-text);
}

.nc-what {
  font-size: 20px;
  line-height: 1.4;
  color: var(--viz-text);
}

.nc-trade {
  margin-top: 0.25rem !important;
  font-size: 18px;
  line-height: 1.4;
  color: var(--viz-text-muted);
}
</style>
