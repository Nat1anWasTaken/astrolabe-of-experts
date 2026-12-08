---
layout: section
---

# 從架構上動手，能補回 AoE 和 B1 的差距嗎？

Ch3 找到 AoE 打分的兩個限制：norm 可能被專家固定偏移主導，而且只反映輸出大小、不反映方向。這一章試三個針對性的修法。

<div class="mt-10">
  <RoadMap current="ch4" dark vt />
</div>

<!--
這一章回答一個問題：Ch3 診斷出 AoE 的前提有問題，那如果從架構和工程上動手修，能不能把它和主基準 `B1` 的差距補回來？

先回顧 Ch3 的兩個限制。第一，有些專家的 norm 天生就大，跟 token 無關，這叫專家固定偏移；被它主導時，比 norm 排的是「哪位專家」，不是「這個 token 適合誰」。第二，norm 只反映輸出有多大，不反映輸出的方向對不對。

這一章的三個修法，前兩個直接對著這些限制設計，第三個是 AoE 作者自己的後續作品 UoE，改回全秩專家，第一次做到和 `B1` 算力幾乎相等。

先講結論方向：三條路在我們的小規模設定上都沒把差距補起來，但每條路失敗的方式不一樣，這是這一章要交代清楚的。

下一頁先把三個修法放在同一張圖上。
-->

---
clicks: 3
---

# 三個修法，各自對準一個問題

<SwigluExpert
  vt="swiglu"
  :width="560"
  :node="['down', 'act', 'down', 'inter'][$clicks]"
  :mod="[null, 'norm', 'lowrank-up', 'uoe'][$clicks]"
  :low-rank="$clicks !== 3"
/>

<div class="ch4-map">
  <div class="hd" v-show="$clicks >= 1"><span></span><span>對準的問題</span><span>改在專家的哪裡</span></div>
  <div :class="{ dim: $clicks !== 1 }" v-show="$clicks >= 1">
    <span>每位專家的分數正規化</span>
    <span>有些專家的 norm 天生就大（固定偏移）</span>
    <span>取完 norm 之後，換到每位專家自己的尺度上再比</span>
  </div>
  <div :class="{ dim: $clicks !== 2 }" v-show="$clicks >= 2">
    <span>專家只用低秩向量計算</span>
    <span>打分只看壓縮過的 xAₑ，計算卻用完整的 x</span>
    <span>up 分支改讀 xAₑ</span>
  </div>
  <div :class="{ dim: $clicks !== 3 }" v-show="$clicks >= 3">
    <span>UoE（AoE 作者的後續設計）</span>
    <span>低秩專家容量受限，算力也比 B1 多</span>
    <span>改回全秩專家，只先算前 16 維來打分</span>
  </div>
  <p v-show="$clicks === 0" class="small" style="margin: 0.3rem 0 0">原版 AoE：每位專家先算 xAₑ（768 維壓到 128 維），比它的 norm，選 Top-4</p>
</div>

<style>
.ch4-map { margin-top: 0.4rem; font-size: 17px; line-height: 1.35; }
.ch4-map > div { display: grid; grid-template-columns: 12rem 1fr 1fr; column-gap: 1.2rem; padding: 4px 0; transition: opacity var(--dur-step) var(--ease-standard); }
.ch4-map > div > span:first-child { font-weight: 600; }
.ch4-map .hd { color: var(--google-muted); font-size: 15px; border-bottom: 1px solid var(--viz-grid); }
.ch4-map .dim { opacity: 0.35; }
</style>

<!--
這一頁是整章的地圖。圖是 Ch3 那張 SwiGLU 專家計算圖：橘色虛線是暫停線，線左邊是 32 位專家都要先算的部分，右邊是只有被選中的 Top-4 才算完的部分。

起點是原版 AoE：每位專家先用 Aₑ 把輸入從 768 維壓到 128 維，得到 xAₑ，在這個 down 節點停下來，比 norm 大小選 Top-4。

[click] 第一個修法是每位專家的分數正規化，對準 Ch3 的固定偏移。圖的結構不變，只是取完 norm 之後，換到每位專家自己的尺度上再比。暫停點可以放在 down、gate 或 act，圖上示範的是 act。

