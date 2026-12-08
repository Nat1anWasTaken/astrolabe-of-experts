---
layout: section
---

# Routing 方式大橫評！

<div class="mt-8">
  <RoadMap current="ch2" dark vt />
</div>

<!--
這一章回答一個問題：在我們的小規模平台上，學一個 router 到底值多少？

上一章給了大家一把尺：held-out loss，兩組差距超過大約 0.003 nats 才算超出 seed 雜訊。這一章就把 14 種 routing 做法放上這把尺。順序是：先介紹四個錨點和其他 10 種方法各自在測什麼；然後看排行榜和它的限制；接著用四組跨方法的分析看排行榜背後的現象；最後挑出一個表現異常的方法 AoE，留到下一章追查。

下一頁介紹座標系的四個錨點。
-->

---
---

# 四個錨點，標出座標的刻度

<div class="ch2-anchors">
  <div class="ch2-anchor">
    <p class="an-name"><span class="sw blue" /> 主基準 <span class="an-code">B1</span></p>
    <p>DeepSeek-V3 的做法（Ch1）：sigmoid 打分，用不經過 loss 的 bias 調平衡。</p>
    <p class="an-tell">其他方法都和它比。</p>
  </div>
  <div class="ch2-anchor">
    <p class="an-name"><span class="sw blue" /> 經典配方 <span class="an-code">B0</span></p>
    <p>Switch、GShard 的做法（Ch1）：softmax 打分，加 Aux loss 調平衡。</p>
    <p class="an-tell">換一套主流配方，結果會差多少。</p>
  </div>
  <div class="ch2-anchor">
    <p class="an-name"><span class="sw gray" /> 凍結隨機 router <span class="an-code">F2</span></p>
    <p>router 隨機初始化後就不訓練，只靠 bias 維持平衡。</p>
    <p class="an-tell">它和主基準的差距，就是「學 router」換到的好處。</p>
  </div>
  <div class="ch2-anchor">
    <p class="an-name"><span class="sw gray" /> 按 Token ID 分派 <span class="an-code">F1</span></p>
    <p>每個 token id 永遠送去同一組專家，完全不看上下文。</p>
    <p class="an-tell">地板：不用任何上下文時有多差。</p>
  </div>
</div>

<style>
.ch2-anchors { display: grid; grid-template-columns: 1fr 1fr; gap: 1.6rem 2.2rem; margin-top: 2rem; font-size: 18px; line-height: 1.45; }
.ch2-anchor { padding: 0.9rem 1.1rem 0.7rem; border-top: 1px solid var(--viz-faint); }
.ch2-anchor p { margin: 0 0 0.45rem; }
.an-name { font-size: 20px; font-weight: 600; }
.an-code { font-size: 14px; font-weight: 400; color: var(--google-muted); margin-left: 0.3rem; }
.an-tell { color: var(--google-muted); }
</style>

<!--
這一頁回答：比較時拿誰當刻度。14 種方法裡有 4 種是錨點，其餘 10 種的位置都相對它們來讀。

左上是主基準 B1，DeepSeek-V3 的做法，Ch1 講過：sigmoid 打分，平衡靠一個不經過 loss 的 bias，每一步直接把過忙專家的選擇加分調低。所有方法都和它比。

右上是經典配方 B0，Switch 和 GShard 的做法：softmax 打分，加一項 Aux loss 讓梯度把 router 推向平衡。它告訴我們換一套主流配方會差多少。Ch1 提過，B0 對 B1 同時改了打分和平衡兩件事。

下面兩個是不學習的對照，用灰色。左下凍結隨機 router F2：router 隨機初始化後就凍住，不訓練，只靠 bias 讓負載平均。它和 B1 唯一的差別就是 router 有沒有學，所以兩者的差距就是學 router 換到的好處。右下按 Token ID 分派 F1：每個 token id 永遠送去同一組專家，不看上下文。它是地板。

下一頁看其他 10 種方法各自在測什麼想法。
-->

---
clicks: 2
---

# 其他 10 種方法各測一個想法（上）

