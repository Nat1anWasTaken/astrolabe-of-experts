---
layout: section
---

# 五個旋鈕與一把量尺

後面每一章都用得到的共同語言：一層 MoE 的設計選擇、負載平衡怎麼量、主基準是誰，以及差多少才算真的不同。

<div class="mt-10">
  <RoadMap current="ch1" dark vt />
</div>

<!--
這一章要給大家最小但夠用的工具箱。四件事：一層 MoE 長什麼樣、有哪五個可以設計的地方；負載平衡是什麼、怎麼量；我們拿來當參照點的主基準；以及最重要的，用什麼量尺判斷兩個方法真的有差。

後面所有章節都會回到這幾張圖和這幾個數字，所以這裡講慢一點，之後就不再停下來解釋。下一頁先看一層 MoE。
-->

---
layout: default
clicks: 5
---

# 一層 MoE 裡的五個設計選擇

<MoeBlock
  vt="moe-block"
  :width="700"
  :labels="{ scoring: '打分 Scoring', selection: '選擇 Selection', combine: '合併 Combine', balance: '負載平衡 Balancing', signal: '學習訊號 Learning signal' }"
  :focus="[[], ['scoring'], ['selection'], ['combine'], ['balance'], ['signal']][$clicks]"
/>

<div class="knob-text">
  <p :class="{ on: $clicks === 0 }">每層有 32 位路由專家和 1 位共享專家，每位都是一個小 FFN。每個 token 從 32 位裡選 4 位，再加上共享專家。</p>
  <p :class="{ on: $clicks === 1 }"><b>打分</b>：router 替 32 位專家各打一個分數。softmax 讓 32 個分數互相競爭、總和為 1；sigmoid 讓每個分數各自獨立；√softplus 是 DeepSeek-V4 用的另一種分數函數。</p>
  <p :class="{ on: $clicks === 2 }"><b>選擇</b>：誰選誰、選幾位。標準做法是每個 token 挑分數最高的 4 位（Top-4）；也可以反過來由專家挑 token，或讓每個 token 用的專家數不固定。</p>
  <p :class="{ on: $clicks === 3 }"><b>合併</b>：選中的 4 位專家各算一份輸出，再加權相加。權重可以把 4 個分數重新正規化成總和為 1，也可以直接用原始分數。</p>
  <p :class="{ on: $clicks === 4 }"><b>負載平衡</b>：不加約束時，token 容易擠到少數幾位專家，其餘閒置。平衡機制就是防止這件事，下一頁細看。</p>
  <p :class="{ on: $clicks === 5 }"><b>學習訊號</b>：router 的梯度從哪裡來（上方虛線），以及它打的分數是否反映專家實際幫得上多少忙。</p>
</div>

<style>
.knob-text {
  position: relative;
  height: 3.2em;
  margin-top: 0.4rem;
  font-size: 18px;
  line-height: 1.5;
}
.knob-text p {
  position: absolute;
  inset: 0 0 auto 0;
  margin: 0;
  opacity: 0;
  transition: opacity var(--dur-step) var(--ease-standard);
}
.knob-text p.on {
  opacity: 1;
}
</style>

<!--
這頁回答：一個 token 經過一層 MoE 時到底發生什麼事，以及哪些地方是可以設計的。

先整體看一遍：token 從左邊進來，router 替 32 位專家各打一個分數，挑分數最高的 4 位，這 4 位各算一份輸出，再加上每個 token 都會經過的共享專家，最後加權合成輸出。下面那圈是平衡機制，上面虛線是訓練時的梯度。我們的專家都是 SwiGLU 結構，寬 512，這是 DeepSeekMoE 的排法。

[click] 第一個旋鈕，打分：分數怎麼算。softmax 讓 32 個分數互相搶，總和固定是 1；sigmoid 讓每位專家的分數各自獨立；DeepSeek-V4 用的是根號 softplus。