[click] 第二個修法是讓專家只用低秩向量計算。注意 up 分支的輸入線：原本 up 讀完整的 x，現在改接到 xAₑ 後面。打分看到什麼，計算就只用什麼。這對準的是「被評分的向量和專家實際計算的輸入不一致」。

[click] 第三個是 UoE。低秩分解拿掉，回到全秩專家；每位專家只取前 16 維，一路算到 inter 再取 norm。上面那條細橘條就是被切出來的 16 維。它對準的是公平算力和全秩容量。

接下來依序看三個修法，先從正規化開始。
-->

---

# 先把每位專家的分數換到同一把尺上

<div class="ch4-two">
<div>

原版 AoE 直接比 norm 大小。如果某位專家的 norm 天生偏大，不管來的是哪個 token，它都容易入選。

正規化的做法：對每位專家，減掉它自己的平均 norm，再除以它自己的標準差。這兩個數隨訓練持續更新。

比的就變成「這個 token 讓這位專家比平常高多少」，而不是「誰的 norm 本來就大」。

</div>
<SwigluExpert vt="swiglu" :width="400" node="act" mod="norm" bare />
</div>

<style>
.ch4-two { display: grid; grid-template-columns: 1fr 400px; column-gap: 2rem; align-items: center; margin-top: 1.2rem; font-size: 19px; }
.ch4-two p { margin: 0 0 0.9rem; }
</style>

<!--
這一頁講第一個修法的想法。

Ch3 看到，有些專家的 norm 天生就大，跟 token 無關。原版 AoE 直接比 norm 大小，這種專家就會一直入選，分數排的是「哪位專家」而不是「哪個 token 適合誰」。

做法很直接：每位專家維護自己的平均 norm 和標準差，分數先減平均、再除標準差，也就是右圖下方那個式子。這樣大家都放在「比自己平常高多少」這把尺上比。

工程上，平均和標準差是用指數移動平均追蹤的，不經過梯度，用 fp32 算，而且用前一步的統計，讓訓練和評估用同一套數字。

下一頁講這個實驗要做的三個選擇。
-->

---
clicks: 2
---

# 正規化要搭配三個選擇，一共 60 種組合

<SwigluExpert vt="swiglu" :width="460" :node="['down', 'gate', 'act'][$clicks]" mod="norm" bare />

<div class="ch4-axes">
  <span>怎麼正規化</span><span>不做；只減平均；減平均再除標準差；換成分位數（在這位專家過去的分數裡排第幾）</span><span class="n">4 種</span>
  <span>停在哪個節點</span><span>down、gate、act：越往右看得越多，試跑越貴</span><span class="n">3 種</span>
  <span>怎麼維持平衡</span><span>完全不平衡；B1 式的 bias（3 種變體）；Aux loss</span><span class="n">5 種</span>
</div>

<p class="small muted" style="margin: 0.5rem 0 0">每組都只跑一個 seed，用來篩方向。統計量的更新速度先掃過一輪再固定；數值精度也用 fp64 查過，不影響選出的專家。</p>

<p class="tiny muted" style="margin: 0.2rem 0 0">R2-N · 2.5B tokens · seed 42</p>

<style>
.ch4-axes { display: grid; grid-template-columns: 7.5rem 1fr 3rem; column-gap: 1rem; row-gap: 0.3rem; margin-top: 0.5rem; font-size: 17px; line-height: 1.35; }
.ch4-axes > span:nth-child(3n+1) { font-weight: 600; }
.ch4-axes .n { text-align: right; font-variant-numeric: tabular-nums; }
</style>

<!--
這一頁交代實驗設計。正規化本身之外，還有三個選擇要做，我們把它們全部交叉。

第一，怎麼正規化：不做；只減平均；減平均再除標準差；或者換成分位數，也就是這個分數在這位專家過去的分數裡排第幾。

第二，暫停點停在哪：圖上現在在 down，[click] 往右移到 gate，[click] 再到 act。越往右，看到的資訊越多，但 32 位專家都要多算一段。

第三，怎麼維持平衡：完全不做；`B1` 那種不經過 loss 的 bias，有三種變體，包括加在選擇分數上的兩種強度；或者 Aux loss，係數 0.01。

