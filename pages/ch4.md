---
layout: section
---

# Load Balancing with Auxiliary Loss

<RoadMap current="ch4" dark vt class="mt-10" />

<!--
Ch3 我們把 AoE 當成最終模型候選的評估先收尾了。這一章回到 Ch3 留下的一個副產品觀察：AoE 加了 Aux loss 之後不再崩潰，但負載還是不太平均。

我們的直覺是：換一個更直接、更準地量 Top-4 負載的平衡目標，應該會更好。結果它確實讓負載更平均，可是 held-out loss 反而比原本的 Aux loss 差。這一章交代這個意外怎麼被發現、怎麼確認不是雜訊，最後把可能的原因整理成六個可以分別檢驗的假說，後面逐一檢驗。

先從動機講起。
-->

---
layout: figure-side
figureWidth: 48%
clicks: 1
---

# AoE 不再崩潰，但第 0 層的負載仍很不平均

<div class="small flex flex-col gap-4 mt-2">

<p>AoE 原本會路由崩潰（Ch3）：大部分 token 擠進少數幾位專家。加上 Aux loss（強度 1e-2）後，10B token 的訓練不再崩潰。</p>

<p>但在訓練中段，第 0 層的 MaxVio 仍有 2.3–4.3：最忙的專家接到的 token 是平均的 3.3–5.3 倍。</p>

<p v-click="1">Aux 不直接看「誰進了 Top-4」，只透過分數的 softmax 機率間接施力。我們想要一個<b>直接計算 Top-4 負載</b>的平衡目標。</p>

</div>

::figure::

<Ch5MaxVioScale :at="1" :width="420" />

::source::

`R2` + Aux 1e-2 · AoE · 10B tokens · step 4.7k–10.5k · 第 0 層 eval

<!--
這一頁交代整章的動機。

先複習兩個名詞。AoE 是 Ch3 介紹的路由方式：拿掉 router，每位專家用自己算到一半的激活大小出價。Aux loss 是 Ch1 講過的 Switch 平衡損失，加進總 loss，靠梯度把 token 推散。Ch3 講過，AoE 的第 0 層原本會崩潰，換回原論文的 Aux loss、強度 1e-2 之後就不崩潰了。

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

在 1,248 組（4 個 AoE × 26 個 checkpoint × 12 層）上，看各訊號和負載不均的排序相關。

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
  axis-label="Spearman 排序相關 ρ（越高 = 追得越準）"
/>

<div class="small w-full mt-3 flex flex-col gap-2">
<p>事前約定：Aux 的訊號和 MaxVio 的相關若低於 0.5，才算 Aux 看不見真實負載。實際是 0.692，這個假說不成立。</p>
<p v-click="2"><b>量得準，不代表拿來訓練就比較好。</b></p>
</div>

::source::

`R2-B` Phase 0 · 1,248 個 layer-checkpoint 對 · Soft-load m = 0.05

<!--
這一頁是訓練之前的預檢，回答兩件事：Aux 真的有盲區嗎？Soft-load 量得準嗎？做法是拿 4 個已經訓練好的 AoE，每個取 26 個 checkpoint、12 層，一共 1,248 組，每組都算一次訊號和真實的負載不均，再看兩者的排序相關，也就是 Spearman 相關：訊號大的那幾組，負載是不是也真的比較不均。

先看 Aux。我們原本的假說是：Aux 的訊號，也就是前面講 Aux 推不動那一頁的 R 減 1，跟真實的 MaxVio 對不太上。事前約定的門檻是：相關低於 0.5 才算盲區成立。實際是 0.692，在門檻右邊，所以盲區假說沒通過。Aux 其實大致追得上負載。這是事前約定的檢驗，沒過就照實記錄。

[click] 再看 Soft-load。校準到 m 0.05 之後，它和真實負載 CV 平方的相關是 0.938，和 MaxVio 是 0.835，都比 Aux 高。順帶兩個健康檢查：每個 token 的軟計數加總平均是 4.114，接近 Top-4 的 4；只有 6.2% 的 token 和專家配對落在曲線有明顯斜率的區間，代表梯度集中在邊界附近。4.114 這個數字，後面檢驗最後一個假說時會回來。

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
<p>同樣的 AoE 各訓練 2.5B token、每種 2 個 seed：平衡用三種強度的 Aux，或平衡程度相近的 Soft-load。</p>
<p>B：平均 MaxVio，越低越平衡。</p>
<p v-click="2">雜訊門檻 0.0053：這批實驗 seed 間標準差的 2 倍，兩組平均要差超過它才算不同。</p>
<p v-click="2">source MI：專家分工和資料來源（程式碼、論文、對話…）的相關，越高代表分工越專門。Soft-load 0.0433，Aux 0.0299。</p>
</div>

</div>

<div v-click="2" class="w-full mt-2"><b>更平衡、更專門，loss 卻更差。</b></div>

::source::

`R2-B` Phase 4 · AoE · 2.5B tokens · 2 seeds · GB200 · 所有設定都沒有崩潰

<!--
這一頁是這一章的核心悖論。

做法：同樣的 AoE，各訓練 2.5B token，每種設定 2 個 seed，平衡分別用三種強度的 Aux，以及平衡程度相近的 Soft-load。圖的橫軸是 B，也就是各層平均的 MaxVio，越往左越平衡；縱軸是 held-out loss，越往上越差。深色連線是 Aux 的三個強度，從 1e-3 到 1e-1。加重 Aux，B 從 0.635 降到 0.243，loss 從 3.2303 到 3.2336，幾乎沒動，在兩個 seed 的雜訊內。

[click] 紅點是平衡程度相近的 Soft-load。它比 Aux 1e-2 更平衡，B 0.357 對 0.386；第 0 層差更多，0.307 對 0.545。但 loss 是 3.2380，往上跳了一截。

[click] 差距 0.0061 nats，是兩個數字相減得到的。門檻 0.0053 怎麼來：把這批六種設定的 seed 間標準差合起來是 0.00267，取 2 倍；兩組 2-seed 平均要差超過它才算超出 seed 雜訊，所以超過了。右邊再加一個指標：source MI，量專家分工和資料來源的相關，Soft-load 也比較高。所以它更平衡、分工更明顯，loss 卻更差。加重到 β 1e-2，B 降到 0.225，loss 更升到 3.2463，已經超出這張圖的上緣，所以不畫。

注意這是 GB200 叢集、只有 2 個 seed。下一頁換一個叢集、用更多 seed 重做。