<div class="ch2-knobs">
<div class="ch2-groups">
  <div class="kg" :class="{ 'is-dim': $clicks !== 0 }">
    <p class="kg-q">換打分函數或優化器，學到的 router 會更好嗎？</p>
    <p class="kg-m">√softplus 打分 <span class="kg-c">B2</span>：DeepSeek-V4 的打分函數。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2606.19348">DeepSeek-V4 · 2026</a></span></p>
    <p class="kg-m">router 改用 AdamW <span class="kg-c">O1</span>：只換 router 的優化器。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2502.16982">Moonlight (Muon) · 2025</a></span></p>
  </div>
  <div class="kg" :class="{ 'is-dim': $clicks !== 1 }">
    <p class="kg-q">router 不拿梯度、只跟著資料分群，夠不夠？</p>
    <p class="kg-m">線上分群 router <span class="kg-c">R3</span>：按 hidden state 做 K-means，每群對應一位專家。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2605.12476">Routers Learn the Geometry · 2026</a></span></p>
  </div>
  <div class="kg" :class="{ 'is-dim': $clicks !== 2 }">
    <p class="kg-q">讓 router 拿到更多梯度，會學得更好嗎？</p>
    <p class="kg-m">補密集梯度 <span class="kg-c">D1</span>：前向照常只用 4 位，反向替 router 補上所有專家的梯度。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2504.12463">Default MoE · NeurIPS 2025</a></span></p>
    <p class="kg-m">ReLU 路由 <span class="kg-c">D2</span>：分數過 ReLU 大於 0 就選，取代 Top-4，選法本身可微。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2412.14711">ReMoE · ICLR 2025</a></span></p>
  </div>
</div>
<MoeBlock
  vt="moe-block"
  :width="400"
  :focus="[['scoring', 'signal'], ['signal'], ['selection', 'signal']][$clicks]"
/>
</div>

<style>
.ch2-knobs { display: grid; grid-template-columns: 1fr 400px; gap: 1.6rem; align-items: center; margin-top: 0.8rem; }
.kg { padding: 0.55rem 0; border-bottom: 1px solid var(--viz-grid); transition: opacity var(--dur-step) var(--ease-standard); }
.kg:last-child { border-bottom: none; }
.kg p { margin: 0 0 0.25rem; }
.kg-q { font-size: 19px; font-weight: 600; line-height: 1.35; }
.kg-m { font-size: 16px; line-height: 1.35; }
.kg-c { font-size: 13px; color: var(--google-muted); }
.kg-refs { display: flex; flex-wrap: wrap; gap: 0 0.8rem; margin-top: 0.1rem; }
.kg-r { font-size: 13px; color: var(--google-muted); text-decoration: none; border-bottom: 1px solid var(--viz-grid); }
.kg.is-dim { opacity: 0.32; }
</style>

<!--
這一頁和下一頁回答：其他 10 種方法各自在測什麼想法。我把它們按想法分成五群，右邊是 Ch1 的 MoE 層圖，亮起來的地方就是這一群動的旋鈕。

第一群問：只換打分函數或優化器，學到的 router 會不會更好？√softplus 打分 B2 是 DeepSeek-V4 的打分函數，我們省掉了它額外的序列級平衡 loss。router 改用 AdamW 的 O1，只把 router 的優化器從 Muon 換成 AdamW，其他不動。

[click] 第二群問：router 不從 loss 拿梯度，只跟著資料的分布分群，夠不夠？線上分群 router R3 對 hidden state 做線上 K-means，每個群心對應一位專家。它和凍結隨機 router 一樣不拿梯度，但它會跟著資料更新。

[click] 第三群問：一般 Top-4 只讓被選中的 4 位專家把梯度傳回 router，如果給 router 更多梯度，會不會學得更好？補密集梯度 D1，前向照常只用 4 位，反向時替 router 補上所有 32 位專家的梯度，沒被選中的專家輸出用歷史平均估計。ReLU 路由 D2，用「分數過 ReLU 大於 0 就選」取代 Top-4，讓選擇本身可微，再用一個懲罰把平均專家數控制在 4。

下一頁是另外兩群。
-->

---
clicks: 1
---

# 其他 10 種方法各測一個想法（下）

