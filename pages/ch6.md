---
layout: section
---

# Soft-load 多付的代價從哪裡來？

上一章把原因拆成六個假說。這一章逐一檢驗：哪些可以排除、差距出在哪幾層、怎麼修。

<RoadMap current="ch6" dark vt class="mt-10" />

<!--
這一章接著上一章的問題：Soft-load 比 Aux 更平衡，held-out loss 卻多付了大約 0.003 nats。我們把可能的原因拆成六個假說，每個假說做一組對照實驗。

每個假說都照同樣的順序講：先看已經訓練好的模型上的診斷，再看我們在訓練時做了什麼介入、和誰比，然後是結果，最後是這個實驗沒有回答的部分。

先講結論的形狀：四個假說在測試範圍內沒有獲得支持，或介入沒能修補差距；一個把差距定位到第 1 到 11 層；最後一個找到了能補回 Soft-load 退步的改法，但它和 Aux 相比還沒有分出勝負。
-->

---
layout: default
---

# 六個假說的檢驗順序

<HypothesisBoard vt focus="H2" class="mt-4" />

<div class="small mt-5 flex flex-col gap-2">
<p>先檢驗 Soft-load 是否改壞了旁邊的東西（H2、H3、H5、H6），再找差距出在哪幾層（H4），最後檢查平衡目標本身（H1）。</p>
<p>每個假說：先在已訓練的模型上診斷，再在訓練時直接介入。</p>
</div>

<!--
這一頁交代檢驗順序：H2、H3、H5、H6、H4，最後 H1。

排序的想法是由外而內。前四個問的都是「Soft-load 是不是改壞了旁邊的某個東西」：專家輸出的加權比例、共用參數上的梯度、領域分工、token 和專家的配對。接著用 H4 找出差距發生在哪幾層。最後才回到平衡目標本身的計算方式，也就是 H1。

這張板子接下來會縮成每一頁標題下方的一條，每檢驗完一個，那一格就換狀態。

再提醒一次：這一輪都是初篩，2 到 4 個 seed，「未獲支持」是在這個範圍沒看到效果，不是證偽。

先看 H2。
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
<p v-click="1">不重新訓練，直接在推論時把 T 從 0.125 掃到 8，再加完全平均：</p>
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
<p class="small mt-2">個模型都在 T = 1 時 loss 最低</p>
</div>

</div>
</div>

::source::

`R2-B4` · 推論掃描：14 ckpts · 33.2M tokens

<!--
H2 問的是：Soft-load 會改變分數的尺度，這會不會讓 combine weight，也就是 4 位被選中專家的輸出加權比例，變得太集中，一位專家說了算？

先說 combine weight 怎麼來：選出 4 位專家之後，把這 4 位的分數做 softmax，得到 4 個加起來為 1 的權重，再把 4 位專家的輸出加權相加。combine 溫度 T 是在 softmax 之前先把分數除以 T；T 大於 1 權重更平均，小於 1 更集中。

診斷：右邊是 4 位中最大的那份權重。全層平均，Soft-load 0.462，Aux 0.459，幾乎一樣；只有第 0 層的 Soft-load 略尖一點，0.413 對 0.363。這個假說最早是看到一個「Soft-load 尖很多」的數字才提出的，但核對程式碼後發現那個數字是 32 位專家的 softmax，不是實際拿來加權的 4 位。

[click] 再直接在推論時改 T，路由凍結不動，T 從 0.125 掃到 8，還有完全平均。14 個 checkpoint 全部在 T 等於 1 時最好；只改第 0 層的溫度，變化也不超過 0.007。意思是目前的加權比例已經是推論時的最佳點。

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
clicks: 2
---

# 平衡的梯度和語言模型的梯度在互相拉扯嗎？

<Ch6Strip focus="H3" :status="{ H2: 'unsupported' }" />

::figure::