如果被問到：
問：會不會只是 Soft-load 太強？答：Aux 自己加重一百倍 loss 幾乎不動，Soft-load 在平衡程度相近時就退步，加重只會更差。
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
    { id: 'sel', label: '只在挑選時加偏置', sub: '2 seeds · 第 0、1 層崩潰', value: 3.2325, tone: 'gray' },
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

怎麼讀：這裡是絕對的 held-out loss，越左越好。完全不平衡的那組，從第 1,192 步開始崩潰，MaxVio 到 7.0，也就是 32 位專家裡只剩 4 位在處理所有 token；但它的 loss 3.2302，是四組裡最低。只在挑選時加偏置的，3.2325，第 0、1 層也崩潰，落在中間。同一叢集上 4 個 seed 的 Aux 1e-2 是 3.2337、Soft-load 是 3.2358，這兩個數字後面會再用到。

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
<p>每個原因各做一組對照實驗：先診斷已訓練的模型，再在訓練時介入，和上一頁同一批 seed 逐對比較。</p>
<p>順序：先看 Soft-load 是否改壞了旁邊的東西（H2、H3、H5、H6），再找差距出在哪幾層（H4），最後檢查平衡目標本身（H1）。</p>
<p>這一輪是初篩：每組 2–4 個 seed、只試一種強度。「未獲支持」表示在這個範圍內沒看到，不是證明不存在。</p>
</div>

<!--
這一頁把「Soft-load 為什麼比 Aux 多付代價」拆成六個可以分別檢驗的假說。

一句話帶過每一個。H1：Soft-load 用平滑計數代替真實計數，會不會把該推誰、推多大力算歪了？H2：它會不會讓 4 位專家輸出的加權比例變得太集中？H3：平衡的梯度和語言模型的梯度會不會在共用的參數上互相拉扯？H4：它是不是把第 0 層管得太緊？H5：強平衡會不會壓掉有用的領域分工？H6：把負載拉平，會不會逼 token 去找不適合的專家？每格右上角是實驗代號。

協議：每個假說各做一組對照實驗，都在同一個 H200 叢集上，和上一頁的 Aux、Soft-load 用同一批 seed 逐對比較。每個假說都照同樣的順序講：先看已經訓練好的模型上的診斷，再看我們在訓練時做了什麼介入、和誰比，然後是結果，最後是這個實驗沒有回答的部分。每個實驗在改動關閉時，都先確認和原版逐位元一致，確定沒有不小心改到別的東西。

檢驗順序是 H2、H3、H5、H6、H4，最後 H1，由外而內。前四個問的都是「Soft-load 是不是改壞了旁邊的某個東西」：專家輸出的加權比例、共用參數上的梯度、領域分工、token 和專家的配對。接著用 H4 找出差距發生在哪幾層。最後才回到平衡目標本身的計算方式，也就是 H1。

先講結論的形狀：四個假說在測試範圍內沒有獲得支持，或介入沒能修補差距；一個把差距定位到第 1 到 11 層；最後一個找到了能補回 Soft-load 退步的改法，但它和 Aux 相比還沒有分出勝負。

等級要先講清楚：這一輪是 12 月 8 日前的初篩，每組只有 2 到 4 個 seed、只試一種強度、沒有掃劑量。所以後面說「未獲支持」，指的是在這個範圍沒看到，不是證偽。

這張板子接下來會縮成每一頁標題下方的一條，每檢驗完一個，那一格就換狀態。先看 H2。
-->

---
layout: figure
clicks: 1
---

# Soft-load 讓專家輸出的加權比例變得太集中了嗎？

<Ch6Strip focus="H2" />

::figure::

<div class="grid grid-cols-[1fr_1fr] gap-10 items-start w-full">
<div class="small flex flex-col gap-3">
<p>選出 4 位專家後，輸出依 <b>combine weight</b> 加總；權重來自這 4 位的分數做 softmax。</p>
<p><b>combine 溫度 T</b>：分數先除以 T 再做 softmax。T &gt; 1 權重更平均，T &lt; 1 更集中。</p>
<p v-click="1">不重新訓練、每個 token 選的專家也不變，只在推論時把 T 從 0.125 掃到 8，再加完全平均：</p>
</div>
<div>

<div class="compact whitespace-nowrap">

| 4 位中最大的權重 | <span class="sw red"></span>Soft-load | <span class="sw ink"></span>Aux |
|---|---:|---:|
| 全層平均 | 0.462 | 0.459 |
| 第 0 層 | 0.413 | 0.363 |

</div>

<div v-click="1" class="mt-6">
<div class="text-5xl font-semibold num leading-none">14 / 14</div>
<p class="small mt-2">個已訓練的 AoE，都在 T = 1（不改）時 loss 最低</p>
</div>

</div>
</div>

::source::

`R2-B4` · 推論掃描：14 ckpts · 33.2M tokens

<!--
H2 問的是：Soft-load 會改變分數的尺度，這會不會讓 combine weight，也就是 4 位被選中專家的輸出加權比例，變得太集中，一位專家說了算？

先說 combine weight 怎麼來：選出 4 位專家之後，把這 4 位的分數做 softmax，得到 4 個加起來為 1 的權重，再把 4 位專家的輸出加權相加。combine 溫度 T 是在 softmax 之前先把分數除以 T；T 大於 1 權重更平均，小於 1 更集中。

診斷：右邊是 4 位中最大的那份權重。全層平均，Soft-load 0.462，Aux 0.459，幾乎一樣；只有第 0 層的 Soft-load 略尖一點，0.413 對 0.363。這個假說最早是看到一個「Soft-load 尖很多」的數字才提出的，但核對程式碼後發現那個數字是 32 位專家的 softmax，不是實際拿來加權的 4 位。

[click] 再直接在推論時改 T，路由凍結不動，T 從 0.125 掃到 8，還有完全平均。14 個已訓練的 AoE，也就是前面 GB200 那批不同平衡設定的模型，全部在 T 等於 1 時最好；只改第 0 層的溫度，變化也不超過 0.007。意思是目前的加權比例已經是推論時的最佳點。

但推論掃描不能排除「訓練時尺度不對，模型學歪了」，所以下一頁直接在訓練時改 T。
-->

---
layout: figure
clicks: 2
---

# 訓練時把 T 調成 2，Aux 和 Soft-load 變差的幅度差不多

<Ch6Strip focus="H2" :status="$clicks >= 2 ? { H2: 'unsupported' } : {}" />

::figure::

<div class="small w-full mb-1">Aux 和 Soft-load 各用 T = 2 重新訓練，和同 seed 的 T = 1 相減。H2 若成立，Soft-load 應該受傷較少。</div>