4 乘 3 乘 5，一共 60 組，每組 2.5B tokens，只有一個 seed。所以這個網格是用來篩方向，不是用來分高下。

兩個數值稽核，口頭帶過就好。第一，開了正規化之後，原始 norm 不再被約束，會一直漂，第 0 層的平均從 40 漂到 230 都有。追蹤平均的 EMA decay 我們掃了 24 個 run：0.9 平均落後 2.25 個標準差，0.8 落後 1.41 個，兩者各有 2 個 run 崩潰；0.7 以下追得夠快，但第 1 和第 11 層出現尖峰，loss 多 0.04。最後選 lag 較低的 0.8。第二，gate 節點的 Gram 條件數峰值到 7.6 乘 10 的 6 次方，但用 fp64 重算，Top-4 選擇的偏差最多 0.052%，低於事先定的 0.5% 紅線。

如果被問到：
「0.8 也有崩潰，為什麼選它？」0.9 一樣有 2 個崩潰，0.8 落後較少；0.7 以下則換來尖峰和 loss 退步。

下一頁看結果。
-->

---
clicks: 2
---

# 只靠正規化擋不住崩潰，搭配 bias 才穩

<div class="ch4-res">
<div class="ch4-find">
  <div>
    <p>不做任何平衡時，12 組有 11 組崩潰。</p>
    <p class="small muted">正規化只把尺度拉齊，不會阻止 token 擠到少數專家。</p>
  </div>
  <div v-click="1">
    <p>正規化和 Aux loss 互相衝突。</p>
    <p class="small muted">在 down 節點，loss 變差 0.04–0.105 nats；用分位數時，每個節點都讓第 1 層崩潰。</p>
  </div>
  <div v-click="2">
    <p>正規化搭配 bias，全部不崩潰。</p>
    <p class="small muted">最好的組合：act 節點、分位數、bias，loss 3.2281。</p>
  </div>
</div>
<div>
  <p class="tiny muted" style="margin: 0 0 0.3rem">完全不平衡的 12 組</p>
  <Ch4NobalGrid :width="360" />
</div>
</div>

<p class="tiny muted" style="margin-top: 0.4rem">R2-N · 2.5B tokens · 單一 seed · held-out loss，越低越好</p>

<style>
.ch4-res { display: grid; grid-template-columns: 1fr 360px; column-gap: 2rem; align-items: start; margin-top: 1rem; }
.ch4-find { font-size: 19px; }
.ch4-find > div { margin-bottom: 1rem; }
.ch4-find p { margin: 0.1rem 0; }
</style>

<!--
這一頁是 60 組的三個發現。

先看右邊這張格子：完全不做平衡的那 12 組，4 種正規化乘 3 個節點，11 組崩潰，也就是大部分 token 擠到少數幾位專家。唯一存活的是 act 節點加「只減平均」，loss 3.2526。直覺上，正規化只是把尺度拉齊，它沒有任何力量去阻止少數專家把 token 搶走，所以光靠它不行。

[click] 第二個發現：正規化和 Aux loss 會打架。在 down 節點，加了正規化再加 Aux loss，loss 變差 0.04 到 0.105 nats，這遠大於 seed 雜訊。最明顯的例子是 down、只減平均、Aux 的 3.3374，對比不做正規化的 down、Aux 3.2327。而且分位數配 Aux，在每個節點都會讓第 1 層崩潰。為什麼會打架，我們只觀察到現象，沒有做因果檢驗。

[click] 第三個發現：正規化配 bias，可以維持不崩潰。最好的無崩潰組是 act 節點、分位數、加在選擇分數上的 bias，3.2281；如果堅持用最便宜的 down 節點，最好的是 down、只減平均、bias，3.2309。

這一頁全部是單一 seed，小差距不能當真，下一頁處理。

如果被問到：
「其他格子的數字呢？」計畫只整理了這幾個關鍵格，這裡不逐一列。
-->

---
clicks: 2
---

# 正規化只追平 Aux loss，落後 B1 0.016 nats

