---
layout: section
---

# Norm 越大，代表專家幫得越多嗎？

AoE 拿掉 router，讓每位專家用自己算到一半的激活 norm 出價，前提是 norm 越大、這位專家對這個 token 越有幫助；Ch2 的對齊 loss（R1）和下一章的 UoE 也建立在這個前提上。上一章排除了崩潰和算力，AoE 仍然落後，所以現在直接檢驗它。

<div class="mt-8">
  <RoadMap current="ch3" dark vt />
</div>

<!--
這一章回答一個問題：AoE 賴以運作的那個前提，到底成不成立？

先把前提講白：AoE 沒有 router。每位專家先算一小段，取當下激活向量的長度，也就是 norm，當作「我對這個 token 能幫多少」的自我評分，norm 最大的四位入選。所以它默認了一件事：norm 越大，幫助越大。Ch2 提過的對齊 loss（R1）和下一章會出現的 UoE，也建立在同一個前提上。

為什麼現在問？上一章最後看到，AoE 修好崩潰之後 loss 幾乎沒變，拿掉算力優勢後仍落後 B1，甚至略輸凍結隨機 router。原因既不是崩潰，也不是算力。剩下兩種可能：前提本身不成立，或是架構細節拖累了它。這一章先檢驗前提，下一章再看架構補救。

我們用三個實驗：先在現成的大模型上做最便宜的測試；再逐位專家、逐個 token 拆解 norm 和「幫助」的關係；最後用真實重跑檢查那個拆解可不可信。

先介紹一張這章和下一章都會用到的圖。
-->

---
layout: default
clicks: 5
---

# 停得越晚，看得越多，也越貴

<div class="mt-2">
  <SwigluExpert vt="swiglu" :width="760" show-cost :node="['down','gate','up','act','inter','out'][$clicks]" />
</div>

<div class="mt-4">
  <Ch3NodeCaption :node="['down','gate','up','act','inter','out'][$clicks]" />
</div>

<!--
這張圖回答：AoE 沒有 router，專家要在哪裡停下來交出分數？停的位置，我們叫暫停點，pause node。

一位 SwiGLU 專家有兩條分支：上面是 gate 分支，x 乘 W_g 再過 SiLU；下面是 up 分支，x 乘 W_up。兩支逐元素相乘得到中間層，再乘 W_down 得到輸出。虛線就是暫停點：虛線左邊上色的部分，32 位專家每位都要先算一次才拿得到分數；右邊灰色只有入選 Top-4 的專家才算。右下角是每位專家要先付掉的計算比例。

現在停在 down，也就是原論文和我們 Ch2 的 R2：gate 矩陣拆成低秩 A_e 乘 B_e，只算完 A_e 就取 norm。最便宜，但只是 128 維的壓縮表示，還沒過非線性。

[click] gate：算完整個 gate 投影。還是便宜，但只看到線性匹配，不知道 SiLU 會不會把它關掉。

[click] up：改看 up 分支，也就是專家準備輸出的值。和 gate 平行，成本差不多。

[click] act：gate 過完 SiLU，看得到哪些神經元真的打開。成本中等。

[click] inter：兩支都要算完再相乘，成本明顯變高。下一章的 UoE 就是在這裡取前 16 維評分。

[click] out：專家整個算完。32 位全算就失去稀疏的意義，所以只當資訊最完整時的參考上界。

一句話：停得越晚，看得越多，試跑也越貴。下一個實驗會把 gate 到 out 五個點都試一遍。

如果被問到：預訓練模型的 gate 是全秩的，沒有 down 這個點，所以下一個實驗只量五個點。
-->

---
layout: default
---

# 最便宜的檢驗：把現成模型的 router 換成 norm

<div class="grid gap-12 mt-2 ch3-left" style="grid-template-columns: 1fr 1fr">
<div>

拿三個公開、已經訓練好的 MoE 模型，凍結權重，拔掉每一層的 router，改由 norm 挑專家。五個暫停點各試一次，不重新訓練。

如果 norm 真是好訊號，模型應該還能運作。另跑一組隨機挑專家當對照：norm 至少要贏過完全沒有資訊的選法。

</div>
<div>

<div class="compact">

| 模型 | 專家數 E | 每個 token 用 k 位 |
|---|---:|---:|
| Mixtral-8x7B | 8 | 2 |
| OLMoE-1B-7B | 64 | 8 |
| Qwen3-30B-A3B | 128 | 8 |

</div>

<p class="tiny muted">另量 MMLU 選擇題準確率（四選一，瞎猜是 25%）</p>

</div>
</div>

<div class="mt-6">
  <Ch3Expect :width="852" />
</div>

<style>
.ch3-left p { text-align: left; font-size: 19px; line-height: 1.5; margin: 0 0 0.9rem; }
.ch3-left p.tiny { font-size: 14px; margin-top: 0.6rem; }
</style>

<!--
第一個實驗是最便宜的檢驗。與其自己從頭訓練，不如拿別人已經訓練好的大模型：Mixtral、OLMoE、Qwen3。權重全部凍結，每一層的 router 拿掉，改用專家自己的 norm 來挑專家。我們在 gate、up、act、inter、out 五個點各試一次，算出每位專家的 norm，然後照這個模型原本的流程，softmax 加 top-k，決定選誰、權重多少。