<DotPlot
  :rows="[
    { id: 'aux', label: 'Aux', sub: 'T=2 − T=1', value: 0.0051, lo: 0.0019, hi: 0.0082, tone: 'ink' },
    { id: 'soft', label: 'Soft-load', sub: 'T=2 − T=1', value: 0.0065, lo: 0.0050, hi: 0.0080, tone: 'red' },
    { id: 'int', label: '兩者的差別', sub: 'Soft-load 的變化 − Aux 的變化', value: 0.0015, lo: -0.0028, hi: 0.0057, tone: 'gray', step: 1, gap: true },
  ]"
  :domain="[-0.004, 0.010]"
  :ticks="[-0.004, 0, 0.004, 0.008]"
  :refs="[{ value: 0 }]"
  :at="$clicks"
  :label-width="380"
  :row-height="32"
  signed
  axis-label="held-out loss 差（nats，正 = 變差）"
/>

<div v-click="2" class="tiny muted w-full mt-1">限制：只試了 T = 2 一個值；T 同時改變這條路徑上的梯度大小</div>

::source::

`R2-B4` · AoE · 2.5B tokens · 3 paired seeds（1, 0, 2）· H200

<!--
這一頁回答：訓練時就把 combine 溫度調高、讓權重更平均，Soft-load 會不會比 Aux 受惠更多？H2 如果成立，應該是這樣。

做法：Aux 和 Soft-load 各用 T 等於 2 重新訓練，和同一個 seed 的 T 等於 1 版本相減。怎麼讀：每一列是 loss 的變化，往右是變差，橫線是 95% 信賴區間。Aux 變差 0.0051，Soft-load 變差 0.0065，兩個區間都不碰 0，大小差不多。

[click] 關鍵是第三列：Soft-load 的變化減 Aux 的變化，0.0015，區間從 −0.0028 到 0.0057，跨過 0。看不到 Soft-load 對溫度特別敏感。

[click] 所以 H2 在測試範圍內不支持。限制要講清楚：只試了一個固定的 T 等於 2；T 不只改加權比例，也同時縮放這條路徑上的語言模型梯度，還讓兩組的負載 CV 平方略降；兩組也只部分吸收了 T，分數展度增加 1.29 到 1.35 倍。標準化 combine logits 的版本留待後續。原本的 seed 42 因為算力取消，所以只有 3 對 seed。

下一個：H3，梯度拉扯。
-->

---
layout: figure
clicks: 1
---

# 平衡的梯度和語言模型的梯度在互相拉扯嗎？

<Ch6Strip focus="H3" :status="{ H2: 'unsupported' }" />

::figure::

<div class="grid grid-cols-[1fr_420px] gap-10 items-center w-full">
<div class="small flex flex-col gap-3">
<p>AoE 每位專家的低秩矩陣 A<sub>e</sub> 既用來算分數，也是專家計算的一部分；兩種 loss 的梯度都流進它。</p>
<p>診斷：兩股梯度幾乎垂直，平衡梯度只有語言模型梯度的 1–2%；Soft-load 的拉扯不比 Aux 大。</p>
<p v-click="1"><b>介入：梯度投影</b>。訓練時，兩者方向相反就去掉平衡梯度裡和語言模型相反的分量。H3 若成立，loss 應該變好。</p>
</div>

<Ch6ProjSham :at="$clicks >= 1 ? 1 : 0" :width="420" vt="ch6-projsham" />

</div>

::source::

`R2-B3` · 診斷 12 ckpts · 圖為示意，不按比例

<!--
H3 問的是：平衡 loss 和語言模型 loss 的梯度，會不會在同一塊參數上互相拉扯？

哪一塊參數：Ch3 講過，AoE 為了讓 32 位專家都試跑得起，把每位專家的 gate 矩陣拆成低秩的 A_e 乘 B_e。A_e 既用來算分數，也是專家實際計算的一部分，所以平衡梯度和語言模型梯度都會流到這裡。如果兩者方向相反，平衡就會拖累語言建模，而 Soft-load 可能拖得更多。

先看診斷，12 個 checkpoint：兩股梯度幾乎垂直，平均還略偏同向；平衡梯度的大小中位數只有語言模型梯度的 1 到 2%；Soft-load 的拉扯也沒有比 Aux 大。右圖是示意，為了看得出差別，把平衡梯度畫成略反向而且放大很多，實際上它非常小。

[click] 即使診斷看起來不像，我們還是直接介入。梯度投影：只在兩股梯度方向相反時，把平衡梯度裡和語言模型相反的那一段拿掉，等於把它轉到垂直方向。

下一頁看它和誰比、結果如何。
-->

---
layout: figure
clicks: 1
---

# 去掉反向的分量，loss 沒有變化

<Ch6Strip focus="H3" :status="$clicks >= 1 ? { H2: 'unsupported', H3: 'unsupported' } : { H2: 'unsupported' }" />

::figure::

<div class="grid grid-cols-[1fr_420px] gap-10 items-center w-full">
<div>
<p class="small mb-4"><b>對照</b>：走同一條計算路徑，只把平衡梯度縮到和投影後一樣長、不轉方向。分開計算兩股梯度本身就會改變數值，所以不拿原版當對照。</p>
<DotPlot
  :rows="[{ id: 'p', label: '投影 − 對照', value: -0.0004, lo: -0.0019, hi: 0.0010, tone: 'red' }]"
  :domain="[-0.004, 0.004]"
  :ticks="[-0.004, 0, 0.004]"
  :refs="[{ value: 0 }]"
  :width="400"
  :label-width="120"
  :value-width="76"
  :row-height="36"
  signed
  axis-label="held-out loss 差（nats，負 = 投影較好）"
/>
<p class="small mt-3">4 對 seed，橫線是 95% 信賴區間，跨過 0：看不到投影的效果。</p>
<p v-click="1" class="tiny muted mt-3">限制：只試了 Soft-load 一種強度、只在 A<sub>e</sub> 上投影；更上游的共享層與 Aux 都沒測</p>
</div>

<Ch6ProjSham :width="420" vt="ch6-projsham" />

</div>

::source::

`R2-B3` · AoE · 2.5B tokens · 4 paired seeds · H200

<!--
先講和誰比。對照組走完全相同的計算路徑，只把平衡梯度縮短到和投影後同樣的長度，不轉方向。為什麼不直接拿原版比？因為把兩股梯度分開計算，在 bf16 下本身就會帶來大約 4.5e-3 的捨入差，比我們要找的效果還大。對照組付了同樣的代價，兩者唯一的差別就是有沒有轉方向。

