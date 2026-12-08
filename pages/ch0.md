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

決定交給哪 4 位的那個小元件，就叫 router。今天整場都在討論這個小元件。下一頁是整體路線和今天要回答的三個問題。
-->

---
layout: default
clicks: 4
---

# 整體路線

<div class="route">
  <RoadMap :at="$clicks" vt />
  <div class="preview">
    <div v-click="1" class="row"><span class="q">Ch. 2</span><div><b>給各種 routing 方式建立 Baseline</b><p>DeepSeek-V3、Switch / GShard、DeepSeek-V4、Hash Routing、Frozen Random Router、Online K-means、Default MoE、ReMoE、Expert Choice、Top-p Routing、Null Experts、ERC，以及 AdamW router</p></div></div>
    <div v-click="2" class="row"><span class="q">Ch. 3</span><div><b>Autonomy of Experts &amp; Union of Experts</b><p>讓 Expert 自己決定要處理什麼</p></div></div>
    <div v-click="3" class="row"><span class="q">Ch. 4</span><div><b>Load Balancing</b><p>讓 Token 更平均地分給每位 Expert，模型卻變差了</p></div></div>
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
  grid-template-columns: 5.6rem 1fr;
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
.preview b {
  font-size: 18px;
}
.preview p {
  margin: 0.1rem 0 0;
  font-size: 17px;
  line-height: 1.45;
}
</style>

<!--
這一頁是整場地圖，同時交代今天要回答的三個問題。我一段一段打開，同時先講每段的結論預告。預告刻意說得保守，因為今天所有數字都只在我們的小模型上成立，不外推到大尺度 MoE。

第一段是共同語言：MoE 一層有哪些設計選擇、平衡怎麼量、我們的主基準，以及兩個方法要差多少才算真的不同。

[click] 第二段是 Ch. 2。預告：學出來的 router 明顯贏過不學習的對照組，而且這個差距遠大於幾個好 router 彼此之間的差距。

[click] 第三段是 Ch. 3。預告：在算力對齊的條件下，讓專家自己決定的 AoE 沒有追上線性 router；機制檢驗也指出，專家算出的向量長度主要反映輸出有多大，而不是方向對不對。三種架構補救都沒有把差距補起來。

[click] 第四段是 Ch. 4。預告：新平衡目標的退步，主要指向它前向計算時用的近似計數；把前向換成精確的硬計數，在 4 個 seed 的篩選裡可以把這段退步補回來。但它跟傳統做法比到底誰好，目前還沒定案，要等 8 個 seed 確認。

[click] 最後一段收尾：三個不限於 MoE 的方法論觀察、哪些結論已成立哪些還沒有，以及下週優先做什麼。

下一頁，從第一段的共同語言開始。
-->