<DotPlot
  :width="852"
  :label-width="400"
  :domain="[3.208, 3.240]"
  :ticks="[3.21, 3.22, 3.23, 3.24]"
  :row-height="60"
  :rows="[
    { id: 'aux', label: '原版 AoE + Aux loss', sub: '對照', value: 3.2319, tone: 'ink' },
    { id: 'aq', label: 'act 節點 + 分位數 + bias', sub: '算力 +9%', value: 3.2297, tone: 'orange' },
  ]"
  :band="{ lo: 3.2265, hi: 3.2373, label: 'seed 雜訊門檻 ±0.0054', step: 1 }"
  :refs="[{ value: 3.2133, label: 'B1（單一 seed）', tone: 'blue', step: 2 }]"
  :at="$clicks"
  axis-label="held-out loss（nats），越低越好"
/>

<p class="small" style="margin: 0.6rem 0 0">60 組都只跑一個 seed，前三名只差 0.0005，分不出高下。這兩列是後來各補到 2 個 seed 的平均。</p>

<p v-click="1" class="small" style="margin: 0.3rem 0 0">差 0.0022，在門檻之內：沒觀察到差異，不等於一樣好。這個配方還讓訓練吞吐慢 16–19%。</p>

<p class="tiny muted" style="margin-top: 0.3rem">R2-N 配方於 R2-L 對照組 · 2.5B tokens · 2 seeds</p>

<!--
這一頁回答：最好的正規化配方，到底比原版 AoE 好多少？

先講為什麼不能直接用上一頁的數字：60 組都只跑一個 seed，前三名無崩潰組彼此只差 0.0005，完全在雜訊裡。後來在下一個實驗裡，我們把這些配方的對照組補到 2 個 seed，這一頁用的是那裡的平均。

看圖：原版 AoE 加 Aux loss 是 3.2319，act 節點加分位數加 bias 是 3.2297，差 0.0022，正規化略低一點。

[click] 灰色帶是這組實驗用 2 個 seed 估出來的雜訊門檻，正負 0.0054，差距要超過它才算真的差異。0.0022 在帶子裡，所以是「沒觀察到差異」，不是「證明一樣好」。而且這個配方要多花 9% 的 FLOPs，訓練吞吐降 16 到 19%。

[click] 再把 `B1` 放上來：3.2133。最好的正規化配方和它差大約 0.016 nats，這是 3.2297 減 3.2133 算出來的。注意 `B1` 這個數是 2.5B、單一 seed，所以它是參考位置，不是嚴格的配對比較；不過 0.016 大約是門檻的三倍，方向是清楚的。

小結：分數正規化處理了固定偏移，但沒有補回和 `B1` 的差距。

下一個修法換一個角度：打分看到的和計算用的不一致。
-->

---

# 如果專家只用它被打分的那段資訊計算呢？

<div class="ch4-two">
<div>
  <p>原版 AoE 用壓縮後的 xAₑ（128 維）打分，入選後 up 分支卻讀完整的 x（768 維）。分數看到的，和專家實際用來計算的，不是同一份東西。</p>
  <p>這個修法讓 up 分支改讀 xAₑ：打分看到什麼，計算就只用什麼。</p>
  <p>up 分支變小，參數會變少，所以比兩種寬度：</p>
  <div class="ch4-w">
    <span>寬度 512</span><span>和原版一樣寬，總參數少 126M</span>
    <span>寬度 832</span><span>加寬到總參數和算力都與原版完全相同</span>
  </div>
</div>
<SwigluExpert vt="swiglu" :width="380" node="down" mod="lowrank-up" bare />
</div>

<p class="tiny muted" style="margin-top: 0.8rem">R2-L · 2.5B tokens · 2 seeds · 各套用上一段 3 個不崩潰的平衡配方</p>

<style>
.ch4-two { display: grid; grid-template-columns: 1fr 380px; column-gap: 2rem; align-items: center; margin-top: 1rem; font-size: 19px; }
.ch4-two p { margin: 0 0 0.8rem; }
.ch4-w { display: grid; grid-template-columns: 5.5rem 1fr; row-gap: 0.25rem; }
.ch4-w > span:nth-child(odd) { font-weight: 600; }
</style>

