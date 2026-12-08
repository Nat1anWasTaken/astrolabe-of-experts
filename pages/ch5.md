---
layout: section
---

# 更準的平衡目標，為什麼反而更差？

回到 Ch2 留下的觀察：AoE 不再崩潰，負載卻仍不平均。我們換上一個直接計算 Top-4 負載的平衡目標，它更平衡，loss 卻更差。

<RoadMap current="ch5" dark vt class="mt-10" />

<!--
Ch4 我們把 AoE 當成最終模型候選的評估先收尾了。這一章回到 Ch2 留下的一個副產品觀察：AoE 加了 Aux loss 之後不再崩潰，但負載還是不太平均。

我們的直覺是：換一個更直接、更準地量 Top-4 負載的平衡目標，應該會更好。結果它確實讓負載更平均，可是 held-out loss 反而比原本的 Aux loss 差。這一章交代這個意外怎麼被發現、怎麼確認不是雜訊，最後把可能的原因整理成六個可以分別檢驗的假說，下一章逐一檢驗。

先從動機講起。
-->

---
layout: figure-side
figureWidth: 48%
clicks: 1
---

# AoE 不再崩潰，但第 0 層的負載仍很不平均

<div class="small flex flex-col gap-4 mt-2">

<p>Ch2 的 AoE 一度路由崩潰：大部分 token 擠進少數幾位專家。加上 Aux loss（強度 1e-2）後，10B token 的訓練不再崩潰。</p>

<p>但在訓練中段，第 0 層的 MaxVio 仍有 2.3–4.3：最忙的專家接到的 token 是平均的 3.3–5.3 倍。</p>

<p v-click="1">Aux 不直接看「誰進了 Top-4」，只透過分數的 softmax 機率間接施力。我們想要一個<b>直接計算 Top-4 負載</b>的平衡目標。</p>

</div>

::figure::

<Ch5MaxVioScale :at="1" :width="420" />

::source::

`R2` + Aux 1e-2 · AoE · 10B tokens · step 4.7k–10.5k · 第 0 層 eval

<!--
這一頁交代整章的動機。

先複習兩個名詞。AoE 是 Ch2 介紹的路由方式：拿掉 router，每位專家用自己算到一半的激活大小出價。Aux loss 是 Ch1 講過的 Switch 平衡損失，加進總 loss，靠梯度把 token 推散。Ch2 講過，AoE 的第 0 層原本會崩潰，換回原論文的 Aux loss、強度 1e-2 之後就不崩潰了。

右邊這條尺是 MaxVio，最忙的專家比平均多忙多少。0 是完全平均；7.0 是 32 位專家裡只有 4 位包辦所有 token。修好之後，10B 訓練中段，大約 step 4.7k 到 10.5k，第 0 層的 eval MaxVio 還在 2.3 到 4.3。換算一下，MaxVio 2.3 代表最忙的專家是平均的 3.3 倍，4.3 是 5.3 倍。沒有崩潰，但離平均很遠。

[click] 我們的猜想是：Aux 不是直接看「誰進了 Top-4」，而是透過 softmax 機率間接推，所以可能推得不夠準。這就是想要一個直接計算 Top-4 負載的目標的原因。

下一頁先把 Aux 到底怎麼推講清楚。
-->

---
layout: default
clicks: 1
---

# Aux loss 怎麼把負載推平？

<div class="grid grid-cols-[1fr_1fr] gap-12 items-center min-h-[400px] [&_p]:leading-normal">
<div class="flex flex-col gap-5">

<p>每一批 token 之後，對每位專家 <i>i</i> 算兩個數：</p>

<p><b>f<sub>i</sub></b>：它實際被選進 Top-4 的比例。這是數出來的，不能微分。</p>

<p><b>P<sub>i</sub></b>：32 位專家的分數做 softmax，再對所有 token 平均。可以微分，梯度只從這裡走。</p>

</div>
<div>

$$\mathcal{L}_{\text{aux}} = \alpha\, E \sum_i f_i\, P_i$$