邏輯很簡單：如果 norm 真的代表「這位專家能幫多少」，那換掉 router 之後模型應該還能用，就算比原 router 差一點。

為什麼要隨機對照？因為「比原 router 差」本身說明不了什麼，任何替代品都可能比較差。真正的門檻是：norm 至少要贏過完全沒資訊、隨便挑的選法。原 router 是上限，隨機是下限，norm 應該落在中間。

右邊三個模型的粒度差很多：Mixtral 只有 8 位專家選 2 位，OLMoE 64 選 8，Qwen3 128 選 8。這個差異等一下很重要。
-->

---
layout: figure
clicks: 2
---

# Mixtral 換成 norm 還能用；OLMoE、Qwen3 比隨機挑還差

::figure::

<Ch3NodeLoss :at="$clicks" />

::source::

R2-E · 縱軸 held-out loss（nats，越低越好），三格刻度不同 · 凍結預訓練權重 · norm 以 fp32 計算

<!--
這頁回答：在現成的模型上，norm 能不能取代 router？答案分成兩半。

每一格是一個模型，橫軸是五個暫停點，橘線是用 norm 挑專家的 held-out loss，越低越好。藍色實線是原 router，灰色虛線是隨機挑。注意三格縱軸刻度不同。

先看 Mixtral。norm 路由全部落在 router 和隨機之間，比隨機好 1.2 到 1.6 nats，而且停得越晚越準，到 out 是 2.087。MMLU 保留了原本的 93%。這重現了 AoE 論文的結果，也確認我們的實作沒寫錯。

[click] OLMoE 完全不同。五個點全落在 12 到 13.5，不只遠高於原 router 的 2.345，還比隨機挑的 9.156 高好幾個 nats。MMLU 掉到大約 25%，就是瞎猜。

[click] Qwen3 一樣，12.3 到 15.7，MMLU 也是瞎猜水準。兩個模型合起來，norm 比隨機差 3.0 到 6.7 nats。

比隨機還差，代表 norm 不只是沒提供資訊，而是系統性地出錯。下一頁說明這個「比隨機差」為什麼不能照字面讀。

如果被問到：
norm 選的專家和原 router 選的重疊多少？最佳情況下 Mixtral 在 act 是 0.716（隨機 0.25），OLMoE 在 out 是 0.251（隨機 0.125），Qwen3 在 gate 是 0.341（隨機 0.0625）。
負載平衡？最忙專家的負載是平均的幾倍：Mixtral 1.47–1.85，OLMoE 6.61–7.56，Qwen3 11.19–15.01。OLMoE 和 Qwen3 幾乎把 token 擠到少數專家身上。
-->

---
layout: default
---

# 「比隨機差」還混著兩個因素

<div class="grid grid-cols-2 gap-12 mt-6 ch3-two">
<div>

### 權重不同

<Ch3WeightBars :width="380" />

<p>隨機組每位入選專家的權重都是 1/k。norm 組把 norm 過 softmax 當權重，第一名常拿到 0.7–0.8。所以 norm 可能輸在權重太集中，而不只是選錯專家。</p>

</div>
<div>

### 模型不只差在粒度

<p>Mixtral 和另外兩個模型在專家數、k、規模、訓練配方上同時不同。結果和「粗粒度才適合 AoE」相容，但不是單一變因的驗證。</p>

<p class="ch3-next">要知道 norm 錯在哪，得逐位專家、逐個 token 量它到底幫了多少。</p>

</div>
</div>

<style>
.ch3-two p { text-align: left; font-size: 18px; line-height: 1.5; }
.ch3-next { margin-top: 2rem !important; padding: 0.9rem 1.1rem; border-radius: 10px; background: var(--viz-band); color: var(--viz-text); }
</style>

<!--
這頁講上一個結果的兩個限制，它們決定我們能下多強的結論。

第一個是權重。隨機組每位入選專家權重都是 1/k，很平均。norm 組的權重是 norm 過 softmax，而 norm 的數值範圍大，softmax 之後很尖：Mixtral 和 Qwen3 第一名的權重達到 0.7 到 0.8。圖上 norm 那排除了第一根，其餘是示意。所以「比隨機差」混了兩件事：選錯專家，以及就算選對，權重也太集中在一位身上。我們沒有把兩者拆開。

第二個是模型差異。很自然會想說「粗粒度的 Mixtral 才適合 AoE」，但這三個模型在 k、規模、訓練配方上都不一樣，所以結果只和粒度假說相容，不能當成驗證。

這個實驗告訴我們 norm 在某些模型上會出大錯，但沒告訴我們錯在哪。右下角就是下一步：直接量每位專家對每個 token 到底幫了多少，再和 norm 比。
-->

---
layout: figure-side
figureWidth: 42%
clicks: 3
---

# 一位專家幫了多少？

<div class="ch3-u">

<p>定義成：把這位專家的輸出加進去，loss 大約會降多少。用一次反向傳播的梯度 g 就能替所有專家估計，−g 是 loss 下降的方向。</p>

<p v-click="1">它取決於兩件事：輸出有多<b>大</b>，以及方向和 −g <b>對不對</b>。norm 是專家計算的前半段，norm 大的專家輸出通常也長。</p>

<p v-click="2">但又長又偏的輸出，加進去反而讓 loss 上升。前提真正的考驗是：norm 能不能看出方向。</p>