結果：梯度投影減對照，−0.0004 nats，95% 信賴區間 −0.0019 到 0.0010，跨過 0，看不到效果。另外我們用的 Muon 優化器會對動量做正交化，也可能稀釋這麼小的方向改變。

[click] 所以 H3 在這個強度下不足以解釋差距。限制：只測了 Soft-load 1e-3 這一種強度，只在每位專家的 A_e 上投影；更上游的共享層、Aux 那一組、其他強度都沒測。

下一個：H5，領域分工。
-->

---
layout: figure
clicks: 1
---

# 強平衡壓掉了有用的領域分工嗎？

<Ch6Strip focus="H5" :status="{ H2: 'unsupported', H3: 'unsupported' }" />

::figure::

<div class="grid grid-cols-[1fr_400px] gap-10 items-center w-full">
<div class="small flex flex-col gap-3">
<p>訓練資料來自 11 種來源。某類來源集中交給少數專家，就是領域分工。</p>
<p>診斷：分工確實存在，比把來源標籤打亂後高 100–200 倍；最明顯的是程式碼。</p>
<p v-click="1">但在 12 個不同平衡設定的模型之間，分工多寡（source MI）和 loss 好壞沒有顯著相關（ρ = −0.21，p = 0.51）。</p>
</div>
<div>
<p class="small mb-2">各來源的專家選擇和整體差多遠（KL）</p>
<Ch6SourceBars :width="400" />
</div>
</div>

::source::

`R2-B6` · 診斷 41.8M tokens · 11 source groups

<!--
H5 問的是：平衡壓得太緊，會不會把有用的領域分工壓掉？例如程式碼本來應該集中給某幾位專家處理。

診斷用 41.8M token、11 種資料來源。右圖是每類來源的專家選擇分布和整體分布差多遠，用 KL 量。分工確實存在：比把來源標籤隨機打亂後的基準高 100 到 200 倍。最明顯的是程式碼 starcoder，0.35 到 0.39；問答 stackexchange 大約 0.18；論文 pes2o 大約 0.09。

[click] 但跨不同模型來看，source MI，也就是前面介紹的分工指標，高低和 loss 好壞沒有顯著相關。一共 14 個模型，排除一組設定失效的 2 個之後剩 12 個，ρ −0.21、p 0.51；把它算進來是 −0.44、p 0.11，也不顯著。

相關不是因果，所以下一頁直接介入：讓模型更容易分工，看 loss 會不會變好。
-->

---
layout: figure
clicks: 2
---

# 讓分工翻倍，loss 反而變差

<Ch6Strip focus="H5" :status="$clicks >= 2 ? { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported' } : { H2: 'unsupported', H3: 'unsupported' }" />

::figure::

<div class="small w-full mb-3"><b>16 步滑動視窗</b>：平衡改看最近 16 步的總負載，不看當下這一批。單一批次可以偏向某些來源，只要 16 步內扯平。</div>

<div class="grid grid-cols-[1fr_300px] gap-10 items-start w-full">
<div>
<p class="small mb-1">Aux 加上視窗：source MI 0.024 → 0.049，負載仍很平均</p>
<DotPlot
  :rows="[{ id: 'w', label: 'Aux：視窗 − 原版', sub: '4/4 變差', value: 0.0039, lo: 0.0003, hi: 0.0075, tone: 'ink' }]"
  :domain="[-0.004, 0.008]"
  :ticks="[-0.004, 0, 0.004, 0.008]"
  :refs="[{ value: 0 }]"
  :width="480"
  :label-width="210"
  :value-width="76"
  :row-height="34"
  signed
  axis-label="held-out loss 差（nats，正 = 加視窗後較差）"
/>
</div>
<div v-click="1" class="small">
<p>Soft-load 加上視窗：4 個 seed 全部在第 0 層崩潰，32 位專家只剩 12–21 位在用。</p>
</div>
</div>

<div v-click="2" class="tiny muted w-full mt-3">限制：視窗給的是延遲、平均過的負載，不是同一時刻的全域負載；直接以來源為條件的平衡目標還沒試</div>

::source::

`R2-B6` · AoE · 2.5B tokens · 4 paired seeds · H200

<!--
介入：把平衡改成看最近 16 步的總負載，而不是當下這一批。這樣在單一批次裡，某些專家可以多接某類來源，只要 16 步內扯平就不罰。

結果：Aux 加上視窗，確實把 source MI 從 0.024 拉到 0.049，翻倍，全域負載 CV 平方也還很小，0.0012 對 0.0005。但 held-out loss 4 個 seed 全部變差，0.0039 nats，區間 0.0003 到 0.0075，不碰 0；下游 basic_skills 也 4 個 seed 全部下降。

[click] Soft-load 加上視窗更糟：4 個 seed 的第 0 層全部崩潰，只剩 12 到 21 位專家在用，所以這一組連平衡都沒對齊。

[click] 在 MI 和時間視窗這個設定下，H5 未獲支持：更多分工沒有換來更好的 loss。限制：16 步視窗是延遲、平滑過的歷史負載，不是同步的全域負載；直接以來源為條件的目標還沒實作。

下一個：H6。
-->

---
layout: figure
clicks: 1
---

# 把負載拉平，會逼 token 去找不適合的專家嗎？

<Ch6Strip focus="H6" :status="{ H2: 'unsupported', H3: 'unsupported', H5: 'unsupported' }" />

::figure::

<div class="grid grid-cols-[1fr_470px] gap-10 items-start w-full">
<div class="small flex flex-col gap-3">
<p><b>換專家重跑</b>：把一個 token 選中的 4 位專家之一，換成沒選中的 28 位之一，加權比例不變，後面的網路用 fp32 重跑。</p>
<p>量這個 token 到文件結尾的 loss 總和變多少（nats，不是每個 token 的平均）。</p>
<p>從過忙換到較閒的專家：第 5、11 層 loss 平均增加 0.013–0.031，第 0 層看不出變化；Aux 和 Soft-load 的模型沒有差別。</p>
</div>
<div v-click="1">
<p class="small mb-1">112 種換法裡最好的一種，能讓 loss 降多少</p>
<Ch3RangeBars
  mode="interval" :track="false"
  :width="470" :label-width="150" :value-width="110" :row-height="23"
  :domain="[0, 0.36]" :ticks="[0, 0.1, 0.2, 0.3]"
  :rows="[
    { id: 'a0', label: '第 0 層', sub: 'Aux', lo: 0.070, hi: 0.090, text: '0.070–0.090', tone: 'ink' },
    { id: 's0', label: '', sub: 'Soft-load', lo: 0.157, hi: 0.187, text: '0.157–0.187', tone: 'red' },
    { id: 'a5', label: '第 5 層', sub: 'Aux', lo: 0.290, hi: 0.296, text: '0.290–0.296', tone: 'ink', gap: true },
    { id: 's5', label: '', sub: 'Soft-load', lo: 0.313, hi: 0.330, text: '0.313–0.330', tone: 'red' },
    { id: 'a11', label: '第 11 層', sub: 'Aux', lo: 0.284, hi: 0.290, text: '0.284–0.290', tone: 'ink', gap: true },
    { id: 's11', label: '', sub: 'Soft-load', lo: 0.312, hi: 0.324, text: '0.312–0.324', tone: 'red' },
  ]"