<div class="ch2-knobs">
<div class="ch2-groups">
  <div class="kg" :class="{ 'is-dim': $clicks !== 0 }">
    <p class="kg-q">讓 token 用不同數量的專家，或反過來由專家挑 token？</p>
    <p class="kg-m">專家挑 token <span class="kg-c">C1</span>：每位專家挑自己要處理的 token；推論時改用小預測器代替。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2202.09368">Expert Choice · NeurIPS 2022</a><a class="kg-r" href="https://arxiv.org/abs/2404.02258">Mixture-of-Depths · 2024</a></span></p>
    <p class="kg-m">Top-p 路由 <span class="kg-c">A1</span>：照分數累加，到門檻 p 為止，專家數可變。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2403.07652">Harder Tasks Need More Experts · ACL 2024</a></span></p>
    <p class="kg-m">空專家 <span class="kg-c">A2</span>：多 4 位零算力的空專家，選到它就等於少用一位。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2406.13233">AdaMoE · 2024</a></span></p>
  </div>
  <div class="kg" :class="{ 'is-dim': $clicks !== 1 }">
    <p class="kg-q">router 的選擇，能不能和專家的實際能力對齊？</p>
    <p class="kg-m">對齊 loss <span class="kg-c">R1</span>：在主基準上加一項 loss，要求 router 的分數反映專家能力。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2512.23447">ERC loss · 2025</a></span></p>
    <p class="kg-m">AoE <span class="kg-c">R2</span>：拿掉 router，專家用自己算到一半的激活有多大來出價。下一章詳談。<span class="kg-refs"><a class="kg-r" href="https://arxiv.org/abs/2501.13074">Autonomy-of-Experts · 2025</a></span></p>
  </div>
</div>
<MoeBlock
  vt="moe-block"
  :width="400"
  :focus="[['selection'], ['scoring', 'signal']][$clicks]"
/>
</div>

<style>
.ch2-knobs { display: grid; grid-template-columns: 1fr 400px; gap: 1.6rem; align-items: center; margin-top: 0.8rem; }
.kg { padding: 0.55rem 0; border-bottom: 1px solid var(--viz-grid); transition: opacity var(--dur-step) var(--ease-standard); }
.kg:last-child { border-bottom: none; }
.kg p { margin: 0 0 0.25rem; }
.kg-q { font-size: 19px; font-weight: 600; line-height: 1.35; }
.kg-m { font-size: 16px; line-height: 1.35; }
.kg-c { font-size: 13px; color: var(--google-muted); }
.kg-refs { display: flex; flex-wrap: wrap; gap: 0 0.8rem; margin-top: 0.1rem; }
.kg-r { font-size: 13px; color: var(--google-muted); text-decoration: none; border-bottom: 1px solid var(--viz-grid); }
.kg.is-dim { opacity: 0.32; }
</style>

<!--
第四群問：每個 token 一定要用 4 位專家嗎？能不能難的多用、簡單的少用，或者乾脆反過來，由專家挑 token？專家挑 token C1，每位專家從一批 token 裡挑自己要處理的，這樣負載天生平均；但推論時一次只看到一個 token，沒辦法讓專家挑，所以我們訓練一個小預測器代替。Top-p 路由 A1，照分數由高到低累加，加到門檻 p 為止，所以專家數可變。空專家 A2，多放 4 位什麼都不算的空專家，總共選 5 位，選到空專家就等於少用一位；我們另外加了一個原論文沒有的控制器，調整選到空專家的頻率。

這三種加上上一頁的 ReLU 路由，每個 token 用的專家數都可以不同，等一下會一起分析它們把算力花在哪。

[click] 第五群問：router 打的分數，跟專家真正能幫多少，有沒有對齊？對齊 loss R1 在主基準上加一項 loss，要求 router 的分數反映專家的能力。AoE R2 更激進：直接把 router 拿掉，讓專家自己算一小段，用算到一半的激活有多大來出價。它是下一章和整個 Stage 2 的主角。

下一頁看 14 種方法放上量尺的結果。
-->

---
clicks: 4
---

# 學出來的 router 彼此接近，不學的落後一截