<div v-click="3">

$$
u_{t,e} = -\langle g_t,\ E_e(x_t)\rangle = \|g_t\|\cdot\underbrace{\|E_e(x_t)\|}_{\text{大小}}\cdot\underbrace{\cos\theta_{t,e}}_{\text{方向}}
$$

</div>
</div>

<style>
.ch3-u p { text-align: left; font-size: 18px; line-height: 1.5; margin: 0 0 0.8rem; }
</style>

::figure::

<Ch3UtilityVectors :at="Math.min($clicks, 2)" />

<!--
這頁給「一位專家幫了多少」一個可以算的定義，我們叫它一階效用。

直覺：把專家 e 的輸出加進這一層，loss 大約會改變多少？反向傳播一次，拿到 loss 對這一層輸出的梯度 g，負 g 就是讓 loss 下降最快的方向。專家輸出往負 g 投影得越多，loss 降得越多。好處是一次反向傳播就能同時估出所有專家的效用，不用每位專家各重跑一次。

[click] 這個投影取決於兩件事：輸出向量有多長，以及它和負 g 的夾角。AoE 的 norm，例如 x 乘 A_e，本身就是專家計算的前半段，所以 norm 大的專家，輸出通常也長。右圖裡 norm 會選到比較長的 E₂。大小這一項，norm 幾乎是送分題。

[click] 但 E₂ 雖然長，方向卻偏離負 g，夾角超過 90 度，加進去反而讓 loss 上升；E₁ 短但方向對，是真正有幫助的那位。所以前提真正要通過的考驗是：norm 能不能看出方向對不對。右圖是示意，沒有刻度。

[click] 寫成式子：效用 u 是負 g 和專家輸出的內積，拆成梯度大小、輸出大小、夾角 cos 三項。梯度大小對同一個 token 的所有專家都一樣，不影響排序；真正要看的是後兩項。

下一頁說我們怎麼用它。
-->

---
layout: two-cols-callout
---

# 替每位專家估出效用，再和 norm 比

::left::

<div class="ch3-left">

對每個 token、每位專家，估計上一頁的效用，再看它和 norm 的關係。一次反向傳播就能拿到全部專家的估計。

對象是我們自己訓練的 17 個小模型 checkpoint（AoE、主基準 B1、凍結隨機 router F2 等），以及剛才的三個公開模型。

<p class="ch3-src">R2-H · S-scale 65,536 held-out tokens，另以互斥的 64k 算 norm 統計量 · 公開模型 16k + 16k · 2,000 次 document bootstrap · 檢核 2,048 tokens × 112 次替換</p>

</div>

::right::

<div class="ch3-check">

### 一致度檢核

<p>估計只是近似。抽一部分 token，真的把專家換掉、重跑後面的網路，看估計和真實的 loss 變化是否一致。一致度低於 0.5 的層，不下結論。</p>

<p class="muted">重跑要用 fp32：bf16 的捨入誤差和要量的效用一樣大。</p>

</div>

<style>
.ch3-left p, .ch3-check p { text-align: left; font-size: 19px; line-height: 1.5; margin: 0 0 0.9rem; }
.ch3-left p.ch3-src { font-size: 14px; line-height: 1.4; color: var(--google-muted); margin-top: 1.4rem; }
.ch3-check { padding: 1rem 1.3rem 0.4rem; border-radius: 12px; background: var(--viz-band); }
.ch3-check h3 { font-size: 22px; }
</style>

<!--
這個實驗回答：在每一個 token、每一位專家上，norm 和真正的幫助有沒有對上？

做法：對每個 token 做一次反向傳播，拿到梯度，替每位專家算出上一頁的一階效用，然後和 norm 並排比較。對象有兩類：我們自己在 S-scale 訓練的 17 個 checkpoint，包括 AoE、B1、F2 和一組等一下會講的訓練對照；以及剛才的三個公開模型。信賴區間用以文件為單位的 bootstrap。

右邊是關鍵的安全閥。一階效用只是近似，不一定準。所以在我們自己的模型上，抽 2,048 個 token，做 112 次真實的專家替換，把後面的網路整個重跑，看真實的 loss 變化和估計一不一致。一致度低於 0.5 的層，我們不對它下結論。

開發時踩到一個坑：用 bf16 重跑，捨入誤差和要量的效用一樣大，量不出東西，所以全部改 fp32。

如果被問到：為什麼另外用一份 64k 算 norm 統計量？避免同一批資料既拿來標準化又拿來評估。檢核只在第 0、5、11 層做，這點後面會變成重點。
-->

---
layout: default
clicks: 2
---

# Norm 看得出輸出多大，看不出方向對不對

norm 跟著的是大小，還是方向？

<div class="grid gap-10 mt-4" style="grid-template-columns: 330px 1fr">
<div>
<p class="tiny muted ch3-cap">與 norm 的排序相關（1 = 完全同序，0 = 無關），例：第 0 層 act</p>
<Ch3RangeBars
  :width="330" :label-width="80" :value-width="62" :row-height="44"
  :domain="[0, 1]" :ticks="[0, 0.5, 1]" :base="0"
  :rows="[
    { id: 'large', label: '大小', sub: '‖Eₑ‖', lo: 0.959, text: '0.959', tone: 'orange' },
    { id: 'right', label: '方向', sub: 'cos θ', lo: -0.001, text: '−0.001', tone: 'orange' },
  ]"