<!--
第二個修法想處理的是一個不一致。原版 AoE 用 xAₑ 這 128 維來打分，但專家入選後真正計算時，up 分支讀的是完整的 768 維 x。也就是說，判斷「這位專家適不適合」時看的東西，和專家實際拿來工作的東西不一樣；norm 看不到的那部分輸入，也會影響輸出的方向。

做法是把 up 分支的輸入改成 xAₑ，圖上 up 的輸入線改從 down 那裡接過來。這樣專家完全只用被打分的那段資訊工作。

up 分支從讀 768 維變成讀 128 維，參數會少。所以開兩種寬度。寬度 512 和原版一樣，總參數少 126M，是「不補參數」的版本。寬度 832 是算出來的：總參數 495.3M、每個 token 用到的參數 209.0M、每 token 1.4805 GFLOPs，和原版 AoE 精確相同，是公平比較的版本。

兩種寬度都套在上一段挑出來的 3 個不崩潰配方上：Aux loss、act 加分位數加 bias、down 加只減平均加 bias。每組 2 個 seed，加上對照組一共 15 個 run。

下一頁看結果。
-->

---
clicks: 2
---

# 只用打分的資訊計算，六組全部變差

<Ch4RangePlot
  :domain="[-0.006, 0.04]"
  :ticks="[0, 0.01, 0.02, 0.03, 0.04]"
  :label-width="300"
  :rows="[
    { id: 'f512', label: '寬度 512', sub: '總參數少 126M', lo: 0.0339, hi: 0.0372, tone: 'orange' },
    { id: 'f832', label: '寬度 832', sub: '參數、算力都相同', lo: 0.0092, hi: 0.0142, tone: 'orange' },
  ]"
  :band="{ lo: -0.0054, hi: 0.0054, label: 'seed 雜訊門檻 ±0.0054' }"
  :refs="[{ value: 0, label: '同配方原版' }]"
  axis-label="比同配方原版多出的 held-out loss（nats），越右越差；線段是 3 個配方的範圍"
/>

<ul class="ch4-l">
  <li v-click="1">也更容易崩潰：兩個用正規化的配方，每個 run 都在第 0 層崩潰，其中一個在訓練結束前恢復。</li>
  <li v-click="2">我們只試了 128 維。退步是否因為 128 維太窄、卡住了 up 分支，還沒有驗證。</li>
</ul>

<p class="tiny muted">R2-L · 2.5B tokens · 2 seeds · 15 runs</p>

<style>
.ch4-l { font-size: 18px; margin-top: 0.8rem; }
.ch4-l li { margin-block: 6px; }
</style>

<!--
這一頁回答：讓專家只用被打分的資訊工作，會不會比較好？答案是全部變差。

怎麼讀這張圖：橫軸是和同一個配方的原版比，loss 多了多少，往右是變差。每條線不是信賴區間，而是 3 個配方的範圍：最好的配方在左端，最差的在右端。灰色帶是 2 個 seed 估出的雜訊門檻 0.0054，大約是 pooled SD 0.00269 的兩倍。

寬度 512 的三組落後 0.0339 到 0.0372，這有一部分是參數少了 126M，不意外。重點是寬度 832 這一列：參數和算力完全對齊，仍然落後 0.0092 到 0.0142，全部在門檻外。其中 act 分位數那組的 832 版甚至多花 5.1% FLOPs，也一樣變差。

[click] 另一個代價是更容易崩潰。act 加分位數的配方，4 個 run 全部在第 0 層短暫崩潰，MaxVio 到 4.7 到 5.8，訓練結束時恢復。down 只減平均的配方，拿掉 bias 以後，4 個 run 全部在第 0 層崩潰。

[click] 機制上我們只有觀察：在 down 配方裡，第 0 層原始分數的平均反而比對照組小很多，Aux 寬度 832 只有 2.1，對照組是 26.3；但 Aₑ 的大小和對照組差不多。我們事先登記的解釋是 128 維太窄，卡住了 up 分支的輸入。但只測了 rank 128，沒有掃更高的秩，所以這個解釋還沒被直接驗證。

如果被問到：
「是不是寬度 832 選得不好？」832 是為了精確對齊參數和算力算出來的，不是調出來的；要排除容量問題，下一步是掃更高的 rank。