[click] 第二個，選擇：誰選誰、選幾位。最常見是 token 挑專家的 Top-4；也可以反過來讓專家挑 token，或者每個 token 選的數量不固定。這些變體在下一章都會出現。

[click] 第三個，合併：選中 4 位之後怎麼加權。分數在這 4 位裡重新正規化，或者直接用原始分數。

[click] 第四個，負載平衡：如果不管，token 很容易全擠到少數幾位專家，其他專家閒置，這叫路由崩潰，英文 routing collapse。平衡機制就是防這件事，下一頁專門講。

[click] 第五個，學習訊號：router 靠什麼梯度在學，以及它的分數跟專家實際上幫不幫得上忙有沒有對齊。這個旋鈕是 Ch3 的主角。

下一頁看負載平衡怎麼量。
-->

---
layout: figure-side
figureWidth: 46%
clicks: 2
---

# 怎麼量工作量是否平均？

<div class="lb-text">
  <p><b>負載</b>：一批 token 裡，每位專家被選中的比例。右圖每根柱子是一位專家，橫線是 32 位的平均。</p>
  <p v-click="1"><b>路由崩潰</b>：大部分 token 擠到少數幾位專家，其餘閒置。右圖是最壞情況，32 位裡只剩 4 位在工作。</p>
  <p v-click="2"><b>MaxVio</b>：最忙的專家比平均多忙多少，0 代表完全平均。右圖最忙的專家是平均的 8 倍，MaxVio&nbsp;=&nbsp;7，這是 32 選 4 的最大值。</p>
  <p v-click="2"><b>CV²</b>：所有專家負載的離散程度，0 代表完全平均。MaxVio 看最忙的一位，CV² 看整體。</p>
</div>

::figure::

<div class="lb-fig" :class="{ 'hide-metrics': $clicks < 2 }">
  <LoadBars :preset="$clicks < 1 ? 'mild' : 'collapse'" metrics :width="400" :height="220" />
  <div v-click="2" class="tiny muted lb-formula">

$\text{MaxVio} = \max_e \dfrac{\text{load}_e}{\overline{\text{load}}} - 1 \qquad \text{CV}^2 = \dfrac{\operatorname{Var}(\text{load})}{\overline{\text{load}}^{\,2}}$

  </div>
</div>

<style>
.lb-text {
  margin-top: 1rem;
  font-size: 17px;
  line-height: 1.5;
}
.lb-text p {
  margin: 0 0 0.8rem;
}
.lb-fig :deep(.lb-metrics) {
  transition: opacity var(--dur-step) var(--ease-standard);
  font-size: 17px;
}
.lb-fig.hide-metrics :deep(.lb-metrics) {
  opacity: 0;
}
.lb-formula {
  margin-top: 1rem;
}
</style>

<!--
這頁回答：後面一直出現的「負載」、「路由崩潰」、MaxVio 和 CV²，各是什麼意思。

先看右邊。每根柱子是一位專家在一層裡收到的 token 比例，叫做負載；橫線是平均。這張是示意圖，不是某次實驗的真實分布。健康的情況下，大家都在平均附近上下。

[click] 現在看最壞的情況：所有 token 只去 4 位專家，其他 28 位完全閒著。這就是路由崩潰。崩潰的層等於只剩 4 位專家在工作，多出來的參數全浪費了。

[click] 怎麼用一個數字描述？MaxVio 看最忙的那位專家超出平均多少：剛好等於平均就是 0。在崩潰的情況下，每個 token 本來就要選 4 位，32 位裡只有 4 位在接，所以這 4 位每位的負載是平均的 32 除以 4，也就是 8 倍，減掉 1，MaxVio 就是 7。這個 7 之後會反覆出現：只要看到某層 MaxVio 等於 7，意思就是那層完全崩潰。

CV² 是變異數除以平均的平方，看的是整體的離散程度，0 也代表完全均勻。一個看最壞的那一位，一個看整體。崩潰時 CV² 也剛好是 7，這是我從定義推的，不是實驗數字。

下一頁看兩種讓負載平均的做法。
-->