/>
<p class="small ch3-cap mt-4">只跟大小、不跟方向的層，我們叫 direction-blind。</p>
</div>
<div>
<p class="tiny muted ch3-cap" v-click="1">direction-blind 的層佔多少</p>
<Ch3RangeBars
  :at="$clicks"
  :width="500" :label-width="170" :value-width="96" :row-height="32"
  :domain="[0, 1]"
  :rows="[
    { id: 'r2d', label: 'AoE 10B', sub: 'down', lo: 10/11, text: '10/11', tone: 'orange', step: 1 },
    { id: 'r2a', label: 'AoE 10B', sub: 'act', lo: 9/11, text: '9/11', tone: 'orange', step: 1 },
    { id: 'olmoe', label: 'OLMoE', lo: 13/16, hi: 15/16, text: '13–15/16', tone: 'gray', step: 1 },
    { id: 'qwen', label: 'Qwen3', lo: 33/48, hi: 45/48, text: '33–45/48', tone: 'gray', step: 1 },
    { id: 'mixtral', label: 'Mixtral', lo: 28/32, hi: 32/32, text: '28–32/32', tone: 'gray', step: 1 },
    { id: 'b1', label: '主基準 B1', sub: 'router', lo: 7/11, text: '7/11', tone: 'blue', step: 2, gap: true },
    { id: 'f2', label: '凍結隨機', sub: 'F2', lo: 10/11, text: '10/11', tone: 'gray', step: 2 },
  ]"
/>
<p class="small ch3-cap mt-2" v-click="2">用同一把尺，表現最好的 B1 router 也多半被判為 direction-blind，所以這不足以解釋 AoE 為何落後 B1。</p>
</div>
</div>

<style>
.ch3-cap { text-align: left; margin: 0 0 0.4rem; }
</style>

<!--
這頁回答第一個問題：norm 跟著的是輸出大小，還是方向？

先看左邊一個具體例子，第 0 層、act 暫停點。norm 和專家輸出大小的排序相關是 0.959，幾乎一對一；和方向，也就是夾角 cos，相關是負 0.001，等於零。norm 很會告訴你「這位專家的輸出會很大」，但完全不知道「這個輸出方向對不對」。我們把這種層叫 direction-blind。

[click] 右邊統計 direction-blind 的層佔多少。我們的 AoE，10B tokens 訓練，在 down 暫停點 11 層中有 10 層，在 act 有 9 層；gate 暫停點結果混雜，這裡沒畫。三個公開模型也一樣：OLMoE 16 層中 13 到 15 層，Qwen3 48 層中 33 到 45 層，Mixtral 32 層中 28 到 32 層。有範圍的地方，深色是下限、淺色延伸到上限。

[click] 但要誠實補一點：用同一個指標看 B1 的 router，11 層中也有 7 層被判為 direction-blind；凍結隨機的 F2 是 10 層。B1 是表現最好的 router。所以這個指標可能太嚴格，或者「一階方向」不是好 router 必須抓的東西。這頁能說的是：norm 不帶方向資訊；不能說的是：AoE 輸給 B1 就是輸在這裡。

如果被問到：Mixtral 也幾乎全是 direction-blind，為什麼拔 router 的測試它還能用？因為 OLMoE、Qwen3 的崩潰主要來自另一個因素，兩頁後會講。
-->

---
layout: figure
---

# Norm 越大，效用並沒有越大；最後一層甚至相反

norm 排得越前面的專家，效用是否真的越高？

::figure::

<Ch3RangeBars
  mode="interval" zero :track="false"
  :width="760" :label-width="250" :value-width="140" :row-height="48"
  :domain="[-0.04, 0.01]" :ticks="[-0.04, -0.02, 0]" :tick-text="['−0.04', '−0.02', '0']"
  :rows="[
    { id: 'hold', label: '第 0–10 層', sub: '少數成立的層', lo: 0.002, hi: 0.004, text: '+0.002–0.004', tone: 'orange' },
    { id: 'r2', label: '第 11 層', sub: 'AoE 10B down', lo: -0.035, text: '−0.035', tone: 'orange' },
    { id: 'b1', label: '第 11 層', sub: '主基準 B1 router', lo: -0.024, text: '−0.024', tone: 'blue' },
  ]"
/>

<p class="small ch3-cap">校準分數：大於 0 表示分數越高的專家效用越高。第 0–10 層多數不成立。AoE 的 norm 預測效用的能力，也沒有比 B1 的 router 好。</p>

::source::

R2-H · 17 個 S-scale checkpoints · 65,536 held-out tokens · 2,000 次 document bootstrap

<style>
.ch3-cap { text-align: left; margin: 0.6rem 0 0; }
</style>

<!--
這頁回答第二個問題：就算 norm 不看方向，它的排序和效用有沒有正相關？這叫校準，calibration：分數越高的專家，效用是不是真的越高。校準分數大於零，前提成立。

第 0 到 10 層，多數層和暫停點前提不成立。就算成立的地方，分數也只有正 0.002 到 0.004，非常小。

最後一層，第 11 層，大部分模型和暫停點都是負的：AoE 10B 的 down 是負 0.035，連 B1 的 router 也是負 0.024。最後一層裡，分數越高的專家，估計的效用反而越低。