下一個修法是 AoE 作者自己的後續作品：UoE。
-->

---
clicks: 1
---

# UoE：全秩專家，試跑的部分也拿來用

<SwigluExpert vt="swiglu" :width="520" node="inter" mod="uoe" :low-rank="false" bare />

<ul class="ch4-u">
  <li>拿掉低秩分解，回到全秩專家。每位專家只先算前 16 維，算到 inter 取 norm，選 Top-4。</li>
  <li>32 位 × 16 維的試跑結果不丟掉，加總成一位「虛擬共享專家」，取代原本每個 token 都會經過的共享專家。</li>
  <li v-click>每個 token 的算力比 B1 少 0.9%：第一個和 B1 幾乎等算力、不用 router 而由專家自己打分的設計。</li>
</ul>

<p class="tiny muted" style="margin-top: 0.3rem">Union-of-Experts（R2-U）· ACL 2026 · AoE 作者的後續作品</p>

<style>
.ch4-u { font-size: 18px; margin-top: 0.4rem; }
.ch4-u li { margin-block: 5px; }
</style>

<!--
第三條路不是我們自己設計的，是 AoE 作者在 ACL 2026 的後續作品，Union-of-Experts，簡稱 UoE。

直覺是這樣：前一個修法顯示，把專家綁在 128 維上會傷表現。UoE 就把低秩拿掉，回到全秩的 SwiGLU 專家。但如果 32 位專家都要全秩試跑，太貴了。它的折衷是：每位專家只取前 16 維神經元，32 乘 16 剛好是 512 維，也就是一位專家的寬度。這 16 維一路算到 inter，也就是 gate 和 up 相乘之後，取 norm 選 Top-4。

最巧的地方是：這 512 維的試跑結果不浪費，加總起來當作一位「虛擬共享專家」，取代原本獨立的共享專家。共享專家就是 `B1` 架構裡每個 token 都會經過的那一位固定專家。

[click] 這樣一來，每個 token 1.338 GFLOPs，`B1` 是 1.350，少 0.9%。前面的原版 AoE 和正規化版都比 `B1` 多花算力，所以這是第一次能在差不多的成本下比。

還有一件我們復現時查到的事，下一頁會用到：論文主張不需要 Aux loss 也能平衡，但公開的程式碼預設開著 Aux loss，係數 0.01，而論文裡的 expert bias 在程式碼裡沒有接上。另外論文的 "load entropy" 實際算的是單一 token 的 softmax 熵，不是跨 token 的負載分佈；論文的比較基準是 softmax MoE，比我們的 `B1` 弱。這些只是客觀記錄我們復現的依據，不是在評價論文。
-->

---

# UoE 比原版 AoE 好，但仍落後 B1 0.018 nats

<DotPlot
  vt="ch4-ladder"
  :width="852"
  :label-width="420"
  :value-width="90"
  :domain="[-0.002, 0.034]"
  :ticks="[0, 0.01, 0.02, 0.03]"
  signed
  :row-height="52"
  :rows="[
    { id: 'virtual', label: 'UoE', sub: '算力 −0.9%', value: 0.0181, tone: 'orange' },
    { id: 'r2', label: '原版 AoE + Aux loss', sub: '算力 +9.7%', value: 0.0312, tone: 'ink' },
  ]"
  :refs="[{ value: 0, label: 'B1 3.0016', tone: 'blue' }]"
  axis-label="比 B1 多出的 held-out loss（nats），越右越差；算力都和 B1 比"
/>

<p class="small" style="margin: 0.8rem 0 0">先用 2.5B tokens 試跑時，UoE 比原版 AoE 還差，達到我們事先訂的門檻，所以改用 10B tokens、2 個 seed 確認。所有設定都沒有崩潰。</p>

<p class="small" style="margin: 0.4rem 0 0">UoE 也帶 Aux loss：論文說不需要，但公開程式碼預設開著。以下 α 指 Aux loss 的係數，也就是它在總 loss 裡的權重。</p>

<p class="tiny muted" style="margin-top: 0.3rem">R2-U Phase 1–2 · 10B tokens · 2 seeds</p>