---
layout: default
clicks: 1
---

# 兩種讓負載平均的做法

<MoeBlock
  vt="moe-block"
  :width="600"
  :labels="{ scoring: '打分 Scoring', selection: '選擇 Selection', combine: '合併 Combine', balance: '負載平衡 Balancing', signal: '學習訊號 Learning signal' }"
  :variant="$clicks < 1 ? 'b0' : 'b1'"
/>

<div class="bal">
  <div :class="{ 'is-dim': $clicks >= 1 }">
    <h4><span class="sw gray" />經典配方 B0（Switch、GShard）</h4>
    <p>在總 loss 裡多加一項 <b>Aux loss</b>：負載越不平均，這項越大。它的梯度和語言模型的梯度一起更新 router，把 token 推向較閒的專家。</p>
  </div>
  <div v-click="1">
    <h4><span class="sw blue" />主基準 B1（DeepSeek-V3）</h4>
    <p>不加 loss。每位專家有一個 <b>bias</b>，只在挑 Top-4 時加到分數上；每一步把太忙的專家調低、太閒的調高。router 只從語言模型 loss 學。</p>
  </div>
</div>

<style>
.bal {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2.4rem;
  margin-top: 0.6rem;
}
.bal h4 {
  margin: 0 0 0.3rem;
  font-size: 19px;
  font-weight: 600;
}
.bal p {
  margin: 0;
  font-size: 17px;
  line-height: 1.5;
}
</style>

<!--
這頁回答：怎麼讓 token 平均分給各位專家。業界有兩種主流做法，也就是我們的兩個基準。

先看 B0，Switch Transformer 和 GShard 的經典配方。它在總 loss 裡多加一項 Aux loss，負載越不平均，這一項越大。重點在圖下方那條線：這個平衡 loss 的梯度直接流進 router 的權重。也就是說 router 一邊學怎麼分派才能降低語言模型的 loss，一邊被平衡目標拉著走，兩股力量可能互相拉扯。

[click] 再看 B1，DeepSeek-V3 的做法，也是我們整場的主基準。它不加任何 loss。每位專家掛一個 bias，可以想成「選擇加分」：挑 Top-4 的時候用分數加 bias，太忙的專家加分每一步往下調，太閒的往上調。所以平衡只影響「選誰」，沒有任何平衡梯度進 router，router 的權重只從語言模型的 loss 學。

下一頁把兩者並排寫成公式，並說明為什麼 B1 是主基準。
-->

---
layout: default
---

# 主基準 B1：下一章每種 router 都拿來和它比

<div class="compact anchor mt-6">

| | 打分 | 平衡 |
|---|---|---|
| <span class="sw gray" />經典配方 B0 | softmax：32 個分數互相競爭 | Aux loss：$\mathcal{L}_{\text{aux}} = \alpha E \sum_i f_i P_i$，梯度進 router |
| <span class="sw blue" />主基準 B1 | sigmoid：各專家分數獨立 | bias += rate · sign(平均負載 − 自己的負載)<br>只用來挑 <span class="nowrap">Top-4</span>，不進合併權重 |

</div>

<p class="small muted mt-3">fᵢ：專家 i 實際分到的 token 比例。Pᵢ：router 給專家 i 的平均機率。E = 32 位專家。α 是 Aux loss 的係數，rate 是 bias 每步調整的幅度。</p>

<div class="anchor-notes">
  <p>B1 是參照點：下一章 14 種 router 的成績，都寫成和 B1 的差距。</p>
  <p>B0 相對 B1 同時換了打分和平衡兩件事，所以兩者的差距不能歸給其中任何一項。</p>
</div>

<style>
.anchor table {
  font-size: 17px;
}
.anchor td:first-child {
  white-space: nowrap;
}
.anchor .nowrap {
  white-space: nowrap;
}
.anchor-notes {
  margin-top: 1.6rem;
  font-size: 19px;
  line-height: 1.5;
}
.anchor-notes p {
  margin: 0 0 0.7rem;
}
</style>