/>
<p class="small mt-1">越大 = 選的專家離最適合的那位越遠。Soft-load 的模型三層都較大，第 0 層約 2 倍。</p>
<p class="tiny muted mt-1">範圍 = 2 個 seed。取最大值會高估，只用來比較兩種模型。</p>
</div>
</div>

::source::

`R2-B7` · 第 0、5、11 層 · 各 2,048 個 token × 112 次 fp32 重跑 · Aux、Soft-load 各 2 個已訓練的模型（seed 42、1）

<!--
H6 問的是：把負載拉到完全平均，本身是不是就和「哪位專家真的適合這個 token」衝突？

診斷的做法很直接，不用訓練。在已經訓練好的模型上，挑第 0、5、11 層，每層 2,048 個 token。每個 token 原本選了 4 位專家；我們把其中一位換成沒被選中的 28 位裡的一位，一共 4 乘 28、112 種換法，保留原本那一格的加權比例，後面的網路用 fp32 重跑、照常路由。量的是這個 token 一路到文件結尾，loss 的總和變了多少。注意單位：這是加總，不是每個 token 的平均，所以不能直接和前面 0.003 那種 held-out loss 的差距比大小。

先看和負載有關的那一種換法：把 token 從過忙的專家換給較閒的專家。在第 5 和 11 層，這樣換平均讓 loss 增加 0.013 到 0.031；第 0 層看不出變化。也就是說，在中後段，硬把 token 推去較閒的專家是有代價的。這一點 Aux 和 Soft-load 的模型沒有差別，同一批 token 配對相減，區間都含 0。seed 42 的第 5 層有一個 0.165 的偏態極端值，那是未配對的數字，配對後只有 0.002，不要被它帶走。

[click] 兩種模型真正不同的地方在右圖。對每個 token，從 112 種換法裡挑最好的一種，看 loss 能降多少，再對 token 平均。這個數字越大，代表模型實際選的 4 位離「最適合的組合」越遠。每一列的範圍是 2 個 seed。Soft-load 的模型三層都比 Aux 大：同一批 token 配對相減，6 組裡 5 組的區間排除 0；第 0 層大約 2 倍，0.157 到 0.187 對 0.070 到 0.090。

要小心讀：這是 112 次裡取最大值，本身會高估，幾乎每個 token 都找得到一種「更好」的換法，所以不能把 0.3 當成真的拿得到的改進，只能拿來比較兩種模型。

右圖下面那句就是這一頁的結論，一共兩件事：把 token 推去較閒的專家確實有代價；而 Soft-load 訓練出來的模型，選的專家離最適合的那位更遠。這和前面「平衡本身有小幅品質代價」是一致的。

那如果平衡目標放過「低載」那一邊呢？下一頁。

如果被問到：
問：報告裡這些數字是負號？答：報告記的是 loss 降多少，負值代表換了之後 loss 上升，這裡直接說成增加多少。
問：過忙、較閒怎麼定？答：同一個 checkpoint 上，把 32 位專家依負載分成四等分，最忙和最閒的那兩份。
-->

---
layout: figure
clicks: 1
---

# 只罰超載，也補不回 Soft-load 的退步

<Ch6Strip focus="H6" :status="$clicks >= 1 ? { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial' } : { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported' }" />

::figure::

<div class="grid grid-cols-[1fr_420px] gap-6 items-start w-full">
<div class="small flex flex-col gap-3">
<p><b>hinge</b> 版本的 Soft-load：只懲罰負載比平均高出 δ 倍以上的專家（強度 β），不管低載的專家，讓 token 可以留在適合但較忙的專家。</p>

$$\max\!\big(0,\ \hat f_i/\overline{\hat f} - 1 - \delta\big)^2$$

<div class="tiny muted">

$\hat f_i$：專家 i 的軟負載　$\overline{\hat f}$：32 位專家的平均

</div>
<p v-click="1">三種設定都沒有比 Aux 好，負載反而更不平均，連「同樣平衡下比較」都做不到。</p>
</div>
<div>

<div class="compact whitespace-nowrap">

| | held-out loss | 負載 CV² |
|---|---:|---:|
| hinge δ 0，β 1e-3 | 3.2354 | 0.037–0.042 |
| hinge δ 0.25，β 1e-3 | 3.2351 | 0.178–0.190 |
| hinge δ 0.25，β 1e-2 | 3.2433 | 0.095–0.098 |
| <span class="sw ink"></span>Aux 1e-2 | 3.2330 | 0.021–0.026 |
| <span class="sw red"></span>Soft-load | 3.2360 | 0.020 |

</div>
<p class="tiny muted mt-2">loss 是同 2 個 seed 的平均，越低越好；CV² 是 2 個 seed 的範圍，越低越平衡。</p>

</div>
</div>

::source::

`R2-B7` · hinge · AoE · 2.5B tokens · 2 seeds · H200

<!--
介入：如果問題是 Soft-load 連低載的專家也要拉上來，那就只罰超載。這是 hinge：只有軟負載超過平均加 δ 的部分才罰，低於平均不管。δ 是容許超出的幅度，β 是強度。

右邊表格上面三列是 hinge 的三種設定，loss 是 3.2354、3.2351、3.2433；下面兩列是同樣 2 個 seed 的 Aux 和原版 Soft-load，3.2330 和 3.2360。右欄是真實負載的 CV 平方，越低越平衡。

[click] 三種 hinge 都比 Aux 1e-2 差；前兩種和原版 Soft-load 只差 0.0003 到 0.0015，在 2 個 seed 的雜訊內，第三種明顯更差。而且負載反而更鬆：CV 平方 0.037 到 0.190，Aux 和 Soft-load 是 0.020 到 0.026。也就是說，放掉低載那一邊，沒有在相同平衡下補回 Soft-load 的退步。