我們也直接比了 AoE 的 norm 和 B1 的 router，看誰更能預測效用，差距幾乎是零。

讀法：這都還是一階估計，而且第 0 層的一致度檢核有問題，後面會講。所以這頁是「在一階近似下沒看到前提成立的證據」，不是證明 norm 一定選錯。

下一頁回到拔 router 的謎題：為什麼 Mixtral 可以，另外兩個不行。
-->

---
layout: default
clicks: 2
---

# OLMoE、Qwen3 的 norm 被專家固定偏移主導，Mixtral 沒有

為什麼 Mixtral 換成 norm 還能用，另外兩個不行？

<div class="ch3-dec">

$$
n_{t,e} = m + \underbrace{a_e}_{\text{專家固定偏移}} + \underbrace{b_t}_{\text{token 自身}} + \underbrace{c_{t,e}}_{\text{這位專家配這個 token}}
$$

<p class="small">有些專家的 norm 天生就大，與 token 無關。偏移的變化幅度比 token 訊號大時，norm 排的是「哪位專家」，不是「哪個 token 適合誰」。</p>

</div>

<div class="grid grid-cols-2 gap-12 mt-2">
<div v-click="1">
<p class="tiny muted ch3-cap">被固定偏移主導的層（gate 暫停點）</p>
<Ch3RangeBars
  :width="400" :label-width="90" :value-width="74" :row-height="36"
  :domain="[0, 1]"
  :rows="[
    { id: 'olmoe', label: 'OLMoE', lo: 11/16, text: '11/16', tone: 'gray' },
    { id: 'qwen', label: 'Qwen3', lo: 41/48, text: '41/48', tone: 'gray' },
    { id: 'mixtral', label: 'Mixtral', lo: 1/32, hi: 3/32, text: '1–3/32', tone: 'gray' },
  ]"
/>
</div>
<div v-click="2">
<p class="tiny muted ch3-cap">減掉偏移後，和原 router 所選專家的重疊比隨機多</p>
<Ch3RangeBars
  mode="interval" :track="false"
  :width="400" :label-width="120" :value-width="110" :row-height="36"
  :domain="[0, 0.12]" :ticks="[0, 0.05, 0.1]"
  :rows="[
    { id: 'oq', label: 'OLMoE、Qwen3', lo: 0.063, hi: 0.113, text: '+0.063–0.113', tone: 'gray' },
    { id: 'mx', label: 'Mixtral', lo: 0.014, hi: 0.023, text: '+0.014–0.023', tone: 'gray' },
  ]"
/>
</div>
</div>

<p class="tiny muted ch3-cap mt-2" v-click="2">我們從頭訓練的 AoE 多數層沒有這個問題：偏移的變異只有 token 訊號的 0.08–0.15 倍</p>

<style>
.ch3-dec p { text-align: left; margin: 0; }
.ch3-dec .katex-display { margin: 0.2rem 0 0.4rem; }
</style>

<!--
這頁回答第三個問題，也解開拔 router 的謎題：為什麼 Mixtral 可以，OLMoE 和 Qwen3 不行？

把專家 e 在 token t 上的 norm 拆成四塊：整體平均 m；專家自己的固定偏移 a_e，不管看到什麼 token 都一樣；token 自身的偏移 b_t，對同一個 token 的所有專家都一樣，不影響排序；最後是 c，真正和「這位專家配這個 token」有關的部分。如果 a_e 的變化幅度比 c 大，norm 選出來的永遠是那幾位天生 norm 大的專家，它排的是專家，不是 token。

[click] 左邊：OLMoE 在 gate 暫停點 16 層有 11 層被固定偏移主導，Qwen3 是 48 層中 41 層；Mixtral 只有 1 到 3 層。這就解釋了為什麼拔 router 時 OLMoE 和 Qwen3 的負載極度集中、loss 崩掉：每次都選到同一批專家。

[click] 驗證：把每位專家的固定偏移減掉，只留 token 訊號，再看選出來的專家和原 router 重疊多少。OLMoE 和 Qwen3 比隨機多出 0.063 到 0.113，Mixtral 只多 0.014 到 0.023。也就是說 OLMoE 和 Qwen3 的 norm 裡其實藏著 token 訊號，只是被偏移蓋掉了。

最下面一行：我們自己從頭訓練的 AoE，例如 10B 的 down 暫停點，偏移的變異只有 token 訊號的 0.08 到 0.15 倍，沒有被主導；Ch4 的一些正規化配置是例外。可能的解釋是 AoE 從頭就在 norm 路由下訓練，而預訓練模型的專家從來不需要讓 norm 帶 token 訊號；這是推測，沒有直接檢驗。

如果被問到：和粒度有關嗎？可能，但三個模型差異太多，無法單獨歸因。
-->

---
layout: two-cols-callout
---

# 訓練時，norm 從哪裡學到該變大或變小？

::left::

<div class="ch3-u">

<p>AoE 沒有 router 可以訓練。norm 過 softmax 變成合併權重（combine weight），loss 對這個權重的梯度，就是 norm 收到的學習訊號。</p>

<p>右式的意思：效用高於這個 token 平均的專家，norm 被往上推；低於平均的被往下壓。</p>

<p>若這條訊號真的在教 norm 對齊效用，把它切斷，模型應該變差。</p>

</div>

::right::