<div class="grid grid-cols-[1fr_420px] gap-10 items-center w-full">
<div class="small flex flex-col gap-3">
<p>AoE 每位專家的低秩矩陣 A<sub>e</sub> 既用來算分數，也是專家計算的一部分；兩種 loss 的梯度都流進它。</p>
<p>診斷：兩股梯度幾乎垂直，平衡梯度只有語言模型梯度的 1–2%；Soft-load 的拉扯不比 Aux 大。</p>
<p v-click="1"><b>梯度投影</b>：兩者方向相反時，去掉平衡梯度裡和語言模型相反的分量。</p>
<p v-click="2"><b>對照</b>：走同一條計算路徑，只把平衡梯度縮短、不轉方向。分開計算兩股梯度本身就會改變數值，所以不拿原版當對照。</p>
</div>

<Ch6ProjSham :at="$clicks" :width="420" vt="ch6-projsham" />

</div>

::source::

`R2-B3` · 診斷 12 ckpts · 圖為示意，不按比例

<!--
H3 問的是：平衡 loss 和語言模型 loss 的梯度，會不會在同一塊參數上互相拉扯？

哪一塊參數：Ch2 講過，AoE 為了讓 32 位專家都試跑得起，把每位專家的 gate 矩陣拆成低秩的 A_e 乘 B_e。A_e 既用來算分數，也是專家實際計算的一部分，所以平衡梯度和語言模型梯度都會流到這裡。如果兩者方向相反，平衡就會拖累語言建模，而 Soft-load 可能拖得更多。

先看診斷，12 個 checkpoint：兩股梯度幾乎垂直，平均還略偏同向；平衡梯度的大小中位數只有語言模型梯度的 1 到 2%；Soft-load 的拉扯也沒有比 Aux 大。右圖是示意，為了看得出差別，把平衡梯度畫成略反向而且放大很多，實際上它非常小。

[click] 即使診斷看起來不像，我們還是直接介入。梯度投影：只在兩股梯度方向相反時，把平衡梯度裡和語言模型相反的那一段拿掉，等於把它轉到垂直方向。

[click] 對照組走完全相同的計算路徑，只把平衡梯度縮短到同樣長度，不轉方向。為什麼不直接拿原版比？因為把兩股梯度分開計算，在 bf16 下本身就會帶來大約 4.5e-3 的捨入差，比我們要找的效果還大。對照組付了同樣的代價，兩者唯一的差別就是有沒有轉方向。

下一頁看結果。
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
  axis-label="held-out loss 差（nats）"
/>
<p class="small mt-3">4 對 seed，區間跨過 0：看不到投影的效果。</p>
<p v-click="1" class="tiny muted mt-3">限制：只試了 Soft-load 一種強度、只在 A<sub>e</sub> 上投影；更上游的共享層與 Aux 都沒測</p>
</div>

<Ch6ProjSham :width="420" vt="ch6-projsham" />

</div>

::source::

`R2-B3` · AoE · 2.5B tokens · 4 paired seeds · H200

<!--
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
<p v-click="1">但在不同模型之間，分工多寡（source MI）和 loss 好壞沒有顯著相關（ρ = −0.21，p = 0.51）。</p>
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

[click] 但跨不同模型來看，source MI，也就是上一章介紹的分工指標，高低和 loss 好壞沒有顯著相關。排除一組設定失效的模型後是 ρ −0.21、p 0.51；把它算進來是 −0.44、p 0.11，也不顯著。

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
  axis-label="held-out loss 差（nats）"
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

<div class="grid grid-cols-[1fr_1fr] gap-12 items-start w-full">
<div class="small flex flex-col gap-3">
<p>診斷：在第 0、5、11 層，把一個 token 從過忙的專家換給較閒的專家，其他不變，用 fp32 重算 loss。</p>
<p><b>swap regret</b>：這樣換一次，loss 增加多少。</p>
</div>
<div class="small flex flex-col gap-4">
<p>第 5、11 層：換過去 loss 一致變差（變化量 0.013–0.031）。</p>
<p v-click="1">Soft-load 模型的 swap regret 三層都比 Aux 模型高：6 組配對裡 5 組的區間排除 0，第 0 層約 2 倍。</p>
</div>
</div>

<div v-click="1" class="w-full mt-6">把 token 推離適合的專家確實有代價，而 Soft-load 的模型付得更多。</div>

::source::

`R2-B7` · fixed-K swap · 第 0、5、11 層 · 2,048 tokens × 112 次 fp32 重跑

<!--
H6 問的是：把負載拉到完全平均，本身是不是就和「哪位專家真的適合這個 token」衝突？