<p class="tiny muted text-center">α：強度（例如 1e-2）· E = 32：專家數</p>

<p v-click="1" class="mt-8">f 是權重：被選得越多的專家，它的 P 被往下壓得越用力，分數下降，之後就少被選一點。</p>

</div>
</div>

<!--
這一頁回答：Aux loss 實際上怎麼把負載推平。

直覺先講。每一批 token 結束後，對每位專家算兩個數。f 是這位專家實際被選進 Top-4 的比例，這是數出來的，選了就是選了，沒辦法微分。P 是把 32 位專家的分數做 softmax，再對整批 token 平均，這個可以微分，所以梯度只能從 P 走。

Aux loss 就是把兩者相乘再加總，前面乘上強度 α 和專家數 E。

[click] 對 P 微分，每位專家得到的梯度正比於它的 f。所以 f 扮演的是權重：越忙的專家，它的機率被往下壓得越用力，分數掉下來，下一步就比較少被選。

下一頁看這個設計有什麼盲點。
-->

---
layout: default
clicks: 1
---

# softmax 太平或太尖時，Aux 幾乎推不動

<div class="grid grid-cols-[1fr_400px] gap-10 items-center min-h-[400px]">
<div>

<p>把平衡時的值除掉，Aux 可以改寫成：</p>

$$R = 1 + E^2 \operatorname{Cov}_i(\tilde f_i,\, P_i)$$

<p class="tiny muted">f̃：f 正規化成總和為 1</p>

<p class="mt-5">它量的是「被選得多的專家，機率是否也偏高」，也就是 f 和 P 是否同向。負載再不均，只要 P 分不出高低，推力就很小。</p>

</div>
<div v-click="1">

<Ch5AuxRegimes :width="400" />

<p class="mt-4">完全平衡和完全崩潰，都是它停得住的點。</p>

</div>
</div>

<!--
這一頁講 Aux 的結構特性。

把 Aux 除以平衡時的值，可以改寫成 R 等於 1 加上 E 平方乘以 f 和 P 的共變異數。共變異數量的是兩者是否同向：被選得多的專家，機率是不是也比較高。所以 Aux 量的不是負載本身有多不均，而是負載和機率有沒有一起偏。

[click] 這帶來兩個弱點。右邊是示意圖，形狀和長度都是畫的，沒有數值。左邊：softmax 很平，每位專家的機率都接近 1/32，P 分不出高低，推力很弱。右邊：softmax 飽和，一位專家拿走幾乎全部機率，主導專家的梯度項接近 0，其他專家的機率也接近 0，推力同樣很弱。只有中間的狀態推得動。

所以它有兩個停得住的點：完全平衡，以及完全崩潰。這是我們想換掉它的理論理由。下一頁看替代方案。

如果被問到：
問：為什麼不直接最小化負載的變異數？答：因為「有沒有進 Top-4」是階梯函數，真實負載不可微。下一頁就是在解這個問題。
-->

---
layout: figure-side
figureWidth: 50%
---

# Soft-load：直接數每位專家進了幾次 Top-4

<div class="small flex flex-col gap-3 mt-2">

<p>「有沒有進 Top-4」是 0 或 1 的階梯，不能微分。</p>

<p>Soft-load 把階梯換成平滑的 S 形曲線：分數遠高於門檻記 1，遠低於記 0，門檻附近介於兩者之間。</p>

<p>每位專家在所有 token 上的軟計數平均起來，就是它的軟負載；再懲罰 32 位專家軟負載的不均（CV²）。</p>

<p>它直接看 Top-4 的邊界，不經過 Aux 用的 softmax。</p>

</div>

::figure::

<Ch5SoftCount sharp :show-state="false" vt="ch5-softcount" :width="440" />

<!--
這一頁先用白話講 Soft-load 的想法，下一頁再看公式。

問題是：「有沒有進 Top-4」是一個階梯，進了算 1，沒進算 0，沒有梯度。Soft-load 的做法是把這個階梯換成平滑的 S 形曲線，也就是 sigmoid。