所以 H6 的狀態是：代價確實存在，但這個介入沒有修補差距。

下一個：H4，差距到底發生在哪幾層。

如果被問到：
問：hinge 只有 2 個 seed 夠嗎？答：不夠下定論。但三個設定方向一致，而且平衡度都較鬆，本來就不是等平衡下的比較。
-->

---
layout: figure
clicks: 2
---

# Soft-load 把第 0 層管得太緊了嗎？

<Ch6Strip focus="H4" :status="{ H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial' }" />

::figure::

<div class="grid grid-cols-[240px_1fr] gap-12 items-center w-full">

<Ch6Factorial :mode="['none', 'l0', 'l1'][$clicks]" :width="240" vt="ch6-factorial" />

<div class="small flex flex-col gap-3">
<p>Soft-load 在第 0 層特別平衡，那正是這章動機裡的問題層。也許代價就來自這裡。</p>
<p><b>2×2 設計</b>：第 0 層用 Aux 或 Soft-load，第 1–11 層也各自二選一，共四種組合。格子裡第一個字母是第 0 層，第二個是第 1–11 層。</p>
<p v-click="1"><b>主效應</b>：另一半維持不變，只把這一半從 Aux 換成 Soft-load，平均下來 loss 變多少。</p>
</div>

</div>

::source::

`R2-B5` · 2×2 因子（第 0 層 × 第 1–11 層）· 固定係數

<!--
H4 問的是：Soft-load 在第 0 層把負載管得特別緊，而第 0 層正是這章一開始的問題層。會不會差距就是因為把第 0 層管太死？

設計是 2 乘 2：第 0 層用 Aux 或 Soft-load，第 1 到 11 層也各自二選一，四種組合。左圖每格兩個字母，第一個是第 0 層，第二個是第 1 到 11 層，A 是 Aux、S 是 Soft-load。

[click] 主效應的意思：例如第 0 層的主效應，就是第 1 到 11 層維持不變，只把第 0 層從 Aux 換成 Soft-load，看 loss 變多少，再把「後面用 Aux」和「後面用 Soft-load」兩種情況平均。圖上淺紅的列，就是第 0 層換成 Soft-load 的那兩格。

[click] 第 1 到 11 層的主效應同理，換的是欄。

下一頁看結果。
-->

---
layout: figure
clicks: 4
---

# 差距出在第 1–11 層，不在第 0 層

<Ch6Strip focus="H4" :status="$clicks >= 4 ? { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial', H4: 'localized' } : { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial' }" />

::figure::

<div class="grid grid-cols-[200px_1fr] gap-8 items-center w-full">

<Ch6Factorial :mode="['none', 'diag', 'l0', 'l1', 'l1'][$clicks]" :width="200" vt="ch6-factorial" />

<div>
<DotPlot
  :rows="[
    { id: 'ss', label: '全部 Soft-load − 全部 Aux', value: 0.0021, lo: -0.0010, hi: 0.0053, tone: 'red', step: 1 },
    { id: 'l0', label: '只換第 0 層', sub: '主效應', value: -0.0004, lo: -0.0021, hi: 0.0013, tone: 'gray', step: 2, gap: true },
    { id: 'l1', label: '只換第 1–11 層', sub: '主效應', value: 0.0025, lo: 0.0010, hi: 0.0040, tone: 'red', step: 3 },
  ]"
  :domain="[-0.004, 0.006]"
  :ticks="[-0.004, -0.002, 0, 0.002, 0.004, 0.006]"
  :refs="[{ value: 0 }]"
  :at="$clicks"
  :width="620"
  :label-width="270"
  :value-width="80"
  signed
  axis-label="held-out loss 差（nats，正 = Soft-load 較差）"
/>
<p v-click="2" class="small mt-1">第 0 層換成 Soft-load：負載 CV² 降約 2.5 倍，loss 看不到代價（4 seeds 看不到 ≠ 證明沒有）。</p>
</div>
</div>

<div v-click="4" class="w-full mt-3">第 1–11 層兩種目標的平衡程度幾乎一樣，loss 卻有差：問題在目標函數本身，不在平衡得太緊。</div>

::source::

`R2-B5` · AoE · 2.5B tokens · 4 paired seeds · H200

<!--
[click] 先看全部用 Soft-load 減全部用 Aux：0.0021，4 個 seed 的區間還跨 0；前面用 7 對 seed 時是顯著的 0.0031，方向一致。

[click] 第 0 層的主效應：只把第 0 層從 Aux 換成 Soft-load，loss 差 −0.0004，看不到代價。同時第 0 層的負載 CV 平方從 0.042 降到 0.016，大約 2.5 倍；時間上的波動從 0.030 降到 0.008，大約 4 倍。要小心：4 個 seed 沒看到代價，不等於證明沒有代價。

[click] 第 1 到 11 層的主效應：0.0025，區間 0.0010 到 0.0040 排除 0，4 個 seed 全部為正。而這幾層兩種目標的真實負載 CV 平方幾乎沒差，只差 −0.002。

[click] 所以 H4 原本的第 0 層假說不成立，但它把差距定位到第 1 到 11 層。而且在這些層，平衡程度幾乎一樣，退步卻存在，說明問題出在損失函數的計算方式本身，不是平衡得太緊。這把我們帶到 H1。

如果被問到：
問：為什麼兩個主效應加起來不等於全部的差？答：主效應是平均過另一半兩種設定的結果，加上 seed 雜訊，不必剛好相加。
-->

---
layout: figure
clicks: 2
---

# Soft-load 用平滑計數代替真實計數，把推力算歪了嗎？

<Ch6Strip focus="H1" :status="{ H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial', H4: 'localized' }" />

::figure::

<div class="w-full">
<p class="small">H4 指向目標函數本身。檢查 Soft-load 的前向計算，有兩個可能的偏差：</p>

<div class="grid grid-cols-2 gap-12 mt-4">
<div v-click="1" class="small">
<p><b>軟計數加總不等於 4</b></p>
<p class="mt-1">每個 token 的軟計數加起來平均是 4.114，不是 4。決定「推哪位專家、推多大力」的超載量，因此和真實的 Top-4 計數有系統性落差。</p>
</div>
<div v-click="2" class="small">
<p><b>分母也會被推</b></p>
<p class="mt-1">CV² 是變異數 ÷ 平均²，平均也在梯度路徑上。對它微分會多出一股讓所有軟計數一起變大的推力，這和平衡無關。</p>
</div>
</div>