<!--
這頁回答：兩個基準的精確定義，以及為什麼 B1 是主基準。

上一頁的兩種做法寫成表。B0 用 softmax 打分，32 個分數互相競爭；平衡靠 Aux loss，公式裡 f 是每位專家實際收到的 token 比例，P 是 router 給它的平均機率，兩者乘起來加總。f 是數出來的、不可微，所以梯度全部從 P 這一邊流進 router。Ch5 會再回到這個公式。

B1 用各自獨立的 sigmoid 打分；平衡靠 bias，每一步照這條規則更新：負載高於平均的專家 bias 往下調，低於平均的往上調。bias 只用來挑 Top-4，合成輸出時的權重不含 bias。

整場以 B1 當參照點：下一章 14 種 router 的 loss 都寫成比 B1 高或低多少。

要提醒一點：B0 相對 B1 一次改了兩件事，打分和平衡都換了。所以 B0 和 B1 的差距不能歸因給其中任何一項。

如果被問到：
為什麼合併權重不含 bias？因為 bias 只是為了調配流量；如果也進到加權，就等於直接改了模型的輸出。
為什麼選 B1 當主基準？它是目前大型 MoE 常用的配方，而且平衡不經過 loss，router 的梯度只反映語言模型本身，比較乾淨。
-->

---
layout: default
---

# S-scale：所有實驗共用的小模型

<div class="scale">
  <div class="stat"><div class="v num">12 <span>層</span></div><div class="k">第 0 層到第 11 層，寫作 L0–L11</div></div>
  <div class="stat"><div class="v num">583M</div><div class="k">總參數</div></div>
  <div class="stat"><div class="v num">187M</div><div class="k">每個 token 用到的參數</div></div>
  <div class="stat"><div class="v num">0.05%</div><div class="k">router 佔總參數的比例</div></div>
</div>

<div class="budgets">
  <div>
    <div class="v num">2.5B <span>tokens</span></div>
    <p>較便宜的訓練量：掃超參數、追查機制的實驗。</p>
  </div>
  <div>
    <div class="v num">10B <span>tokens</span></div>
    <p>主比較：下一章 14 種 router 各跑 2 個 seed。</p>
  </div>
</div>

<p class="seed"><b>seed</b>：同一設定只換隨機種子重跑。同一設定不同 seed 之間的差，就是雜訊。</p>

<p class="tiny muted">d = 768 · 詞表 128,256 · 1.3501 GFLOPs / training token · Lab 7 混料 12 個來源 · batch 524,288 tokens（seq_len 4096）· WSD schedule · Muon + AdamW · muP · 10B 的 2 個 seed 資料順序相同</p>

<style>
.scale {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.6rem;
  margin-top: 1.4rem;
}
.scale .v,
.budgets .v {
  font-size: 38px;
  font-weight: 600;
  line-height: 1.1;
}
.scale .k {
  margin-top: 0.3rem;
  color: var(--google-muted);
  font-size: 17px;
  line-height: 1.35;
}
.budgets .v span,
.scale .v span {
  font-size: 20px;
  font-weight: 500;
  color: var(--google-muted);
}
.budgets {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2.2rem;
  margin-top: 1.6rem;
  padding-top: 1.1rem;
  border-top: 1px solid var(--google-border);
}
.budgets p {
  margin: 0.4rem 0 0;
  font-size: 17px;
  line-height: 1.45;
}
.seed {
  margin: 1.5rem 0 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--google-border);
  font-size: 18px;
  line-height: 1.5;
}
</style>

<!--
這頁回答：所有實驗是在什麼樣的模型和訓練條件下跑的。我們把這個設定叫 S-scale，後面會一直出現。

先建立尺度感：這是一個小模型，12 層，後面講第幾層時寫成 L0 到 L11，L0 就是最靠近輸入的第一層。B1 總共五億八千多萬參數，但每個 token 實際用到的只有一億八千多萬，這就是 Sparse MoE 的意思。router 非常小，12 層加起來只有 29 萬 5 千個參數，佔總參數的 0.05%。第一題「學一個 router 值多少」，問的就是這 0.05% 的價值。