<div class="ch2-guide">
  <p v-if="$clicks < 4">每一點是一種方法訓練 10B tokens 後的 held-out loss，2 個 seed 平均。直線是主基準；<span class="ch2-band" />灰帶是主基準 ± 0.003 nats，即 Ch1 的雜訊門檻，帶內的差距分不出來。</p>
  <p v-else>放大主基準附近。右欄是和主基準的差，以及 z = 差距 ÷ 0.0015（seed 雜訊），|z| > 2 才算超出雜訊。空專家領先 0.0031、z = −2.0，剛好壓在門檻上，下游 bpb 也沒重現，所以不算勝出。</p>
</div>

<Ch2Board :at="$clicks" :zoom="$clicks >= 4" :row-height="21" />

<style>
.ch2-guide { font-size: 17px; line-height: 1.45; min-height: 3.1em; margin: 0.2rem 0 0.1rem; }
.ch2-guide p { margin: 0; }
.ch2-band { display: inline-block; width: 1.4em; height: 0.8em; margin: 0 0.3em 0 0.1em; vertical-align: -0.05em; background: var(--viz-band); border: 1px solid var(--viz-faint); border-radius: 2px; }
.ch2-src { margin: 0.2rem 0 0; }
</style>

<!--
這一頁回答：14 種方法放上量尺，排出來長什麼樣。

先講怎麼讀。每一點是一種方法的 held-out loss，10B tokens、2 個 seed 的平均，越左越好。那條直線是主基準 B1。現在先只放四個錨點：主基準 3.0016，經典配方 3.0036，凍結隨機 router 3.0316；按 Token ID 分派 3.1080 超出刻度，畫成右邊的箭頭。

[click] 灰帶出現了：主基準左右各 0.003 nats，就是 Ch1 那條雜訊門檻，落在帶子裡就是分不出來。前面一群學習 router 都擠在帶子附近：空專家、對齊 loss、router 改用 AdamW、√softplus 打分，加上經典配方。

[click] 再來是另外四個學習 router：補密集梯度、ReLU 路由、專家挑 token、Top-p 路由，落後主基準大約 0.01 到 0.02。它們每一個都有實作或算力上的條件，下一頁會講，先別讀成「方法不好」。

[click] 最後是 AoE，3.0321，和線上分群 router，3.0407。AoE 和凍結隨機 router 幾乎同一個位置，線上分群甚至比凍結隨機還差。

整張圖的形狀：學習 router 彼此距離很小，和不學的對照之間隔著一大段空白。

[click] 現在把橫軸放大到主基準附近，其他方法掉出刻度變成箭頭。右欄換成和主基準的差，以及 z 值。z 是差距除以雜訊的標準誤，也就是 Ch1 講的 0.0015 nats，絕對值超過 2 才算超出 seed 雜訊。對齊 loss、AdamW、經典配方、√softplus 的 z 都在 2 以內，跟主基準分不開。空專家是唯一領先的，−0.0031，z 剛好 −2.0，壓在門檻上；而且它的下游 bpb 沒有重現這個領先，還帶了一個原論文沒有的控制器。所以我們不說它比較好，只說它在邊緣，值得多跑 seed 確認。分不開是「在這把尺、2 個 seed 下沒觀察到差異」，不是證明它們一樣好。

下一頁開始四組跨方法的分析。第一個問題：學 router 到底換到多少。

如果被問到：「為什麼只有 2 個 seed？」10B 主比較每組 2 seeds，seed 間標準差 0.0015 nats。對 0.01 等級的差距足夠，對 0.003 以內的差距就是邊緣。
-->

---
clicks: 3
---

# 把 router 換成不學的版本，loss 差多少？

<DotPlot
  :rows="[
    { id: 'B1', label: '主基準', sub: 'B1', value: 3.0016, tone: 'blue', valueText: '3.0016' },
    { id: 'F1', label: '按 Token ID 分派', sub: 'F1', value: 3.1080, tone: 'gray', gap: true, valueText: '+0.1065' },
    { id: 'F2', label: '凍結隨機 router', sub: 'F2', value: 3.0316, tone: 'gray', step: 1, gap: true, valueText: '+0.0300' },
    { id: 'R3', label: '線上分群 router', sub: 'R3', value: 3.0407, tone: 'gray', step: 2, gap: true, valueText: '+0.0391' },
  ]"
  :domain="[2.995, 3.06]"
  :ticks="[3.00, 3.02, 3.04, 3.06]"
  :refs="[{ value: 3.0016, label: 'B1' }]"
  :band="{ lo: 3.0016 - 0.003, hi: 3.0016 + 0.003, step: 1 }"
  :at="$clicks"
  :row-height="42"
  :label-width="240"
  :value-width="100"
  :width="860"
  axis-label="held-out loss（nats/token），越左越好"
  class="ch2-x1"