右圖是示意，形狀是畫的。上排是一個 token 對 32 位專家的分數，由大到小排好；在 AoE 裡，分數就是專家算到一半的激活長度。深色是真的進了 Top-4 的 4 位，紅色虛線是門檻。下排紅色是每位專家拿到的軟計數，虛線框是真實的 0/1 計數。分數遠在門檻上面，軟計數接近 1；遠在下面接近 0；只有門檻附近是中間值，梯度也集中在那裡。

把每位專家在所有 token 上的軟計數平均，就是它的軟負載。最後懲罰 32 位專家軟負載的不均，用的是 Ch1 介紹的 CV 平方，變異數除以平均的平方，0 代表完全平均。

它有三個性質：分數整體放大縮小不影響；完全不經過 softmax，所以沒有上一頁太平、太尖的問題；門檻上下的專家都會被推到。

下一頁看門檻和曲線寬度怎麼定。
-->

---
layout: figure-side
figureWidth: 50%
clicks: 1
---

# 曲線要夠窄，軟計數才追得上真實計數

<div class="small">

$$\hat f_i = \frac{1}{N}\sum_t \sigma\!\left(\frac{n_{t,i}-\tau_t}{m\cdot s}\right)$$

$$\mathcal{L}_{\text{soft}} = \beta\,\frac{\operatorname{Var}_i(\hat f_i)}{(\operatorname{Mean}_i \hat f_i)^2}$$

</div>

<div class="small flex flex-col gap-3 mt-2">

<p><b>τ</b>：門檻，取這個 token 第 4 名和第 5 名分數的中點（不傳梯度）。</p>

<p><b>m</b>：曲線寬度，以這一層分數的典型展度 <i>s</i> 為單位。原本 m = 1，比第 4、5 名之間的間隙寬 20–100 倍，每位專家都分到一點。</p>

</div>

::figure::

<Ch5SoftCount :sharp="$clicks >= 1" vt="ch5-softcount" :width="440" />

::source::

n：分數（AoE 的激活 norm）· N：token 數 · β：強度 · s：分數展度的 EMA

<!--
這一頁把上一頁的想法寫成公式，重點是兩個參數。

f-hat i 是專家 i 的軟負載：對每個 token，拿它的分數 n 減掉門檻 τ，除以寬度，過 sigmoid，再對 N 個 token 平均。Soft-load 的 loss 就是 β 乘上軟負載的 CV 平方。

門檻 τ 取這個 token 第 4 名和第 5 名分數的中點，剛好是 Top-4 的邊界；它不傳梯度。寬度是 m 乘上 s，s 是這一層分數展度的指數移動平均，所以 m 是用「這一層分數通常差多少」當單位。

右圖目前是 m 等於 1。曲線比第 4、5 名之間的典型間隙寬 20 到 100 倍，所以每位專家都分到一點軟計數，軟負載跟真實負載對不太上：和真實負載 CV 平方的相關只有 0.218。

[click] 縮到 m 等於 0.05，軟計數幾乎貼回真實的 0/1 計數，相關升到 0.938。

所以校準之後，這個目標在量測上是準的。下一頁看我們怎麼檢查它到底準到什麼程度。
-->

---
layout: figure
clicks: 2
---

# 軟負載追得上真實負載；Aux 也沒有預想中的盲區

在 1,248 個已訓練的「層 × checkpoint」上，計算各訊號和真實負載不均的相關。

::figure::

<DotPlot
  :rows="[
    { id: 'aux', label: 'Aux 的訊號 R − 1', sub: '對 MaxVio', value: 0.692, tone: 'ink' },
    { id: 'soft', label: 'Soft-load', sub: '對真實負載 CV²', value: 0.938, tone: 'red', step: 1, gap: true },
    { id: 'softmv', label: 'Soft-load', sub: '對 MaxVio', value: 0.835, tone: 'red', step: 1 },
  ]"
  :domain="[0, 1]"
  :ticks="[0, 0.25, 0.5, 0.75, 1]"
  :refs="[{ value: 0.5, label: '事前門檻 0.5' }]"
  :at="$clicks"
  :decimals="3"
  :label-width="300"
  axis-label="相關係數 ρ（越高 = 追得越準）"