<div class="ch3-grad">

$$
\frac{\partial L}{\partial n_{t,e}} = -\,w_{t,e}\,\bigl(u_{t,e}-\bar u_t\bigr)
$$

<p class="small"><b>stop-gradient</b>：前向照常用 norm 算權重，反向不讓梯度經過權重流回 norm。其他設定不變，和控制組比 held-out loss。</p>

</div>

<style>
.ch3-grad { padding: 1.2rem 1.4rem; border-radius: 12px; background: var(--viz-band); }
.ch3-grad p { text-align: left; margin: 0.6rem 0 0; }
.ch3-u p { text-align: left; font-size: 19px; line-height: 1.5; margin: 0 0 0.9rem; }
</style>

<!--
這頁回答第四個問題的前半：訓練時，norm 是怎麼學到「這位專家有沒有用」的？

AoE 沒有 router 可以訓練。norm 唯一的學習訊號，是它經過 softmax 變成合併權重之後，loss 對這個權重的梯度。右邊這條式子把那個梯度寫出來：w 是這位專家的權重，u 是它的效用，u bar 是這個 token 上所有入選專家效用的加權平均。效用高於平均的專家，梯度把它的 norm 往上推；低於平均的往下壓。所以理論上，訓練本身就在把 norm 往「有用」的方向推。

要檢驗這條訊號是不是真的有作用，做一個因果對照：stop-gradient。前向完全照常，權重還是由 norm 算出來；但反向時，梯度不准經過權重流回 norm。其他設定都不變，訓練 2.5B tokens、兩個 seed，和控制組比 held-out loss。

如果這條訊號重要，切斷它模型應該變差。
-->

---
layout: figure
---

# 切斷這條訓練訊號，loss 變差 0.108 nats

::figure::

<DotPlot
  :width="760" :label-width="220" :row-height="56"
  :domain="[3.2, 3.36]" :ticks="[3.2, 3.25, 3.3, 3.35]"
  axis-label="held-out loss（nats，越低越好）"
  :rows="[
    { id: 'ctrl', label: 'AoE 控制組', value: 3.2319, tone: 'orange' },
    { id: 'nowgrad', label: 'stop-gradient 組', value: 3.3400, tone: 'gray' },
  ]"
/>

<div class="ch3-cav">
<p class="small">0.108 nats 約是 Ch2 裡 AoE 落後 B1 差距（0.031）的 3 倍，而且沒有崩潰。這條訊號確實在做事。</p>
<p class="small muted">但它教的是什麼還不清楚：切斷它也一併切斷了流回前面各層的一段梯度；在估計可信的第 11 層，stop-gradient 組的 norm 與效用並沒有變得更不相關。</p>
</div>

<style>
.ch3-cav p { text-align: left; margin: 0.5rem 0 0; }
</style>

::source::

R2-H · 2.5B tokens × 2 seeds · S-scale

<!--
這頁回答第四個問題的後半：切斷 norm 的學習訊號會怎樣？

結果：held-out loss 從 3.2319 變成 3.3400，差 0.1081 nats，而且沒有崩潰。對照一下尺度：Ch2 裡 AoE 落後 B1 是 0.031，這裡是它的三倍多；也遠超過 0.003 nats 的 seed 雜訊門檻。所以這條梯度確實在做事。

但有兩個保留。第一，stop-gradient 切斷的不只是 norm 的學習訊號，也切斷了經由輸入 x 流回前面各層的那一段梯度，所以 0.108 不能全部歸給「norm 學不到效用」。第二，如果這條訊號真的在教 norm 對齊效用，切斷後 norm 和效用的相關應該更差。但四組都通過一致度檢核的只有第 11 層，那裡的結果是部分支持，而且 stop-gradient 組的相關反而比控制組不那麼負。所以：這條梯度重要，但它教的是什麼，還不清楚。

接下來要回頭檢查一件前面一直擱著的事：一階估計到底可不可信。
-->

---
layout: figure
clicks: 2
---

# 估計可信嗎？一致度檢核在第 0 層多半不及格

::figure::

<Ch3LayerStrip :at="$clicks" />

<p class="small ch3-cap" v-click="2">第 0 層的讀數要打折扣，中間層準不準則完全不知道。</p>

::source::

R2-H · 一階估計 vs fp32 真實替換重跑的一致度 · 虛線為門檻 0.5 · 14 個最終 checkpoint

<!--
這頁是這一章的轉折：前面所有結論都建立在一階估計上，那估計本身可信嗎？

回想一致度檢核：真的把專家換掉、用 fp32 重跑，看真實 loss 變化和估計一不一致，低於 0.5 就不信那一層。但它很貴，所以只在第 0、5、11 三層量。

先看好的：第 11 層全部通過，0.84 到 0.97；第 5 層除了 stop-gradient 組的 0.47，其餘全部通過。

[click] 但第 0 層，14 個最終 checkpoint 中有 9 個不及格，一致度只有 0.28 到 0.45。第一層的估計和真實效用只是中等相關。

[click] 更麻煩的是灰色區塊：第 1 到 4 層、第 6 到 10 層根本沒量。所以前面關於第 0 層的讀數要打折扣，中間層準不準完全不知道。

兩個問題：第一層為什麼不準？中間層到底準不準？與其猜，我們決定把每一層都真的重跑一次。
-->