<div v-click="2" class="small mt-4">

$$\mathcal{L}_{\text{soft}} = \beta\,\frac{\operatorname{Var}_i(\hat f_i)}{(\operatorname{Mean}_i \hat f_i)^2}$$

</div>
</div>

::source::

`R2-B2` · Soft-load m = 0.05

<!--
H1 問的是：Soft-load 前向算出來的東西，和它想逼近的真實 Top-4 負載，是不是有落差？H4 已經告訴我們問題在目標函數本身，所以這裡直接檢查它的計算。

[click] 第一個偏差：軟計數加總。前面預檢提過，m 等於 0.05 時，每個 token 的軟計數加起來平均是 4.114，不是 4。真實情況是每個 token 剛好選 4 位。所以 Soft-load 用來決定「推誰、推多大力」的超載量，也就是每位專家的軟負載減平均，和真實的 0/1 計數有系統性的偏移。

[click] 第二個偏差：分母。CV 平方是變異數除以平均的平方，而平均也在計算圖裡。對它微分，會多出一個讓分母變大的方向，也就是鼓勵所有軟計數一起膨脹，這和平衡無關。

這兩點都只是「可能」的問題。下一頁的修法把它們一起拿掉，看退步會不會消失。
-->

---
layout: figure
clicks: 1
---

# 修法：前向用真實計數，反向沿用原本的斜率

<Ch6Strip focus="H1" :status="{ H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial', H4: 'localized' }" />

::figure::

<div class="grid grid-cols-[340px_1fr] gap-10 items-start w-full">
<div>
<Ch6SteCurve :width="340" />
<p class="tiny muted mt-2">z = h + q − sg(q)：值取 h，梯度走 q（sg = 不傳梯度）</p>
</div>
<div class="small flex flex-col gap-3">
<p><b>hard-STE</b>：前向改用真正的 0/1 Top-4 計數、分母固定為平衡時的值 (4/32)²，反向仍沿用原本的平滑斜率。</p>
<p class="muted">前向用硬結果、反向借平滑函數梯度的做法，叫 STE（straight-through estimator）。</p>
<div v-click="1">
<p class="mb-2">對照：前向不動、只改反向。每個 token 解出讓軟計數加總剛好為 4 的門檻，用這個解的精確梯度。</p>
<div class="compact whitespace-nowrap">

| 前向 ╲ 反向 | 原本的斜率 | 精確梯度 |
|---|---|---|
| 軟計數 | <span class="sw red"></span>Soft-load 原版 | 軟 + 精確梯度 |
| 真實計數 | <span class="sw green"></span>**hard-STE** | 硬 + 精確梯度 |

</div>
</div>
</div>
</div>

::source::

`R2-B2` · 只改平衡 loss 內部，實際路由與 combine 規則不變

<!--
這一頁講修法。核心想法一句話：前向改用真正的 0/1 Top-4 計數、分母固定，反向仍沿用原本的平滑斜率。

左圖是示意。綠色實線是前向：真正的 0/1 計數，在門檻那裡是一個階梯。虛線是反向用的平滑曲線。這種「前向用硬的結果、反向借平滑函數的梯度」的技巧叫 straight-through estimator，STE。公式上就是 z 等於 h 加 q 減去不傳梯度的 q：數值等於 h，梯度卻走 q。分母也換成固定常數，K/E 的平方，也就是 4/32 的平方，拿掉分母的梯度；只有真實負載完全平均時 loss 才是 0。

換句話說，「推誰、推多大力」換成精確的真實超載，也就是每位專家的真實負載減 4/32；「怎麼推」保持不變。

[click] 為了分辨問題在前向還是反向，我們還做了另一條路，叫 solved-implicit：前向不動，只改反向。每個 token 用 40 步二分法解出讓軟計數加總剛好等於 4 的門檻，再對這個約束做隱函數微分，得到精確的梯度。右邊表格是前向和反向的四種組合：紅色是原版 Soft-load，綠色是 hard-STE，另外兩格是精確梯度的兩個版本。

這些改動都只在平衡 loss 內部，實際的路由和加權規則完全不變。下一頁看結果。
-->

---
layout: figure
clicks: 3
---

# hard-STE 補回了 Soft-load 的全部退步

<Ch6Strip focus="H1" :status="$clicks >= 3 ? { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial', H4: 'localized', H1: 'fixed' } : { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial', H4: 'localized' }" />

::figure::

<DotPlot
  :rows="[
    { id: 'hs', label: 'hard-STE', sub: '− Soft-load 原版 · 4 seeds 全為負', value: -0.0057, lo: -0.0075, hi: -0.0039, tone: 'green' },
    { id: 'ss', label: '軟 + 精確梯度', sub: '− Soft-load 原版 · 2 seeds', value: -0.0035, tone: 'gray', step: 1 },
    { id: 'hss', label: '硬 + 精確梯度', sub: '− Soft-load 原版 · 2 seeds', value: -0.0032, tone: 'gray', step: 1 },
    { id: 'ha', label: 'hard-STE', sub: '− Aux 1e-2 · 4 seeds 全為負', value: -0.0036, lo: -0.0073, hi: 0.0002, tone: 'green', step: 2, gap: true },
    { id: 'sa', label: '軟 + 精確梯度', sub: '− Aux 1e-2', value: -0.0005, tone: 'gray', step: 2 },
    { id: 'hsa', label: '硬 + 精確梯度', sub: '− Aux 1e-2', value: -0.0002, tone: 'gray', step: 2 },
  ]"
  :domain="[-0.009, 0.003]"
  :ticks="[-0.009, -0.006, -0.003, 0, 0.003]"
  :refs="[{ value: 0 }]"
  :at="$clicks"
  :label-width="390"
  :row-height="28"
  signed
  axis-label="held-out loss 差（nats，負 = 新方法較好）"
/>

<div class="small w-full mt-1">橫線是 95% 信賴區間；2 seeds 的列只有平均。hard-STE 和原版的平衡程度相同（CV² 只差 0.0005），不是靠放鬆平衡換來的。</div>

::source::

`R2-B2` · AoE rank-128 · 2.5B tokens · H200 · hard-STE 4 paired seeds（42, 1, 0, 2），精確梯度 2 seeds（42, 1）

<!--
這一頁是整條支線最重要的結果。