<!--
這一頁回答：在幾乎等算力的條件下，UoE 和 `B1` 差多少？

先講怎麼走到 10B。2.5B tokens 時，UoE 是 3.2505，比原版 AoE 加 Aux loss 的 3.2327 還差，觸發我們事先訂的門檻，所以拉到 10B tokens、2 個 seed 再看。所有設定都沒有崩潰。

怎麼讀這張圖：藍線是 `B1`，10B 的 loss 3.0016；每個點是比 `B1` 多多少，往右是更差。

UoE 落後 0.0181，原版 AoE 落後 0.0312。UoE 確實比原版好了 0.0131，而且還比 `B1` 少花 0.9% 算力；但仍明顯落後 `B1`，大約是 Ch1 那個 0.003 nats 雜訊門檻的 6 倍。

第二段文字很重要：UoE 也有 Aux loss。論文說不需要，但公開程式碼預設 Aux loss 係數 0.01，我們照著做。α 就是 Aux loss 的係數。下一頁拆解差距時，各列的 α 不完全一樣，所以要先講清楚。

如果被問到：
「seq-level 還是 batch-level 的 Aux？」2.5B 時兩者只差 0.0002。

下一頁一次改一個地方，看這 0.018 從哪裡來。
-->

---
clicks: 4
---

# 差距多半來自拿掉真的共享專家

<DotPlot
  vt="ch4-ladder"
  :width="852"
  :label-width="420"
  :value-width="90"
  :domain="[-0.002, 0.034]"
  :ticks="[0, 0.01, 0.02, 0.03]"
  signed
  :row-height="40"
  :rows="[
    { id: 'linear', label: '線性 router，換成 UoE 規則與 Aux', sub: '算力 ±0%', value: 0.0029, tone: 'blue', step: 1 },
    { id: 'routeonly', label: '改由專家前 16 維打分，結果丟掉', sub: '+3.5%', value: 0.0088, tone: 'orange', step: 2 },
    { id: 'virtualshared', label: '試跑結果加總成虛擬共享專家', sub: '+5.4%', value: 0.0032, tone: 'orange', step: 3 },
    { id: 'virtual', label: '拿掉真的共享專家（完整 UoE）', sub: '−0.9%', value: 0.0181, tone: 'orange' },
    { id: 'r2', label: '原版 AoE + Aux loss', sub: '+9.7%', value: 0.0312, tone: 'ink' },
  ]"
  :refs="[{ value: 0, label: 'B1 3.0016', tone: 'blue' }]"
  :highlight="$clicks === 4 ? ['virtualshared', 'virtual'] : []"
  :at="$clicks"
  axis-label="比 B1 多出的 held-out loss（nats），越右越差；算力都和 B1 比"
/>

<p class="small" style="margin: 0.4rem 0 0">前三列都保留真的共享專家。拿掉它，差距從 0.0032 擴大到 0.0181。</p>

<p class="tiny muted" style="margin: 0.3rem 0 0">α 不全相同：第 1、4 列 0.001，第 2、3 列 0.01，只有第 2、3 列可直接比。結論限於我們的小規模設定，不等於否定論文在 100B tokens、AdamW 下的結果。</p>

<p class="tiny muted" style="margin-top: 0.2rem">R2-U Phase 3 · 10B tokens · 2 seeds</p>

<!--
這一頁把 UoE 和 `B1` 之間的差距一步一步拆開。畫面上一開始還是剛才那兩個點。

[click] 第一列：還是一個線性 router，也保留真的共享專家，但選專家和合併的規則換成 UoE 的：直接取原始分數最高的 4 位，再只在這 4 位之間做 softmax 當合併權重；平衡也從 `B1` 的 bias 換成 Aux loss，α 是 0.001。這樣只比 `B1` 差 0.0029，算力一樣。代表光是換成 UoE 的選法、合併方式和 Aux loss，代價不大。

[click] 第二列：不用 router，改由每位專家的前 16 維打分，但試跑結果打完分就丟掉，保留真的共享專家。這是原論文的 Ablation 3。多花 3.5% 算力，還是落後 0.0088，比上一列多 0.0059。這大約是「用專家自己打分取代 router」的代價。

