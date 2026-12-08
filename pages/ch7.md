---
layout: section
---

# 已知、未知與下一步

這一週換到別的題目也用得上的三個教訓；哪些結論站得住、哪些還在等；下週先做什麼。

<div class="mt-10">
  <RoadMap current="ch7" dark vt />
</div>

<!--
最後一章收尾。三件事：第一，這一週學到、不限於 MoE 的三個方法論觀察；第二，今天的結論各自有多硬，哪些已經站得住、哪些只是初步篩選、哪些還在等；第三，下週按優先順序要做什麼。
-->

---
layout: default
clicks: 2
---

# 三個不限於 MoE 的方法論觀察

<div class="obs">
  <div class="claim">量得準的指標，拿來當訓練目標不一定好</div>
  <div class="ev">例：Soft-load 平衡目標。拿來量負載非常準，和真實負載的相關 0.938；拿來當訓練目標，卻輸給改用精確硬計數的版本（hard-STE）。</div>
  <div v-click="1" class="claim">把大小和方向拆開看</div>
  <div v-click="1" class="ev">例：一階效用分析。AoE 用來選專家的向量長度，幾乎完全預測專家輸出有多大（第 0 層相關 0.959），卻完全不預測輸出方向對不對（相關 −0.001）。</div>
  <div v-click="2" class="claim">先校準量尺和對照組，再比較方法</div>
  <div v-click="2" class="ev">例：開場的量尺校準。用下游 bpb 時，router 之間的差距被 seed 雜訊蓋過（F ≈ 0.6）；換成 held-out loss 才看得見（F ≈ 200）。</div>
</div>

<p class="tiny muted src">R2-B · R2-B2 · R2-H · Stage 1 評測校準</p>

<style>
.obs {
  display: grid;
  grid-template-columns: 15rem 1fr;
  column-gap: 2rem;
  margin-top: 1.4rem;
}
.obs .claim,
.obs .ev {
  padding: 0.95rem 0;
  border-top: 1px solid var(--google-border);
}
.obs .claim {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.35;
}
.obs .ev {
  font-size: 17px;
  line-height: 1.5;
}
.src {
  margin-top: 0.6rem;
}
</style>

<!--
這頁回答：這一週有哪些教訓，換到別的研究方向也用得上。每個教訓我都指回一個今天看過的例子。

第一個：量得準的指標，拿來當訓練目標不一定好。Ch5 的 Soft-load，拿來「量」負載非常準，跟真實的硬負載相關 0.938；可是拿來「訓練」，反而輸給只把前向換成硬計數的 hard-STE。類似的事不只發生一次：Ch2 裡，替代路線的 oracle gap 在較差的模型上反而比較小；Ch6 裡，把專家和資料來源的對應關係拉高一倍，loss 卻變差。一個量得準的東西，被拿去優化時不一定朝你要的方向推。

[click] 第二個：把大小和方向拆開。AoE 的前提是向量長代表幫助大。但一個專家的貢獻等於輸出大小乘上方向對不對。Ch3 的一階效用分析發現，向量長度很能預測大小，在第 0 層相關 0.959，卻幾乎不能預測方向，相關 −0.001。這跟 Seen Through Geometry 裡「要把 scale 和 rotation 拆開」是同一類幾何陷阱。

[click] 第三個：量尺和對照組要先校準。最清楚的例子是 Ch1：用下游 bpb，router 之間的差距被 seed 雜訊蓋過；換成 held-out loss 才看得見。其他例子：Ch3 沒有隨機路由當對照，就看不出 OLMoE 和 Qwen3 拔掉 router 後比隨機還差；沒有一致度檢核，會誤信早層的一階估計；Ch6 沒有共用對照組，很多效果無法歸因。

下一頁把所有結論按證據強度分層。
-->

---
layout: default
clicks: 2
---

# 結論各自有多硬

全部限小模型（S-scale）；沒觀察到優勢不等於證偽

<div class="tiers">
  <div class="tier t1">
    <div class="th">已成立</div>
    <ul>
      <li>主基準 B1 比凍結隨機 router 好 0.030 nats，是門檻的 10 倍。</li>
      <li>算力對齊時，AoE 落後 B1 0.034–0.044 nats。</li>
      <li>Soft-load 比 Aux loss 差 0.0031 nats，7 組配對 seed。</li>
    </ul>
  </div>
  <div v-click="1" class="tier t2">
    <div class="th">初步篩選（2–4 seeds）</div>
    <ul>
      <li>hard-STE 補回 Soft-load 的退步 0.0057 nats，4 個 seed 都一致。</li>
      <li>六個假說的對照實驗多數只試一種強度。</li>
      <li>分數正規化的大網格只跑 1 個 seed。</li>
    </ul>
  </div>
  <div v-click="2" class="tier t3">
    <div class="th">待補</div>
    <ul>
      <li>hard-STE 是否勝過 Aux loss：差 −0.0036 nats，95% CI 上界 +0.0002，還碰到 0。</li>
      <li>hard-STE 的兩個改動，哪一個在起作用。</li>
      <li>fp32 重跑的負相關是否來自過量加權。</li>
    </ul>
  </div>
</div>

<p class="tiny muted src">X1 · R2 等算力重跑 · R2-BC · R2-B2–B7 · R2-N · R2-H2</p>