---
layout: two-cols-callout
---

# 所以把每層每位專家都真的重跑一次

::left::

<div class="ch3-left">

對每個抽到的 token、每一層、每位專家：把這位專家的輸出加進該層（權重取這個 token 平均的入選權重，約 1/4），再用 fp32 把後面的網路整個重跑。

從這個 token 到文件結尾，loss 變了多少，就是這位專家的**真實效用**。後面各層照常自由挑專家，和實際推論一樣。

</div>

::right::

<div class="compact">

| 模型 | 抽樣 token 數 |
|---|---:|
| 我們的 17 個 checkpoint | 各 8,192 |
| OLMoE | 8,192 |
| Mixtral | 3,220 |
| Qwen3 | 908 |

</div>

<p class="small ch3-r">我們的模型：抽自前面同一份評測集，並包含一致度檢核用過的全部 2,048 個 token，所以能在同一批 token 上直接比對估計與真實。</p>

<p class="tiny muted ch3-r">Mixtral、Qwen3 截止前未跑完；Qwen3 略偏短文件。樣本變少，信賴區間寬約 3 倍。公開模型只做模型內比較。</p>

<style>
.ch3-r { text-align: left; margin: 0.6rem 0 0; }
.ch3-left p { text-align: left; font-size: 19px; line-height: 1.5; margin: 0 0 0.9rem; }
</style>

<!--
既然估計在早層不可信，我們就不估了，直接量真的。

對每個抽到的 token、每一層、每一位專家：把這位專家的輸出加進這一層，權重用這個 token 平均的入選權重，大約 1/4，然後用全 fp32 把後面的網路整個重跑一次，量從這個 token 到文件結尾的 loss 變化。這就是真實效用。重跑時後面各層可以自由重新挑專家，跟實際推論一樣。

右邊是樣本，這部分要交代清楚，因為它決定能比什麼。我們的 17 個 checkpoint 各 8,192 個 token，抽自前面那份 65,536 token 的評測集，大約 145 份混合來源的文件，而且刻意包含一致度檢核用過的全部 2,048 個 token，所以同一批 token 上可以直接比估計和真實。三個公開模型從各自的 held-out 文件抽：OLMoE 跑完 8,192 個。Mixtral 截止前完成 3,220 個，是 410 個切片中的 161 個，每個切片混抽 20 個跨文件的 token，接近均勻隨機。Qwen3 只完成 908 個，剩下約 4% 最慢的長文件沒跑完，所以樣本略偏短文件。

讀法：從 65,536 縮到 8,192，信賴區間大約寬 3 倍。公開模型的詞表和資料切分都不同，只能做模型內部比較，不能跨模型比數值。
-->

---
layout: figure-side
figureWidth: 46%
clicks: 1
---

# 第 0 層估不準，是因為後面各層跟著換了專家

<div class="ch3-u">

<p>一階近似假設「加一點東西，後面跟著平滑地變」。但在第 0 層加了專家輸出，後面某層的 Top-4 可能因此換人，這是跳躍，近似抓不到。</p>

<p v-click="1">把後面各層的專家選擇凍結，估計和真實幾乎完全一致：幾乎所有 checkpoint 的第 0 層與中間層都到 0.96–1.00。</p>

<p class="ch3-floor">四個例外的第 0 層真實效用小於 fp32 本身的數值誤差（約 0.0001 nats；一般效用是 0.02–0.07），量不到。</p>

</div>

<style>
.ch3-u p { text-align: left; font-size: 18px; line-height: 1.5; margin: 0 0 0.8rem; }
.ch3-u p.ch3-floor { font-size: 14px; line-height: 1.4; color: var(--google-muted); }
</style>

::figure::

<Ch3Slope :at="$clicks" :width="470" />

::source::

R2-H2 · 第 0 層一階估計與 fp32 真實效用的相關 · 17 個 S-scale checkpoints × 8,192 tokens

<!--
這頁回答：為什麼一階估計在第 0 層不準？

先講機制。一階近似假設：在這一層加一點點東西，後面的計算會跟著平滑、線性地改變。但 MoE 的每一層都在挑 Top-4。第 0 層的輸出變了一點，後面某一層的某個 token 可能就換了一位專家，這是離散的跳躍，線性近似抓不到。我們叫它下游重路由。第 0 層後面接的層最多，受影響最大。

右圖左邊是正常重跑、後面各層自由換專家時，估計和真實的相關：AoE 10B 只有 0.40，stop-gradient 組只有 0.29，和一致度檢核不及格一致。

[click] 現在把後面各層的專家選擇凍結住，只讓這一層的變化往下傳，不讓後面因此換人。相關一下子升到 0.995 和 0.96。不只這兩個，幾乎所有 checkpoint 的第 0 層和中間層都到 0.96 到 1.00。所以一階估計本身沒錯，誤差來自下游重路由；中間層的估計也可信。

例外有四個 checkpoint，它們第 0 層的真實效用太小，比 fp32 運算本身的數值誤差，約 0.0001 nats，還小。一般效用是 0.02 到 0.07 nats。量不到是精度到底了，不是模型的性質。

如果被問到：凍結下游路由是不是作弊？它不是用來評估模型，而是用來診斷近似誤差從哪來。
-->

---
layout: default
clicks: 1
---

# 真實重跑也沒看到 norm 與效用正相關