怎麼讀：每一列是新方法減對照的 loss 差，往左是變好。第一列，hard-STE 減原版 Soft-load：−0.0057，區間 −0.0075 到 −0.0039，4 個 seed 全部變好。而且兩者的真實負載 CV 平方幾乎相同，只差 0.0005，所以不是靠放鬆平衡換來的。對照前面，Soft-load 比 Aux 多付 0.0031；這裡補回的幅度足以蓋過它。

[click] 只改反向的精確梯度版本呢？軟前向下 −0.0035，硬前向下 −0.0032，都只有 2 個 seed，區間跨 0，而且兩組的平衡都變鬆，CV 平方分別多 0.0049 和 0.0068。在硬前向下，改反向沒有勝過原本的斜率。所以關鍵在前向，不在反向。

[click] 再和 Aux 1e-2 比。hard-STE 是 −0.0036，4 個 seed 全部為負，分別是 −0.0033、−0.0004、−0.0059、−0.0047；但 95% 區間是 −0.0073 到 +0.0002，擦過 0。所以只能說和 Aux 大致打平、或略偏有利，不能說確定贏過 Aux。精確梯度的兩組和 Aux 幾乎沒差。

[click] H1 的狀態更新：補回了 Soft-load 的退步；對 Aux 還沒分出勝負。

如果被問到：
問：為什麼精確梯度那兩列沒有區間？答：只有 2 個 seed，報告只給點估計，並註明區間跨 0。
問：兩個偏差哪個比較重要？答：還沒拆開，下一頁會講。
-->

---
layout: figure
---

# 對 Aux 還沒分出勝負，離主基準 B1 也還有距離

<Ch6Strip focus="H1" :status="{ H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial', H4: 'localized', H1: 'fixed' }" />

::figure::

<DotPlot
  :rows="[
    { id: 'hs', label: 'hard-STE', sub: '4 seeds', value: 3.2301, tone: 'green' },
    { id: 'nb', label: '完全不平衡', sub: '2 seeds · 崩潰', value: 3.2302, tone: 'gray', hollow: true },
    { id: 'aux', label: 'Aux 1e-2', sub: '4 seeds', value: 3.2337, tone: 'ink' },
    { id: 'soft', label: 'Soft-load', sub: '4 seeds', value: 3.2358, tone: 'red' },
  ]"
  :domain="[3.210, 3.240]"
  :ticks="[3.21, 3.22, 3.23, 3.24]"
  :refs="[{ value: 3.2133, label: '主基準 B1', tone: 'blue' }]"
  :label-width="260"
  :row-height="26"
  axis-label="held-out loss（越低越好）"
/>

<ul class="small w-full [&>li]:my-0.5">
<li>對 Aux：95% 區間仍碰到 0，下游基礎能力題（<code>basic_skills</code>）反而 4/4 低於 Aux；要補到 8 對 seed 才能定案。</li>
<li>和完全不平衡比（同 2 個 seed）：差 0.0010，看不出差異；不崩潰也沒有多付明顯代價。</li>
<li>hard-STE 同時改了兩件事（真實計數、固定分母），還沒拆開。</li>
</ul>

::source::

`R2-B2` / `R2-BC` · AoE rank-128 · 2.5B tokens · H200 · 4 seeds = 42, 1, 0, 2；不平衡 2 seeds = 42, 1

<!--
這一頁把還沒定案的部分講清楚，避免上一頁被聽成「我們打敗 Aux 了」。

怎麼讀：這是前面看過的那張絕對 loss 圖，越左越好，加上了 hard-STE。hard-STE 3.2301，Aux 1e-2 3.2337，Soft-load 3.2358，都是同一組 4 個 seed。灰色空心的完全不平衡只有 2 個 seed，而且是崩潰的。

有四件事要誠實交代。第一，和 Aux 比，loss 雖然 4 個 seed 都偏好 hard-STE，區間還擦過 0；下游一組基礎能力題 basic_skills 上，4 個 seed 反而都比 Aux 低，−0.0110，區間 −0.0177 到 −0.0044。所以目前只能說和 Aux 大致打平或略偏有利，要補到 8 個 seed 才能定案。

第二，和完全不平衡比要用同一組 seed：只看 seed 42 和 1，hard-STE 是 3.2311，不平衡 3.2302，差 +0.0010，2 個 seed 雜訊很寬，看不出差異。意思是它在不崩潰的情況下，沒有付出明顯比不平衡更高的品質代價。

第三，hard-STE 同時換了兩件事：真實的計數和固定的分母，兩者還沒有分開測。

第四，尺度提醒：這些都是 AoE 內部的平衡機制比較；藍線是主基準 B1，也就是線性 router 加 loss-free bias，3.2133，還差大約 0.017 nats，這是 3.2301 減 3.2133 算出來的。

如果被問到：
問：下一步是什麼？答：補齊 8 個 seed 對 Aux 定案，並拆開真實計數和固定分母。
問：GB200 上的 AoE Aux 數字能比嗎？答：那是另一個叢集，只當參考，不和這裡合併。
-->

---
layout: default
---

# Soft-load 的退步來自前向的計數方式

<HypothesisBoard
  vt
  class="mt-3"
  :status="{ H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial', H4: 'localized', H1: 'fixed' }"
  :verdicts="{ H1: '補回退步；是否勝過 Aux 待 8 seeds' }"
/>

<div class="mt-5 flex flex-col gap-2">
<p>四個旁支解釋都沒能說明差距；差距在第 1–11 層。改用真實 Top-4 計數後，退步消失，與 Aux 大致打平。</p>
</div>

<!--
這一頁把前面兩部分串起來，用 30 秒收尾。

我們原本想用更貼近真實負載的 Soft-load 取代 AoE 的 Aux loss，結果它雖然更平衡，held-out loss 卻反過來比 Aux 差。透過六組對照實驗，我們排除了加權比例的尺度、共用參數上的梯度拉扯、16 步視窗下的領域分工，以及只罰超載的鬆綁；再用 2 乘 2 實驗把差距定位在第 1 到 11 層的目標函數本身。最後，只把前向換成真正的 Top-4 計數和固定分母、反向沿用原本的平滑斜率，也就是 hard-STE，就能在同樣的平衡程度下穩定補回 Soft-load 的全部退步，−0.0057；把 loss 拉到和 Aux 1e-2 相近、但還無法判定優劣的水準，−0.0036、4 個 seed 未定案；同時換到更緊的第 0 層平衡。

再提醒一次：這一輪都是初篩，「未獲支持」不等於證偽。

最後一章，把整週的方法論觀察、證據邊界和下週優先順序整理在一起。
-->