/>

<div class="small w-full mt-3 flex flex-col gap-2">
<p>事前約定：Aux 的訊號和 MaxVio 的相關若低於 0.5，才算 Aux 看不見真實負載。實際是 0.692，這個假說不成立。</p>
<p v-click="2"><b>量得準，不代表拿來訓練就比較好。</b></p>
</div>

::source::

`R2-B` Phase 0 · 1,248 個 layer-checkpoint 對 · Soft-load m = 0.05

<!--
這一頁是訓練之前的預檢，回答兩件事：Aux 真的有盲區嗎？Soft-load 量得準嗎？做法是拿 1,248 個已經訓練好的「層乘 checkpoint」，看各個訊號和真實負載不均的相關有多高。

先看 Aux。我們原本的假說是：Aux 的訊號，也就是上上頁的 R 減 1，跟真實的 MaxVio 對不太上。事前約定的門檻是：相關低於 0.5 才算盲區成立。實際是 0.692，在門檻右邊，所以盲區假說沒通過。Aux 其實大致追得上負載。這是事前約定的檢驗，沒過就照實記錄。

[click] 再看 Soft-load。校準到 m 0.05 之後，它和真實負載 CV 平方的相關是 0.938，和 MaxVio 是 0.835，都比 Aux 高。順帶兩個健康檢查：每個 token 的軟計數加總平均是 4.114，接近 Top-4 的 4；只有 6.2% 的 token 和專家配對落在曲線有明顯斜率的區間，代表梯度集中在邊界附近。4.114 這個數字下一章會回來。

[click] 先埋一顆種子：作為量測工具，Soft-load 很好；但量得準，不等於拿來當訓練目標就會比較好。

下一頁看訓練的結果。
-->

---
layout: figure
clicks: 2
---

# Soft-load 更平衡、更分工，loss 卻更差

::figure::

<div class="grid grid-cols-[470px_1fr] gap-8 items-center w-full">

<Ch5BalanceLoss :at="$clicks" :width="470" />

<div class="small flex flex-col gap-4">
<p>各訓練一個 AoE（2.5B token）：平衡用三種強度的 Aux，或強度相當的 Soft-load。</p>
<p>B：平均 MaxVio，越低越平衡。</p>
<p v-click="2">source MI：專家分工和資料來源（程式碼、論文、對話…）的相關，越高代表分工越專門。Soft-load 0.0433，Aux 0.0299。</p>
</div>

</div>

<div v-click="2" class="w-full mt-2"><b>更平衡、更專門，loss 卻更差。</b></div>

::source::

`R2-B` Phase 4 · AoE · 2.5B tokens · 2 seeds · GB200 · 所有設定都沒有崩潰

<!--
這一頁是這一章的核心悖論。

做法：同樣的 AoE，各訓練 2.5B token，平衡分別用三種強度的 Aux，以及強度相當的 Soft-load。圖的橫軸是 B，也就是各層平均的 MaxVio，越往左越平衡；縱軸是 held-out loss，越往上越差。深色連線是 Aux 的三個強度，從 1e-3 到 1e-1。加重 Aux，B 從 0.635 降到 0.243，loss 從 3.2303 到 3.2336，幾乎沒動，在兩個 seed 的雜訊內。

[click] 紅點是強度相當的 Soft-load。它比 Aux 1e-2 更平衡，B 0.357 對 0.386；第 0 層差更多，0.307 對 0.545。但 loss 是 3.2380，往上跳了一截。

[click] 差距 0.0061 nats，是兩個數字相減得到的。兩個 seed 的情況下，差距要超過 0.0053 才算超出 seed 雜訊，所以超過了。右邊再加一個指標：source MI，量專家分工和資料來源的相關，Soft-load 也比較高。所以它更平衡、分工更明顯，loss 卻更差。加重到 β 1e-2，loss 更升到 3.2463；那個設定的 B 我們手上沒有，所以不畫。