/>

<div class="ch2-x1-text">
  <p v-if="$clicks < 3">右欄是和主基準的差，單位 nats，越大越差。灰帶是 ± 0.003 的雜訊門檻。</p>
  <p v-else>學 router 換到的好處是 0.030 nats，約是雜訊門檻的 10 倍；排行榜前六名從頭到尾只差 0.006。不拿梯度、只跟著資料分群，反而比完全不學還差。</p>
</div>

<p class="tiny muted">10B tokens · 每種方法 2 個 seed 平均</p>

<style>
.ch2-x1 { margin-top: 1rem; }
.ch2-x1-text { font-size: 19px; line-height: 1.5; min-height: 3em; margin-top: 0.6rem; }
.ch2-x1-text p { margin: 0; }
</style>

<!--
這一頁回答：學一個 router，比完全不學好多少？

直覺：如果 router 不重要，那隨便一個固定的分派方式應該也差不多。先看地板：按 Token ID 分派，每個 token id 永遠送去同一組專家，落後主基準 0.1065 nats，超出圖的刻度。這是完全不看上下文的代價。

[click] 凍結隨機 router：它看得到上下文，因為隨機投影的輸入是 hidden state，只是不訓練。它落後 0.030，z 大約 20。主基準旁邊的灰帶是正負 0.003 的雜訊門檻，0.030 是它的 10 倍。一個細節：同樣凍結，隨機初始化的尺度從 0.02 調到 0.1，loss 就降了 0.0218，大約追回四成差距，所以隨機投影的尺度本身就很重要；圖上是 0.1 的版本。

[click] 線上分群 router：它會跟著資料更新群心，但不拿梯度。它反而比凍結隨機還差 0.0091，z 約 6.2。我們的解讀是 hidden state 的方向分布很偏，每層都出現幾乎重複的群心，cos 大於 0.997，等於浪費了專家。

[click] 結論：學 router 換到的好處是 0.030 nats，大約是雜訊門檻的 10 倍；對照一下，排行榜前六名從第一名到第六名，總共只差 0.006。也就是說，選哪一種學習 router 沒那麼重要，有沒有學才重要。另外，不學的懲罰在各資料領域大致均勻，程式碼和數學稍大一點，偏離最明顯的是模板化的指令資料。

下一頁換一個問題：能自己決定用幾位專家的方法，把算力花在哪裡。
-->

---
clicks: 2
---

# 可變專家數的方法，把算力給難的 token 了嗎？

<div class="ch2-x4">
  <p>Top-p 路由、ReLU 路由、專家挑 token、空專家都屬於 <b>dynamic-k</b>：每個 token 用的專家數可以不同。它們的賣點是難的 token 多用幾位。</p>
  <p>難度用 <b>entropy</b> 量：主基準模型對下一個 token 有多不確定，越高越難預測。算力就是用到的專家數。我們取 entropy 最高的 10% 位置，看它們用掉全部專家數的幾成；完全平均分配時是 10%。</p>
</div>

<div class="ch2-x4-chart">
  <p class="ch2-cap">entropy 最高的 10% 位置，用掉全部專家數的比例（四種方法的範圍）</p>
  <Ch2EntropyShare :width="520" :class="{ 'ch2-hide': $clicks < 1 }" class="ch2-fade" />
</div>

<div class="ch2-x4-res">
  <p v-if="$clicks === 1">沒有。四種方法都只分到 9.7–10.9%，和平均分配差不多。Top-p 路由甚至給句尾標點這類難預測的位置最少專家。</p>
  <p v-if="$clicks >= 2">它們各自沿著別的軸分配，跨 seed 很一致：Top-p 與 ReLU 路由跟著字詞的罕見程度；專家挑 token 跟著在文件中的位置（開頭平均 8 位，後段 3.3 位）；空專家接近平均。</p>
</div>

<p class="tiny muted">10B tokens · 同一方法兩個 seed，每個 token 用的專家數相關 0.86–0.94</p>