<style>
.tiers {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.4rem;
  margin-top: 1.2rem;
}
.tier {
  padding-top: 0.8rem;
  border-top: 5px solid var(--viz-ink);
}
.tier.t2 {
  border-top: 5px dashed var(--viz-gray);
}
.tier.t3 {
  border-top: 5px dotted var(--viz-faint);
}
.tier .th {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 0.3rem;
}
.tier ul {
  margin: 0;
  padding-left: 1.1em;
  font-size: 17px;
  line-height: 1.45;
}
.tier li {
  margin-block: 0.5rem;
}
.src {
  margin-top: 0.8rem;
}
</style>

<!--
這頁回答：今天講的結論，各自有多硬。先講整體邊界：所有結論只在我們的小模型上成立；Stage 1 是內部座標系，不是對外發表等級的橫評；某方法在這裡沒觀察到優勢，不代表原論文被證偽。

第一層，已經成立的。學習 router 明顯贏過非學習對照：B1 比凍結隨機 router 好 0.030 nats，z 等於 20，是 0.003 門檻的 10 倍。AoE 在兩種算力對齊方式下都落後 B1 0.034 到 0.044。Soft-load 比 Aux loss 差這件事，在 7 組配對 seed 上 95% CI 是 +0.0013 到 +0.0049，不含 0。

[click] 第二層，初步篩選。Ch6 的六組對照實驗是趕 deadline 的篩選，2 到 4 個 seed，多數只試一個強度。其中 hard-STE 補回 Soft-load 退步，CI 是 −0.0076 到 −0.0038，4 個 seed 全部一致，是這一層最硬的；但它仍只有 4 個 seed。另外 Ch4 分數正規化的 60 格網格是單 seed，UoE 的 10B 各組 Aux 係數也不完全一樣，讀那些比較時要打折。

[click] 第三層，還在等的。hard-STE 跟 Aux loss 比，4 個 seed 都偏向 hard-STE，但 CI 上界是 +0.0002，碰到 0，所以目前只能說大致打平或略偏有利，不能說贏。hard-STE 同時改了兩件事，精確的硬計數和固定的平均負載分母，哪一件在起作用還沒拆。Ch3 fp32 重跑看到的負相關，在把已選和未選專家分開算之前，不應解讀成向量長度的排序是反的。

下一頁是針對第三層的下週計畫。

如果被問到：
為什麼 hard-STE 對 Soft-load 算篩選級，不算成立？因為它只有 4 個 seed、單一強度，而且是同一輪篩選裡挑出來的候選，有選擇偏誤的風險；8-seed 補跑同時會給出新鮮的 4 個 seed。
-->

---
layout: figure-side
figureWidth: 40%
---

# 下週先做什麼

<ol class="next">
  <li>補跑 5 組，約 2 小時，讓 hard-STE 對 Aux loss 有 8 組配對 seed，其中 4 組是新的，排除挑選偏誤。</li>
  <li>不用重訓：用已存的資料，把 fp32 重跑分成已選與未選的專家，檢查負相關是否來自過量加權。</li>
  <li>延伸：拆開 hard-STE 的兩個改動並跑 10B；把 hard-STE 搬到 B1 的 sigmoid router，看它是否只對 AoE 有用。</li>
</ol>

::figure::

<Ch7CiWidth :width="340" />

<p class="small muted mt-4">hard-STE 減 Aux loss 的 95% CI 半寬</p>

::source::

R2-B2 · R2-BC · R2-H2 · R2-B8

<style>
.next {
  margin-top: 1rem;
  padding-left: 1.2em;
  font-size: 18px;
  line-height: 1.5;
}
.next li {
  margin-bottom: 0.9rem;
}
</style>

<!--
這頁回答：下週先做什麼。順序就是優先順序。

第一優先，把 hard-STE 對 Aux loss 定案。只要再跑 5 個 run，大約 2 小時：hard-STE 補 seed 3 到 6，共用對照組的 Aux 補 seed 3，其餘 seed 4、5、6 直接沿用。這樣同時得到兩樣東西：一組沒有選擇偏誤的新鮮 4 seeds，以及完整的 8-seed 配對。右邊是預期效果：95% CI 的半寬從現在的正負 0.0037，預期縮到正負 0.0020。這是預期值，最後的中心會落在哪裡，要跑完才知道；同時也會檢查 basic_skills 4/4 落後是不是雜訊。

第二，零算力收尾 fp32 重跑：用已經存好的陣列，把已選和未選的專家分開算，確認負相關是不是對已選專家過量加權造成的。

第三，兩條延伸。如果 8 seeds 確認 hard-STE 正向，就拆開「精確硬計數」和「固定分母」各自的貢獻，並在 10B 上看中期第 0 層是否穩定；另外已經立項的下一組實驗，會把 hard-STE 搬到 B1 的 sigmoid router 上，跟 Aux loss 和 bias 平衡比，看它是不是只對 AoE 有用。

以上就是全部內容。
-->

---
layout: end
---

# 討論

<!--
用 30 秒收個尾。

這一週我們在小模型上做了三件事。第一，建立座標系：學一個 router 明顯值得，B1 比凍結隨機 router 好 0.03 nats，而好的 router 彼此只差 0.003 左右。第二，檢驗拿掉 router 的 AoE：算力對齊時它追不上線性 router，原因指向向量長度只反映輸出大小、看不到方向，三種架構補救也沒有補起來。第三，追查為什麼更準的 Soft-load 反而輸給 Aux loss：六組實驗把原因收斂到前向的近似計數，換成硬計數的 hard-STE 在 4 個 seed 裡補回了退步，但它是否贏過 Aux loss，要等下週 8 個 seed。

歡迎提問，也歡迎指出我們的量尺或對照組還有哪裡沒校準好。
-->
