---
layout: default
---

# Sparse MoE：每個 token 只用少數幾位專家

<div class="ch0-def">
  <p>一般 Transformer 每層有一個大 FFN。MoE 把它拆成很多個小 FFN，每個小 FFN 叫一位<b>專家</b>。</p>
  <p>我們每層有 32 位專家，每個 token 每層只用其中 4 位：參數很多，但每個 token 花的算力少。</p>
  <p>替每個 token 決定交給哪 4 位專家的小元件，叫做 <b>router</b>。</p>
</div>

<div class="ch0-fig">
  <MoeBlock dataflow-only bare :width="852" />
</div>

<style>
.ch0-def {
  margin-top: 1.2rem;
  font-size: 19px;
  line-height: 1.5;
}
.ch0-def p {
  margin: 0 0 0.45rem;
}
/* Crop the empty bands above and below the forward dataflow */
.ch0-fig {
  height: 176px;
  margin-top: 2.4rem;
  overflow: hidden;
}
.ch0-fig :deep(svg) {
  margin-top: -92px;
}
</style>

<!--
這一頁先給一個白話定義，後面整場都會用到。

一般的 Transformer，每一層有一個大的 FFN。Mixture of Experts，MoE，就是把這個大 FFN 拆成很多個小 FFN，每一個叫做一位專家。

Sparse 的意思是：每個 token 在每一層只叫其中少數幾位來算。我們的設定是 32 位專家選 4 位。這樣模型的總參數可以很多，但每個 token 實際花的算力只跟 4 位專家有關。

下面這張圖從左到右：token 進來，router 替 32 位專家各打一個分數，挑分數最高的 4 位，也就是那 4 格藍色；這 4 位各算一份輸出，再加上每個 token 都會經過的共享專家，最後加總成這一層的輸出。

決定交給哪 4 位的那個小元件，就叫 router。今天整場都在討論這個小元件。下一頁是今天要回答的三個問題。
-->

---
layout: three-cards
cardNumbers: ['1', '2', '3']
cardColors: ['blue', 'blue', 'blue']
---

# 三個問題

::card1::

### 學一個 router 到底值多少？

router 只是一層很小的線性層。換成不學習的分派方式，例如隨機分派或按詞固定分派，模型會差多少？

::card2::

### 能不能拿掉 router，讓專家自己決定？

Autonomy-of-Experts（AoE）讓每位專家先算一小段，算出的向量越長，就越有資格處理這個 token。向量長，真的代表幫得上忙嗎？

::card3::

### 更直接的平衡目標，為什麼讓模型變差？

訓練時要讓 token 平均分給各位專家。我們換上一個更直接量測分配的目標，分配確實更平均，預測卻變差了。原因在哪？

<style>
/* Cards hug their question and share one top line; the row sits centred under the title */
.slidev-layout.three-cards :deep(.google-card-grid) {
  flex: none;
  margin-block: auto;
  padding-bottom: 0;
}
.slidev-layout.three-cards :deep(.google-card) {
  justify-content: flex-start;
}
.slidev-layout.three-cards :deep(.google-card h3) {
  font-size: 22px;
  line-height: 1.3;
  margin-bottom: 0.7rem;
}
.slidev-layout.three-cards :deep(.google-card p) {
  font-size: 18px;
}
</style>

<!--
這一頁講清楚，今天整場在回答哪三個問題。

第一題：router 在模型裡只是很小的一層線性層。那如果根本不學它，例如隨機分派，或者每個詞永遠送去同一組專家，模型會差多少？這個問題幫我們建立一個比較用的座標，是 Ch2 的內容。

第二題：有一篇叫 Autonomy-of-Experts 的論文，簡稱 AoE，主張乾脆不要 router。每位專家先算一小段，看自己算出來的向量有多長，長的就自己舉手。我們先檢驗「向量長就代表幫得上忙」這個前提，再試三種補救，是 Ch3 和 Ch4。

第三題：訓練 MoE 時，要額外加一個目標讓 token 平均分給各位專家。我們在 AoE 上換了一個更直接量測分配的目標，分配確實更平均了，可是預測品質反而比傳統做法差。為什麼？這是 Ch5 和 Ch6 的機制拆解。

後面各章會用「第一題、第二題、第三題」回指這三張卡。下一頁看整場路線，並先給結論預告。
-->

---
layout: default
clicks: 4
---

# 整場路線與結論預告

<div class="route">
  <RoadMap :at="$clicks" vt />
  <div class="preview">
    <div v-click="1" class="row"><span class="q">第 1 題</span><p>學出來的 router 明顯勝過不學習的分派，而且這個差距遠大於幾個好 router 彼此之間的差距。</p></div>
    <div v-click="2" class="row"><span class="q">第 2 題</span><p>算力相同時，讓專家自己決定的做法追不上學出來的 router。專家算出的向量長度主要反映輸出有多大，而不是方向對不對；三種補救都沒有補回差距。</p></div>
    <div v-click="3" class="row"><span class="q">第 3 題</span><p>變差主要來自新目標在前向計算時用的近似計數。改用精確的硬計數，在 4 個 seed 的初步篩選中補回了這段退步；它是否勝過傳統做法，還要等 8 個 seed 確認。</p></div>
  </div>
  <p class="tiny muted">所有結論只限於我們的小規模模型（總參數約 6 億），不外推到大模型。</p>
</div>

<style>
.route {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
  margin-top: 1.2rem;
}
.preview .row {
  display: grid;
  grid-template-columns: 4.6rem 1fr;
  column-gap: 1rem;
  padding: 0.5rem 0;
  border-top: 1px solid var(--google-border);
}
.preview .q {
  color: var(--google-muted);
  font-size: 17px;
  font-weight: 600;
  line-height: 1.45;
}
.preview p {
  margin: 0;
  font-size: 17px;
  line-height: 1.45;
}
</style>

<!--
這一頁是整場地圖。我一段一段打開，同時先講每段的結論預告。預告刻意說得保守，因為今天所有數字都只在我們的小模型上成立，不外推到大尺度 MoE。

第一段是共同語言：MoE 一層有哪些設計選擇、平衡怎麼量、我們的主基準，以及兩個方法要差多少才算真的不同。

[click] 第二段回答第一題。預告：學出來的 router 明顯贏過不學習的對照組，而且這個差距遠大於幾個好 router 彼此之間的差距。

[click] 第三段回答第二題，分兩章。預告：在算力對齊的條件下，讓專家自己決定的 AoE 沒有追上線性 router；機制檢驗也指出，專家算出的向量長度主要反映輸出有多大，而不是方向對不對。三種架構補救都沒有把差距補起來。

[click] 第四段回答第三題，也是兩章。預告：新平衡目標的退步，主要指向它前向計算時用的近似計數；把前向換成精確的硬計數，在 4 個 seed 的篩選裡可以把這段退步補回來。但它跟傳統做法比到底誰好，目前還沒定案，要等 8 個 seed 確認。

[click] 最後一段收尾：三個不限於 MoE 的方法論觀察、哪些結論已成立哪些還沒有，以及下週優先做什麼。

下一頁，從第一段的共同語言開始。
-->