<style>
.ch2-x4 { font-size: 18px; line-height: 1.5; margin-top: 0.6rem; }
.ch2-x4 p { margin: 0 0 0.5rem; }
.ch2-x4-chart { margin: 0.6rem 0 0.2rem; }
.ch2-cap { margin: 0 0 0.1rem; font-size: 17px; color: var(--google-muted); }
.ch2-fade { transition: opacity var(--dur-step) var(--ease-standard); }
.ch2-hide { opacity: 0; }
.ch2-x4-res { font-size: 19px; line-height: 1.5; min-height: 3em; }
.ch2-x4-res p { margin: 0; }
</style>

<!--
這一頁回答：能自己決定用幾位專家的方法，真的把算力給了難的 token 嗎？

先定義兩個詞。dynamic-k：每個 token 用的專家數可以不同。前面介紹的 Top-p 路由、ReLU 路由、專家挑 token、空專家都屬於這一類，它們共同的賣點是難的 token 多用幾位專家、簡單的少用。難度怎麼量？用 entropy：模型對下一個 token 的預測分布有多分散，越高代表越不確定、越難。為了讓四種方法用同一把難度尺，entropy 一律用主基準 B1 的模型來算。算力就是每個 token 實際用到幾位專家。我們取 entropy 最高的前 10% 位置，看它們用掉全部專家數的幾成。如果完全平均分配，就是 10%。

[click] 結果：四種方法都落在 9.7% 到 10.9%，幾乎就是平均。Top-p 路由甚至是負相關，相關係數 −0.27，它在句尾標點這類高 entropy 的位置給最少專家。

[click] 那它們跟著什麼分配？每種方法跨 seed 很一致，相關 0.86 到 0.94，所以不是雜訊，而是各自沿著不同的軸：Top-p 和 ReLU 路由跟著字詞的罕見程度；專家挑 token 跟著在文件中的位置，文件開頭平均 8 位專家，後段只剩 3.3 位；空專家接近平均。方法之間彼此也不一致，例如 Top-p 和空專家的分配相關是 −0.53。

補一個算力對齊的比較：Top-p 路由和專家挑 token 都實際用約 3.5 位專家，同算力下專家挑 token 好 0.0072，z 4.8；ReLU 路由用約 4 位，和主基準同算力，仍差 0.0108，z 7.1，所以它的落後不是算力造成的。

下一頁問另一個問題：能不能從路由行為本身看出 router 好不好。

如果被問到：「這代表 dynamic-k 沒用嗎？」不能這樣說。只能說在 Stage 1 的設定下，沒觀察到它把算力分給高 entropy 的位置。這是描述性觀察，不是因果介入。
-->

---
clicks: 2
---

# 從路由行為本身，看得出 router 好不好嗎？

<p class="ch2-x2-mot">held-out loss 只告訴我們誰好，不告訴我們為什麼。如果有個路由診斷能分出好壞 router，就能拿來找原因。最直接的檢查是看 router 的選擇有沒有更好的替代。</p>

<div class="ch2-x2-def">
  <Ch2AltRoute :width="500" />
  <p><b>替代路線</b>：在某一層把某個 token 的 4 位專家換成另一組 4 位，其他不動，重算 loss。每個 token、每一層試 64 條：32 條隨機，32 條只換一位。</p>
</div>

<div class="ch2-x2-res">
  <p v-click="1">85–91% 的（token, 層）都找得到一條讓 loss 降超過 0.01 nats 的替代路線。以主基準來說，43.9% 的隨機替代路線比 router 自己選的還好。</p>
  <p v-click="2" class="muted">但這是每個位置事後逐一挑最好的，不代表存在一個學得到的更好 router：整體上主基準仍比凍結隨機 router 好 0.030 nats。</p>
</div>

<p class="tiny muted">16,384 tokens × 12 層 × 64 條替代路線 · 每條都重跑完整前向計算</p>

<style>
.ch2-x2-mot { font-size: 18px; line-height: 1.5; margin: 0.4rem 0 0.8rem; }
.ch2-x2-def { display: grid; grid-template-columns: 500px 1fr; gap: 1.4rem; align-items: center; font-size: 17px; line-height: 1.45; }
.ch2-x2-def p { margin: 0; }
.ch2-x2-res { font-size: 18px; line-height: 1.5; margin-top: 1rem; }
.ch2-x2-res p { margin: 0 0 0.6rem; }
</style>