注意這是 GB200 叢集、只有 2 個 seed。下一頁換一個叢集、用更多 seed 重做。

如果被問到：
問：會不會只是 Soft-load 太強？答：Aux 自己加重一百倍 loss 幾乎不動，Soft-load 在相當強度就退步，加重只會更差。
-->

---
layout: figure
clicks: 1
---

# 7 對 seed 重做：差距變小，但仍在

::figure::

<div class="grid grid-cols-[300px_1fr] gap-8 items-center w-full">
<div class="small flex flex-col gap-4">
<p><b>配對 seed</b>：同一個 seed 同時跑 Aux 和 Soft-load，逐對相減，抵掉 seed 本身帶來的差異。</p>
<p>GB200、H200 是兩個 GPU 叢集，同一設定的數值會有些差異；只比方向，不混在一起算。</p>
</div>
<DotPlot
  :rows="[
    { id: 'h200', label: 'H200', sub: '7 對 seed', value: 0.0031, lo: 0.0013, hi: 0.0049, tone: 'red' },
    { id: 'gb200', label: 'GB200', sub: '上一頁，2 seeds', value: 0.0061, tone: 'gray', hollow: true },
  ]"
  :domain="[-0.002, 0.008]"
  :ticks="[-0.002, 0, 0.002, 0.004, 0.006, 0.008]"
  :refs="[{ value: 0 }]"
  :width="540"
  :label-width="170"
  :value-width="80"
  :row-height="36"
  signed
  axis-label="Soft-load − Aux，held-out loss（nats，正 = Soft-load 較差）"
/>
</div>

<div class="small w-full mt-4 flex flex-col gap-2">
<p>橫線是 95% 信賴區間：整條都在 0 的右邊，差距不是 seed 雜訊。7 對裡 6 對為正。</p>
<p v-click="1">Soft-load 的負載仍然更平均：真實負載 CV² 0.017–0.021，Aux 0.020–0.028。</p>
</div>

::source::

`R2-BC` · AoE · 2.5B tokens · 19 runs · 7 paired seeds · H200；GB200 列僅供參考，不合併

<!--
這一頁回答：上一頁的悖論是不是 GB200 或兩個 seed 的偶然？

我們在另一個叢集 H200 上重跑，用 7 對 seed。配對的意思是：每個 seed 同時跑 Aux 和 Soft-load，兩者只差平衡目標，逐對相減，seed 本身造成的起伏就抵掉了。GB200 和 H200 是兩個不同的 GPU 叢集，同一個設定在兩邊跑出的數值會有些系統差異，所以我們只比方向，不把兩邊的數字混在一起算。

怎麼讀：每一列是 Soft-load 減 Aux 的 loss 差，往右代表 Soft-load 較差。H200 上差 0.0031 nats，95% 信賴區間 0.0013 到 0.0049，整條在 0 的右邊；7 對裡 6 對為正。大約是 GB200 那次的一半，但仍然顯著。灰色空心那列是 GB200，只當參考。

[click] 同時 Soft-load 的負載還是比較平均：全層的真實負載 CV 平方 0.017 到 0.021，Aux 是 0.020 到 0.028；第 0 層差更多，0.011 到 0.019 對 0.026 到 0.058。所以「更平衡、loss 更差」重現了。

下一頁加兩個對照組，看平衡本身要付多少代價。
-->

---
layout: figure
clicks: 1
---

# 完全不做平衡的模型，loss 反而最低

再加兩個對照：完全不做平衡，以及只在挑選專家時加可調的偏置、不加任何平衡 loss。

::figure::