下面兩個訓練量要記住。2.5B tokens 是便宜的版本，拿來掃超參數和做後半段的機制實驗；10B tokens 是下一章主比較用的，每組 2 個 seed。後面看到 3.0 開頭的 loss 通常是 10B，3.2 開頭的是 2.5B，兩者不能直接比。

seed 大家都熟：同一設定換隨機種子重跑。同一設定的 seed 之間有多大差異，就是我們的雜訊水準，後面判斷「有沒有差」全靠它。

最下面一行是其他規格，給有興趣的人對照。所有結論都只在這個尺度成立。下一頁講我們怎麼選量尺。
-->

---
layout: default
clicks: 1
---

# 下游 benchmark 分不出 router，held-out loss 可以

<div class="fr-grid">
<div class="fr-text">
  <p><b>下游 bpb</b>：換 seed 重跑的變動比 router 之間的差還大。答對率則接近亂猜。</p>
  <p class="muted">F 值 = router 之間的差異 ÷ 同一 router 換 seed 的差異。bpb 的 F ≈ 0.6，小於 1，量不出誰好。</p>
  <p v-click="1"><b>held-out loss</b>：在訓練沒看過的同分布文件上算的 next-token 交叉熵（nats/token）。F ≈ 200，差異遠大於 seed 雜訊。</p>
  <p v-click="1" class="muted">兩種量尺排出的名次，相關係數只有 −0.02。</p>
</div>
<Ch1FRatio vt="ch1-fratio" :at="$clicks" :width="430" />
</div>

<style>
.fr-grid {
  display: grid;
  grid-template-columns: 1fr 430px;
  gap: 2.2rem;
  align-items: center;
  margin-top: 1.2rem;
}
.fr-text {
  font-size: 17px;
  line-height: 1.5;
}
.fr-text p {
  margin: 0 0 0.75rem;
}
</style>

<!--
這頁回答：我們一開始用什麼量尺，為什麼不行，換成什麼之後效果如何。這是量尺校準的故事，對任何做小規模實驗的人都有參考價值。

要比較 11 個學出來的 router，最自然的做法是看下游 benchmark，我們用 Flock 的英文套件：三組看答對率，三組看 bpb，也就是模型讀題目文字時每個 byte 花幾個 bit，越低越好。在這麼小的模型上，答對率接近亂猜；bpb 是連續的，但雜訊太大，同一個 router 換 seed，mean bpb 的標準差是 0.011，比不同 router 之間的差距還大。

右邊的 F 值就是在量這件事：不同 router 之間的差異，除以同一 router 換 seed 的差異。虛線是 F 等於 1，訊號跟雜訊一樣大。bpb 的 F 大約 0.6，落在虛線左邊，用它排名，排出來的主要是雜訊。注意 F 軸是對數尺度，每一格是十倍。

[click] 換成 held-out loss：拿 85,479 份訓練時沒看過、但跟訓練資料同分布的文件，共 41.8M tokens，算平均交叉熵，也就是訓練 loss 在沒看過的資料上算。換 seed 的標準差降到 0.0015 nats，F 大約 200，落在虛線右邊兩個數量級。

回頭對照：用 held-out loss 給 11 個 router 排名，跟 bpb 的排名相關係數是 −0.02，幾乎是零。如果當初只看 bpb，排出來的名次跟真正的品質差異毫無關係。

後面判斷「兩個方法差多少才算不同」，規則是兩組 2-seed 平均差超過 0.003 nats，由 0.0015 的 seed 標準差推得。

如果被問到：
下游任務不重要嗎？重要，但在這個尺度它量不出 router 之間的差別；Ch6 仍會報 basic_skills 當旁證。
bpb 的標準差和 loss 的標準差單位不同，能直接比嗎？不能，所以我們比的是 F 這個無單位的比值。
-->