<!--
這一頁回答：有沒有辦法不看 loss，從路由行為本身看出 router 好不好？

動機：held-out loss 只告訴我們誰好誰差，不告訴我們為什麼。如果有一個診斷指標能分出好壞 router，就能用它去找原因，甚至拿來設計新方法。最直接的檢查，是問 router 選的那 4 位專家，是不是真的是好選擇。

方法是替代路線。圖上一列 32 格是 32 位專家，上面是 router 選的 4 位，下面是一條替代路線，數量一樣，只換掉一位。我們在某一層把某個 token 的專家組合換掉，其他層、其他 token 都不動，重新跑前向，看 loss 有沒有變低。每個 token、每一層試 64 條：一半完全隨機，一半只換一位。總共 16,384 個 token、12 層。

[click] 結果：85% 到 91% 的（token, 層）至少有一條替代路線能讓 loss 降超過 0.01 nats。以主基準來說，43.9% 的隨機替代路線比 router 自己選的還好。

[click] 聽起來 router 很差，但要小心：這是對每個位置事後逐一挑最好的，等於偷看了答案；不代表有一個 router 能事先學會這樣選。整體上主基準仍比凍結隨機好 0.030 nats。

下一頁看這類指標能不能拿來分辨好壞 router。

如果被問到：「43.9% 是不是代表 router 幾乎隨機？」不是。那是單層、單 token 的事後比較；整體 loss 上學到的 router 明顯比隨機好。
-->

---
clicks: 2
---

# 這些路由診斷，都分不出好 router 和壞 router

<div class="ch2-x3">
<div class="ch2-x3-text">
  <p>最直覺的指標是 <b>oracle gap</b>：最好的替代路線還能把 loss 再降多少。直覺上，router 越差，gap 越大。</p>
  <p v-click="1">結果相反：最好的主基準 gap 最大。gap 主要反映專家彼此有多不同，專家越分化，換錯的損失越大，跟 router 選得準不準是兩回事。</p>
  <p v-click="2">我們拿六種診斷（包括 oracle gap、負載平衡、專家分工和資料來源的相關），各自和 14 種方法的 held-out loss 算排序相關，信賴區間都跨 0。目前沒有診斷能取代 held-out loss。</p>
</div>
<div v-click="1">
<DotPlot
  :rows="[
    { id: 'B1', label: '主基準', sub: 'B1', value: 0.237, tone: 'blue' },
    { id: 'F', label: '兩個不學的對照', sub: 'F1 F2', value: 0.202, tone: 'gray' },
    { id: 'R2', label: 'AoE', sub: 'R2', value: 0.197, tone: 'orange' },
  ]"
  :domain="[0.19, 0.24]"
  :ticks="[0.19, 0.21, 0.23]"
  :decimals="3"
  :row-height="44"
  :label-width="160"
  :value-width="56"
  :width="380"
  axis-label="oracle gap（nats）"
/>
</div>
</div>

<p class="tiny muted ch2-src">14 種方法 · 10B tokens · 替代路線同上一頁</p>

<style>
.ch2-x3 { display: grid; grid-template-columns: 1fr 380px; gap: 2rem; align-items: center; margin-top: 0.8rem; }
.ch2-x3-text { font-size: 18px; line-height: 1.5; }
.ch2-x3-text p { margin: 0 0 0.9rem; }
.ch2-src { margin: 1rem 0 0; }
</style>

<!--
這一頁回答：有沒有一個路由診斷，看一眼就知道 router 好不好？

最直覺的候選是 oracle gap：在每個位置，最好的那條替代路線還能把 loss 再降多少。直覺上 router 越差，離最好的選擇越遠，gap 就越大。

[click] 右圖剛好相反。最好的主基準 gap 0.237 最大；兩個不學的對照 0.202；AoE 0.197 最小。原因是 gap 主要反映專家彼此有多不同：專家越分化，換錯專家的損失就越大，可換的空間也越大。它量的是專家，不是 router 選得準不準。另外補密集梯度表面上 gap 較小，幾乎全來自第 0 層的崩潰，排除第 0 層後和主基準接近。