[click] 第三列：在第二列上，把 16 維的試跑結果加總成虛擬共享專家，同時保留真的共享專家。落後縮到 0.0032，追回 0.0056。這兩列的 α 都是 0.01，可以直接比；但第三列多花 1.8% 算力，不完全等算力。

[click] 最後看第三列和完整 UoE：主要差別是把真的共享專家拿掉，只留虛擬共享。拿掉後從 0.0032 退到 0.0181，多了 0.0149。在我們的規模上，用虛擬共享取代真的共享專家並不是免費的，這是 UoE 落後的最大來源。

三個限制要講：第一，各列的 α 不同，第三列和 UoE 之間也差了 α，所以這 0.0149 裡混有 α 的影響；第二，第三列不完全等算力；第三，這是 S-scale、Muon、muP、32 位專家選 4 的結果，不等於否定原論文在 100B tokens、AdamW 下的表現。

如果被問到：
「推論時改用全部專家的 norm 路由呢？」論文 Table 6 的做法，在我們 10B UoE 上會讓 held-out loss 上升 0.96 到 0.98 nats。
「原始分數會不會爆？」2.5B 訓練中原始分數可以升到大約 3,440。

下一頁收束這一章。
-->

---
clicks: 1
---

# 三個修法都沒讓 AoE 在等算力下追上 B1

<div class="ch4-sum">
  <span>分數正規化</span><span>和 Aux loss 在雜訊內打平，仍落後 B1 約 0.016 nats，而且更貴</span>
  <span>只用低秩向量計算</span><span>六組全部變差，參數算力對齊也一樣</span>
  <span>UoE</span><span>最接近，10B 仍落後 B1 0.018 nats；主要是拿掉了真的共享專家</span>
</div>

<p class="small" style="margin-top: 0.9rem">在我們的小規模設定下沒觀察到優勢，不等於這個方向不可行。我們暫時不把「由專家自己打分」的路由列為最終模型候選。</p>

<div v-click class="ch4-next">
  <p>還有一條線沒收：Ch2 裡原版 AoE 已經加了 Aux loss，10B 訓練到一半時，第 0 層的 MaxVio（最忙專家超出平均多少）仍升到 2.3–4.3。</p>
  <p>平衡目標本該把負載拉平，卻沒拉平。所以下一個問題和打分無關：平衡目標本身怎麼推 router，換一個更直接量負載的目標會不會更好？</p>
</div>

<style>
.ch4-sum { display: grid; grid-template-columns: 10.5rem 1fr; column-gap: 0.8rem; row-gap: 0.5rem; margin-top: 1rem; font-size: 19px; line-height: 1.4; }
.ch4-sum > span:nth-child(odd) { font-weight: 600; }
.ch4-next { margin-top: 1rem; padding-top: 0.8rem; border-top: 1px solid var(--viz-grid); font-size: 18px; }
.ch4-next p { margin: 0 0 0.4rem; }
</style>

<!--
收束這一章：在我們的架構和訓練配方下，三個修法都沒有讓等算力的自主路由接近 `B1`。

分數正規化處理了固定偏移，但最好也只是和 Aux loss 打平，還落後 `B1` 約 0.016，而且更貴。讓專家只用低秩向量計算，處理了打分和計算的不一致，結果六組全部變差。UoE 是最接近的，但 10B 仍落後 0.018，而且主要是拿掉真的共享專家造成的。

所以我們暫時收尾純自主路由作為最終模型候選的評估。要強調：這是「在 S-scale 下沒觀察到優勢」，不是證明這個方向不可行。

[click] 不過在追原版 AoE 的過程中，還有一條線沒收。Ch2 提過，原版 AoE 加了 Aux loss 係數 0.01，10B 訓練到一半時，第 0 層評估時的 MaxVio 到了 2.3 到 4.3，也就是最忙的專家遠比平均忙。Aux loss 本來就是為了把負載拉平，它卻沒拉平。

這讓我們開始懷疑，問題不只在打分，也在平衡目標本身。這是一個獨立的問題：不管 router 怎麼打分，平衡目標都會推它。下一章就從這裡開始：我們換了一個更直接量負載的平衡目標，結果反而更差，為什麼？
-->