診斷的做法很直接：在第 0、5、11 層，每個 token 仍然選 4 位專家、保留原本的加權比例，只把一個 token 從過忙的專家換給較閒的專家，用 fp32 重跑看 loss 怎麼變。swap regret 就是換一次的 loss 代價。

在第 5 和 11 層，這種換法系統性地傷害 loss，變化量 0.013 到 0.031。seed 42 的第 5 層有一個 0.165 的偏態極端值，那是未配對的數字，配對後只有 0.002，不要被它帶走。

[click] 配對來看，Soft-load 模型的最佳單次 swap regret 三層都比 Aux 模型高，6 組裡 5 組區間排除 0，第 0 層大約 2 倍。這和上一章「平衡本身有小幅品質代價」是一致的。

那如果平衡目標放過「低載」那一邊呢？下一頁。

如果被問到：
問：報告裡這些數字是負號？答：報告的記法是負值代表換了之後 loss 受損，這裡直接說成變差多少。
-->

---
layout: figure
clicks: 1
---

# 只罰超載，也補不回 Soft-load 的退步

<Ch6Strip focus="H6" :status="$clicks >= 1 ? { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported', H6: 'partial' } : { H2: 'unsupported', H3: 'unsupported', H5: 'unsupported' }" />

::figure::

<div class="grid grid-cols-[1fr_330px] gap-12 items-start w-full">
<div class="small flex flex-col gap-3">
<p><b>hinge</b> 版本的 Soft-load：只懲罰負載超過平均 δ 以上的專家，不管低載的專家，讓 token 可以留在適合但較忙的專家。</p>

$$\max\!\big(0,\ \hat f_i/\overline{\hat f} - 1 - \delta\big)^2$$

<p v-click="1">三種設定的 loss 都比 Aux 差，而且負載反而更不平均（CV² 0.037–0.190，對照 0.019–0.028），連「同樣平衡下比較」都做不到。</p>
</div>
<div>

<div class="compact">

| 容許超出 δ | 強度 β | held-out loss |
|---:|---:|---:|
| 0 | 1e-3 | 3.2354 |
| 0.25 | 1e-3 | 3.2351 |
| 0.25 | 1e-2 | 3.2433 |

</div>

</div>
</div>

::source::

`R2-B7` · hinge · AoE · 2.5B tokens · 2 seeds · H200

<!--
介入：如果問題是 Soft-load 連低載的專家也要拉上來，那就只罰超載。這是 hinge：只有軟負載超過平均加 δ 的部分才罰，低於平均不管。δ 是容許超出的幅度，β 是強度。

右邊三種設定的 loss 是 3.2354、3.2351、3.2433。

[click] 全部略差或明顯差於 Aux 1e-2，而且負載反而更鬆，真實負載 CV 平方 0.037 到 0.190，對照組是 0.019 到 0.028。也就是說，放掉低載那一邊，沒有在相同平衡下補回 Soft-load 的退步。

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
<p>Soft-load 在第 0 層特別平衡，那正是上一章動機裡的問題層。也許代價就來自這裡。</p>
<p><b>2×2 設計</b>：第 0 層用 Aux 或 Soft-load，第 1–11 層也各自二選一，共四種組合。格子裡第一個字母是第 0 層，第二個是第 1–11 層。</p>
<p v-click="1"><b>主效應</b>：另一半維持不變，只把這一半從 Aux 換成 Soft-load，平均下來 loss 變多少。</p>
</div>

</div>

::source::

`R2-B5` · 2×2 因子（第 0 層 × 第 1–11 層）· 固定係數

<!--
H4 問的是：Soft-load 在第 0 層把負載管得特別緊，而第 0 層正是上一章一開始的問題層。會不會差距就是因為把第 0 層管太死？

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
[click] 先看全部用 Soft-load 減全部用 Aux：0.0021，4 個 seed 的區間還跨 0；上一章用 7 對 seed 時是顯著的 0.0031，方向一致。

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