<DotPlot
  :rows="[
    { id: 'nb', label: '完全不平衡', sub: '2 seeds · 崩潰', value: 3.2302, tone: 'gray', hollow: true },
    { id: 'sel', label: '只在挑選時加偏置', sub: '第 0、1 層崩潰', value: 3.2325, tone: 'gray' },
    { id: 'aux', label: 'Aux 1e-2', sub: '4 seeds', value: 3.2337, tone: 'ink' },
    { id: 'soft', label: 'Soft-load', sub: '4 seeds', value: 3.2358, tone: 'red' },
  ]"
  :domain="[3.228, 3.238]"
  :ticks="[3.228, 3.230, 3.232, 3.234, 3.236, 3.238]"
  :refs="[]"
  :label-width="330"
  :row-height="36"
  axis-label="held-out loss（越低越好）"
/>

<div v-click="1" class="w-full mt-4">
<p>平衡本身就要付一點品質，換來不崩潰。<b>問題變成：Soft-load 為什麼付得比 Aux 多？</b></p>
</div>

::source::

`R2-BC` · AoE · 2.5B tokens · H200 · 完全不平衡自 step 1,192 起 MaxVio 7.0

<!--
這一頁回答：平衡本身要付多少代價？

我們在同一個 H200 實驗裡加了兩個對照。第一個是完全不做平衡。第二個只在挑選 Top-4 時加一個可以調的偏置，過忙的專家就扣分，有點像主基準 B1 的做法，但不加任何平衡 loss。

怎麼讀：這裡是絕對的 held-out loss，越左越好。完全不平衡的那組，從第 1,192 步開始崩潰，MaxVio 到 7.0，也就是 32 位專家裡只剩 4 位在處理所有 token；但它的 loss 3.2302，是四組裡最低。只在挑選時加偏置的，3.2325，第 0、1 層也崩潰，落在中間。同一叢集上 4 個 seed 的 Aux 1e-2 是 3.2337、Soft-load 是 3.2358，這兩個數字下一章會用到。

[click] 所以在 2.5B token 這個規模，平衡本身就要付一點品質換穩定。問題收窄成：為什麼 Soft-load 付得比 Aux 多？

如果被問到：
問：既然不平衡最好，為什麼不乾脆不平衡？答：只剩 4 位專家在工作，系統上不可接受，而且大規模下的影響未知。這裡只說明平衡本身有品質代價。
問：4 個 seed 下 Soft-load 減 Aux 是 0.0021，為什麼上一頁是 0.0031？答：這裡是 4 個 seed 的平均，上一頁是 7 對 seed 的配對差，以 7 對為準。
-->

---
layout: default
---

# Soft-load 為什麼多付代價？六個可能的原因

<HypothesisBoard vt class="mt-4" />

<div class="small mt-5 flex flex-col gap-2">
<p>每個原因各做一組對照實驗，和上一頁的 Aux、Soft-load 用同一批 seed 逐對比較。</p>
<p>這一輪是初篩：每組 2–4 個 seed、只試一種強度。「未獲支持」表示在這個範圍內沒看到，不是證明不存在。</p>
</div>

<!--
這一頁把「Soft-load 為什麼比 Aux 多付代價」拆成六個可以分別檢驗的假說。

一句話帶過每一個。H1：Soft-load 用平滑計數代替真實計數，會不會把該推誰、推多大力算歪了？H2：它會不會讓 4 位專家輸出的加權比例變得太集中？H3：平衡的梯度和語言模型的梯度會不會在共用的參數上互相拉扯？H4：它是不是把第 0 層管得太緊？H5：強平衡會不會壓掉有用的領域分工？H6：把負載拉平，會不會逼 token 去找不適合的專家？每格右上角是實驗代號，方便對照 Notion。

協議：每個假說各做一組對照實驗，都在同一個 H200 叢集上，和上一頁的 Aux、Soft-load 用同一批 seed 逐對比較。每個實驗在改動關閉時，都先確認和原版逐位元一致，確定沒有不小心改到別的東西。

等級要先講清楚：這一輪是 12 月 8 日前的初篩，每組只有 2 到 4 個 seed、只試一種強度、沒有掃劑量。所以下一章說「未獲支持」，指的是在這個範圍沒看到，不是證偽。

下一章逐一檢驗。
-->