[click] 我們把六種診斷跟 14 種方法的 held-out loss 做相關，包括 oracle gap、負載平衡、專家分工和資料來源的相關、router 和專家的吻合度、路由的穩定度等等，信賴區間都跨 0。唯一不跨 0 的一項，方向是「較好的模型對換掉一位專家比較不敏感」，相關 −0.54，但它很脆弱：只看固定 4 位專家的方法，或排除 AoE，就跨過 0；凍結隨機 router 也是反例。

結論：目前沒有單一診斷能取代 held-out loss。這也是為什麼後面所有結論都回到 loss 上判斷。

下一頁看最後一個分析：平衡和品質之間的關係。
-->

---
clicks: 3
---

# 平衡和品質之間，需要取捨嗎？

<div class="ch2-x5">
<Ch2BalanceScatter :at="$clicks" :width="540" :height="380" />
<div class="ch2-x5-text">
  <p>常見的擔心：逼專家負載平均，模型會變差。橫軸是 MaxVio（Ch1：最忙的專家比平均忙多少），在 840 萬個 held-out token 上累計；每一點是一種方法。</p>
  <p v-if="$clicks === 1" class="ch2-x5-res">學習 router 之間沒看到取捨：越不平衡，loss 反而越高（相關 +0.67）。這主要由四個又不平衡又差的方法帶動，而且只是相關。</p>
  <p v-if="$clicks === 2" class="ch2-x5-res">圖上累計起來兩者差不多；但只看單一 batch，經典配方平衡得比主基準好（MaxVio 0.138 對 0.210），loss 卻打平。</p>
  <p v-if="$clicks === 3" class="ch2-x5-res">AoE 的第 0 層 MaxVio 是 7：所有 token 都擠進同 4 位專家，完全崩潰。</p>
</div>
</div>

<p class="tiny muted">14 種方法 · 10B tokens · 2 個 seed 平均 · 學習 router 指扣掉兩個不學對照後的 12 種</p>

<style>
.ch2-x5 { display: grid; grid-template-columns: 540px 1fr; gap: 1.6rem; align-items: center; }
.ch2-x5-text { font-size: 18px; line-height: 1.5; }
.ch2-x5-text p { margin: 0 0 1rem; }
.ch2-x5-res { font-weight: 600; }
</style>

<!--
這一頁回答：要平衡，是不是就得犧牲品質？

常見的直覺是平衡和品質之間有取捨：逼專家負載平均，模型會變差。橫軸是 MaxVio，Ch1 定義過，最忙的專家比平均忙多少，0 是完全平均，越右越不平衡，用對數刻度。這裡的 MaxVio 是把 840 萬個 held-out token 全部累計起來算，再對 12 層取平均；縱軸是 held-out loss，越上越差。按 Token ID 分派幾乎完美平衡，MaxVio 0.007，但 loss 3.1080，超出圖的上緣。平衡本身不保證品質。

[click] 在 12 種學習 router 之間，我們沒看到取捨，反而是越不平衡 loss 越高，相關係數 +0.67。但要注意，這個相關主要由四個點帶動：AoE、線上分群、ReLU 路由、Top-p 路由，它們同時又不平衡又差。這是描述性的相關，不代表不平衡導致 loss 變差。

[click] 第二點：經典配方用 Aux loss，主基準用 bias。圖上累計的 MaxVio 兩者很接近，0.065 對 0.079。但如果改成一個 batch 一個 batch 算，也就是每 52 萬個 token 算一次再平均，經典配方的 MaxVio 0.138 明顯比主基準的 0.210 好：Aux loss 每個 batch 都在作用，bias 只在步與步之間修正。而兩者品質打平。也就是說，在這個規模上，Aux loss 的平衡梯度沒有看得到的品質代價。Ch4 會再回到這點。

[click] 第三點：AoE 的整體 MaxVio 0.685，但最差的第 0 層是 7.0，也就是 32 位專家中只有 4 位在接所有 token，完全崩潰。這是我們決定深挖 AoE 的原因之一，下一章就從它開始。

下一頁進入下一章：Autonomy of Experts 與 Union of Experts。
-->