[click] 第一個偏差：軟計數加總。上一章預檢提過，m 等於 0.05 時，每個 token 的軟計數加起來平均是 4.114，不是 4。真實情況是每個 token 剛好選 4 位。所以 Soft-load 用來決定「推誰、推多大力」的超載量，也就是每位專家的軟負載減平均，和真實的 0/1 計數有系統性的偏移。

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
<p class="mb-2">對照：前向不動、只改反向（solved-implicit）。每個 token 解出讓軟計數加總剛好為 4 的門檻，用這個解的精確梯度。</p>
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
    { id: 'hs', label: 'hard-STE', sub: '− Soft-load 原版 · 4/4', value: -0.0057, lo: -0.0076, hi: -0.0038, tone: 'green' },
    { id: 'ss', label: '軟 + 精確梯度', sub: '− Soft-load 原版 · 2 seeds', value: -0.0035, tone: 'gray', step: 1 },
    { id: 'hss', label: '硬 + 精確梯度', sub: '− Soft-load 原版 · 2 seeds', value: -0.0032, tone: 'gray', step: 1 },
    { id: 'ha', label: 'hard-STE', sub: '− Aux 1e-2 · 4/4 為負', value: -0.0036, lo: -0.0073, hi: 0.0002, tone: 'green', step: 2, gap: true },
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

<div class="small w-full mt-1">hard-STE 和原版的平衡程度相同（CV² 只差 0.0005），不是靠放鬆平衡換來的。</div>

::source::

`R2-B2` · AoE rank-128 · 2.5B tokens · H200 · hard-STE 4 paired seeds（42, 1, 0, 2），精確梯度 2 seeds（42, 1）

<!--
這一頁是整條支線最重要的結果。

怎麼讀：每一列是新方法減對照的 loss 差，往左是變好。第一列，hard-STE 減原版 Soft-load：−0.0057，區間 −0.0076 到 −0.0038，4 個 seed 全部變好。而且兩者的真實負載 CV 平方幾乎相同，只差 0.0005，所以不是靠放鬆平衡換來的。對照上一章，Soft-load 比 Aux 多付 0.0031；這裡補回的幅度足以蓋過它。

[click] 只改反向的精確梯度版本呢？軟前向下 −0.0035，硬前向下 −0.0032，都只有 2 個 seed，區間跨 0，而且兩組的平衡都變鬆，CV 平方分別多 0.0049 和 0.0068。在硬前向下，改反向沒有勝過原本的斜率。所以關鍵在前向，不在反向。

[click] 再和 Aux 1e-2 比。hard-STE 是 −0.0036，4 個 seed 全部為負，分別是 −0.0033、−0.0004、−0.0058、−0.0047；但 95% 區間是 −0.0073 到 +0.0002，擦過 0。所以只能說和 Aux 大致打平、或略偏有利，不能說確定贏過 Aux。精確梯度的兩組和 Aux 幾乎沒差。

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

怎麼讀：這是上一章看過的那張絕對 loss 圖，越左越好，加上了 hard-STE。hard-STE 3.2301，Aux 1e-2 3.2337，Soft-load 3.2358，都是同一組 4 個 seed。灰色空心的完全不平衡只有 2 個 seed，而且是崩潰的。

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
<p class="small muted">最後一章：把整週的觀察、證據邊界和下一步放在一起。</p>
</div>

<!--
這一頁把 Ch5 和 Ch6 串起來，用 30 秒收尾。

我們原本想用更貼近真實負載的 Soft-load 取代 AoE 的 Aux loss，結果它雖然更平衡，held-out loss 卻反過來比 Aux 差。透過六組對照實驗，我們排除了加權比例的尺度、共用參數上的梯度拉扯、16 步視窗下的領域分工，以及只罰超載的鬆綁；再用 2 乘 2 實驗把差距定位在第 1 到 11 層的目標函數本身。最後，只把前向換成真正的 Top-4 計數和固定分母、反向沿用原本的平滑斜率，也就是 hard-STE，就能在同樣的平衡程度下穩定補回 Soft-load 的全部退步，−0.0057；把 loss 拉到和 Aux 1e-2 相近、但還無法判定優劣的水準，−0.0036、4 個 seed 未定案；同時換到更緊的第 0 層平衡。

再提醒一次：這一輪都是初篩，「未獲支持」不等於證偽。

最後一章，把整週的方法論觀察、證據邊界和下週優先順序整理在一起。
-->