<div class="grid gap-12 mt-6" style="grid-template-columns: 250px 1fr">
<div>
<div class="num" style="font-size: 96px; font-weight: 700; line-height: 1">0</div>
<p class="small ch3-cap">個層出現 norm 與真實效用的顯著正相關</p>
<p class="tiny muted ch3-cap">我們的 17 個 checkpoint × 3 個暫停點</p>
</div>
<div>
<p class="small ch3-cap">反而很多層是負相關。但連 router 也一樣：</p>
<Ch3RangeBars
  :width="480" :label-width="150" :value-width="70" :row-height="38"
  :domain="[0, 1]"
  :rows="[
    { id: 'b1', label: '主基準 B1', sub: 'router', lo: 4/12, text: '4/12', tone: 'blue' },
    { id: 'f2', label: '凍結隨機', sub: 'F2', lo: 7/12, text: '7/12', tone: 'gray' },
  ]"
/>
<p class="tiny muted ch3-cap">負相關的層佔多少</p>
<div v-click="1" class="ch3-over">
<p class="small"><b>加過頭</b>（overshooting）：重跑時是把專家輸出「再加一份」。對本來就已入選的專家，等於權重加倍，加過頭本身就可能傷 loss，讓高分專家看起來效用為負，不論分數來自 norm 還是 router。</p>
<p class="small">在把已入選、未入選的專家分開算之前，負號不能讀成「norm 排反了」。這個檢查用已存的資料就能做。</p>
</div>
</div>
</div>

<style>
.ch3-over { margin-top: 1rem; padding: 0.8rem 1.1rem; border-radius: 10px; background: var(--viz-band); }
.ch3-over p { text-align: left; margin: 0 0 0.5rem; }
</style>

<!--
這頁看真實效用本身的讀數，以及一個還沒排除的疑慮。

左邊：我們的 17 個 checkpoint、3 個暫停點，沒有任何一層的 norm 和 fp32 真實效用呈顯著正相關。前提說「norm 大代表幫助大」，在真實效用上一層都沒看到。

反過來，很多層是負相關。但右邊要一起看：B1 的 router 12 層裡有 4 層也是負的，凍結隨機的 F2 有 7 層。連 B1 都負，代表負號可能部分來自量法本身。

[click] 我們懷疑的機制是加過頭，overshooting。真實重跑的做法是把專家輸出再加一份進去。對已經入選 Top-4 的高分專家，它的輸出本來就在裡面了，再加一份等於權重加倍，可能純粹因為加太多而傷 loss。這會讓高分專家看起來效用為負，不管分數來自 AoE 的 norm 還是 B1 的 router。檢查方法很簡單：用已經存下的陣列，把入選和未入選的專家分開算相關，不需要新算力。在做完之前，負相關不能讀成「norm 排反了」。

所以這頁的結論是「沒觀察到正相關」，不是「證明 norm 反向」。
-->

---
layout: default
---

# AoE 的兩個本質限制

<div class="grid grid-cols-2 gap-8 mt-6 ch3-lim">
<div class="ch3-card">

### 被專家固定偏移主導

<p>在預訓練的細粒度模型裡，norm 主要反映「這位專家天生多大」，與 token 無關，所以挑的是專家，不是適合這個 token 的專家。</p>

</div>
<div class="ch3-card">

### 只看大小，不看方向

<p>norm 跟著專家輸出有多大，幾乎看不出輸出方向對不對；而方向才決定加進去會不會讓 loss 下降。</p>

</div>
</div>

<p class="small ch3-cap mt-6">真實重跑也沒有一層出現 norm 與效用的正相關。這是「沒觀察到」，不是證偽。</p>

<p class="ch3-hand">架構上的補救，能繞過這兩個限制嗎？</p>

<style>
.ch3-card { padding: 1.1rem 1.4rem 0.6rem; border-radius: 12px; background: var(--viz-band); }
.ch3-card h3 { font-size: 23px; }
.ch3-lim p { text-align: left; font-size: 19px; line-height: 1.5; }
.ch3-hand { text-align: left; margin-top: 1.6rem !important; font-size: 24px; font-weight: 600; }
</style>

<!--
收束這一章。AoE 的前提是「norm 越大，專家幫得越多」。我們看到兩個本質限制。

左邊：在預訓練的細粒度模型，也就是 OLMoE 和 Qwen3 裡，norm 被專家固定偏移主導。有些專家的 norm 天生就大，所以 norm 挑的是「哪位專家」，不是「哪個 token 適合誰」。這解釋了拔 router 測試裡它們比隨機還差。我們自己從頭訓練的 AoE 多數層沒有這個問題。

右邊：norm 跟著的是輸出大小，不是方向。norm 本來就是專家計算的前半段，所以和輸出大小高度相關，但和「方向對不對」幾乎無關，而方向才決定 loss 會不會降。

一階估計在第 0 層的問題，我們用真實重跑查清楚了，是下游重路由造成的。真實重跑也沒看到任何一層的正相關，但負號還混著加過頭的疑慮。所以這些是「沒觀察到前提成立」，不是證明前提錯。

下一章：如果前提有這兩個限制，架構上的補救能不能繞過它們？例如把每位專家的分數先正規化，去掉固定偏移；或改變專家用來計算的輸入，讓被評分的東西和實際計算更一致。
-->
