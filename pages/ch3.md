---
layout: section
---

# Autonomy of Experts /<br>Union of Experts

<div class="mt-8">
  <RoadMap current="ch3" dark vt />
</div>

<!--
這一章回答一個問題：把 router 拿掉，讓專家自己決定，可行嗎？

上一章最後，AoE 是 14 種方法裡唯一沒有 router 的，loss 和完全不學的 router 一樣差，第 0 層還崩潰。這一章先看它怎麼運作，再排除崩潰和算力兩個最直接的解釋，然後檢驗它賴以運作的前提：norm 越大，專家是不是真的幫得越多。Ch2 提過的對齊 loss（R1）和後面會出現的 UoE，也建立在同一個前提上。

前提的檢驗用三個實驗：先在現成的大模型上做最便宜的測試；再逐位專家、逐個 token 拆解 norm 和「幫助」的關係；最後用真實重跑檢查那個拆解可不可信。檢驗完前提，再看從架構上動手能不能把差距補回來：三個修法，其中一個是 AoE 作者自己的後續作品 UoE。

下一頁先看 AoE 怎麼運作。
-->

---
clicks: 3
---

# AoE：拿掉 router，讓專家自己出價

<p class="ch2-aoe-mot">排行榜上，AoE 和不訓練的 router 一樣差，第 0 層還崩潰。它是 Stage 2 的起點，先看它怎麼運作。</p>

<SwigluExpert node="gate" :low-rank="false" vt="swiglu" :width="660" class="ch2-aoe-fig" />

<div class="ch2-aoe-steps">
  <p v-click="1">每個 token 進來，32 位專家都先算一小段，停在<b>暫停點</b>（pause node）。</p>
  <p v-click="2">算到一半的向量有多長，也就是它的 <b>norm</b>，就是這位專家的出價。</p>
  <p v-click="3">出價最高的 4 位入選，把剩下的計算做完；其餘 28 位的半成品丟掉。</p>
</div>

<style>
.ch2-aoe-mot { font-size: 18px; line-height: 1.45; margin: 0.2rem 0 0.4rem; }
.ch2-aoe-fig { margin: 0 auto; }
.ch2-aoe-steps { font-size: 18px; line-height: 1.4; }
.ch2-aoe-steps p { margin: 0 0 0.35rem; }
</style>

<!--
這一頁回答：AoE，Autonomy-of-Experts，到底怎麼運作。

動機先講：排行榜上 AoE 和完全不訓練的 router 一樣差，第 0 層還崩潰了。它是 14 種裡唯一完全沒有 router 的方法，所以我們想知道它為什麼落後，這就是 Stage 2 的起點。

圖是一位專家。每位專家是一個 SwiGLU 小網路：輸入 x 分兩支，上面是閘門分支，下面是值分支，相乘之後再投影回去。

[click] AoE 的做法：拿掉 router。每個 token 進來，32 位專家都先算一小段，停在一個位置，我們叫它暫停點，圖上那條虛線。虛線左邊上色的部分 32 位都要算，右邊只有入選的要算。

[click] 算到一半的那個向量有多長，也就是它的 L2 norm，就是這位專家的出價。背後的假設是：這位專家對這個 token 反應越強，它就越能幫上忙。

[click] 出價最高的 4 位入選，把剩下的計算做完；其餘 28 位算到一半的東西就丟掉。所以 router 不見了，但多了一筆試跑的成本。這張圖這裡先停在閘門投影之後，是概念示意；下一頁看原論文實際把暫停點放在哪，以及為什麼。

這張專家圖後面會一直用。
-->

---
clicks: 1
---

# 讓 32 位專家都試跑，代價是什麼？

<SwigluExpert node="down" vt="swiglu" show-cost :width="660" class="ch2-aoe-fig" />

<div class="ch2-aoe-steps">
  <p>32 位都試跑一整段閘門投影太貴。原論文把閘門矩陣拆成兩個小矩陣 Aₑ·Bₑ（低秩分解，秩 r = 128），暫停點移到最前面：只要先算 xAₑ 就能出價。</p>
  <p v-click="1">代價是和主基準對不齊：每個 token 多花 9.7% 的 FLOPs，總參數卻少 15%。在 32 選 4 的設定下，要兩者同時對齊，得把秩降到 1。所以 AoE 和主基準從一開始就不是同條件比較。</p>
</div>

<style>
.ch2-aoe-fig { margin: 0.4rem auto 0.4rem; }
.ch2-aoe-steps { font-size: 18px; line-height: 1.45; }
.ch2-aoe-steps p { margin: 0 0 0.4rem; }
</style>

<!--
這一頁回答：讓 32 位專家都試跑一段，要付多少代價，原論文怎麼壓低它。

如果暫停點放在完整的閘門投影之後，32 位專家每個 token 都要做一次 768 乘 512 的矩陣乘法，太貴。原論文的作法是把閘門矩陣拆成兩個小矩陣相乘，Aₑ 從 768 降到 128，Bₑ 再從 128 升到 512，這叫低秩分解，r = 128 是中間的秩。暫停點移到最前面，只要先算 x 乘 Aₑ 這一小段，就用它的長度出價。右下角是每位專家先付的計算比例。

[click] 這帶來一個結構上的代價：在 32 位專家選 4 位的設定下，要讓總參數和每個 token 的 FLOPs 同時跟主基準一樣，數學上需要 r = 1。r = 128 的結果是每個 token 多花 9.7% FLOPs，總參數卻少了 15%。所以 AoE 和主基準本來就不是同條件比較，後面會用兩種方式把算力拉平再比。

下一頁先看我們實際跑出來的結果。
-->

---
clicks: 1
---

# 15 組 AoE，12 組在第 0 層崩潰

<Ch3CollapseGrid :focus="$clicks >= 1 ? 'aux' : undefined" :width="820" class="ch3-cg" />

<p class="small muted ch3-cg-key">紅格的數字：第 0 層在第幾步開始崩潰（全程 4,768 步）。崩潰的定義：評測時最忙的專家負載達平均的 4 倍以上（MaxVio ≥ 3），或只剩 8 位以下專家在用。</p>

<p class="ch3-cg-take" :class="{ 'is-hidden': $clicks < 1 }">bias 的 9 組崩了 8 組；Aux loss 的 3 組全部沒崩。</p>

<p class="tiny muted">列：出價用的暫停點 · 欄：平衡方式 · 15 組都用原始 norm 出價 · 2.5B tokens · 秩 128 · 各一個 seed</p>

<style>
.ch3-cg { margin: 1rem auto 0.2rem; }
.ch3-cg-key { margin: 0 0 0.6rem; }
.ch3-cg-take { font-size: 20px; margin: 0 0 0.6rem; transition: opacity var(--dur-step) var(--ease-standard); }
.ch3-cg-take.is-hidden { opacity: 0; }
</style>

<!--
這一頁先把我們實際跑出來的結果攤開：AoE 的崩潰不是偶發的。

這張格子是 15 組 2.5B tokens 的訓練，全部用原始 norm 出價，不做任何正規化。直的三列是暫停點：down 就是原論文、也是我們 Stage 1 用的 ‖xAₑ‖；gate 和 act 停得更後面，32 位專家要多算一段，後面講暫停點那頁會細講。橫的五欄是平衡方式：完全不平衡；Stage 1 原版，把 bias 加在 softmax 之後；把 bias 改加在 norm 上，也就是原論文 Algorithm 2 的位置，兩種調整速度；最後是原論文的 Aux loss，係數 0.01。

紅格裡的數字是第 0 層開始崩潰的步數。崩潰的定義寫在圖下：評測模式下 MaxVio 到 3 以上，也就是最忙的專家負載是平均的 4 倍以上，或只用到 8 位以下的專家。欄位上的「每步 1e-3」是 bias 每一步調整的幅度，Aux loss 的 1e-2 是它在總 loss 裡的係數。15 組裡 12 組崩潰，而且三個暫停點都有，所以換一個暫停點救不了。

順帶一提，有幾格除了第 0 層，其他層更早就崩了，例如 down 不平衡那格第 11 層在第 230 步就出問題。這頁只標第 0 層，因為每個崩潰的組都包含第 0 層。

[click] 看平衡方式這個方向：bias 的 9 組裡崩了 8 組，唯一沒崩的是 act 加上調得比較快的 bias；Aux loss 在三個暫停點都沒崩。

秩也有影響：同樣原版設定，秩 64 在 2.5B 內沒崩，秩 128 約第 2,650 步，秩 256 約第 1,640 步就崩。10B 的兩個 seed 分別在第 2,750 和 2,870 步左右崩潰。

這些都是單一 seed，所以崩潰的步數不要細比，但「bias 擋不住、Aux 擋得住」這個方向在 15 組裡很一致。

下一頁先看整個模型的架構，bias 在哪裡。
-->

---

# AoE 的模型架構：每位專家前面都有一個 bias

<AoeArch :width="840" class="ch3-aa" />

<p class="tiny muted">S-scale · 每層 32 位路由專家 + 1 位共享專家，每個 token 選 4 位</p>

<style>
.ch3-aa { margin: 1.4rem auto 0.8rem; }
</style>

<!--
這一頁先看整個模型長什麼樣子，由左到右就是一個 token 走過一層的路徑。

左邊是 Attention，加上殘差連接，這部分和一般 Transformer 一樣，今天不展開。重點在右邊的 MoE 層：每層 32 位路由專家，圖上只畫了 1 到 4 號和 31、32 號，中間省略。

AoE 沒有 router。每位專家自己先算 xAₑ，取它的長度當出價，就是每一列最前面那個方塊。出價後面那個藍色圓圈是這位專家自己的 bias：每位專家各有一個，Top-4 比的是出價加上 bias。

通過 Top-4 的 4 位專家（橘色）把剩下的計算做完，其他專家的半成品丟掉。最下面的共享專家每個 token 都走，不參與選擇。最後用 softmax(n) 加權合併，再加上殘差，送到下一層。這樣的區塊疊 12 層。

下一頁把其中一層的 routing 放大，看 bias 和出價實際上怎麼互動。
-->

---
clicks: 2
---

# AoE 的 routing：norm 出價，bias 只管選誰

<AoeRoute :phase="['norm', 'bias', 'combine'][$clicks]" vt="aoe-route" :width="820" class="ch3-ar" />

<div class="ch3-ar-text">
  <p v-if="$clicks === 0">32 位專家各算 xAₑ，向量長度就是出價。長條是一個 token 收到的 32 個出價。</p>
  <p v-if="$clicks === 1">選專家時比的是 norm + bias（橫線）。被選太多的專家，bias 每步調低 0.001；bias 只改選擇，不產生梯度。</p>
  <p v-if="$clicks === 2">入選的 4 位用 softmax(n) 加權，不含 bias。loss 對權重的梯度 ∂L/∂n，是 norm 唯一的學習訊號。</p>
</div>

<style>
.ch3-ar { margin: 0.2rem auto 0; }
.ch3-ar-text { font-size: 19px; line-height: 1.5; min-height: 3em; margin-top: 0.4rem; }
.ch3-ar-text p { margin: 0; }
</style>

<!--
這一頁把 AoE 的一層打開，Attention 之前的部分都省略，只看 routing。上面一條是整層的流程，下面是一個 token 在這一層的實際長相。

第一步：每位專家先算 xAₑ，把這個向量的長度，也就是 norm，當作出價。下面 32 根長條就是一個 token 收到的 32 個出價。數值是示意。

[click] 第二步：加上 bias 再選 Top-4。每根長條上的橫線就是 norm 加 bias，Top-4 比的是橫線，不是長條。bias 怎麼來？看下面一排：這個 batch 裡每位專家分到多少 token。被選太多的專家，bias 每步調低 0.001，被選太少的調高 0.001，這就是 `B1` 用的不經過 loss 的平衡。重點是 bias 只改「選誰」，它不是 loss 的一部分，不產生任何梯度。

這裡畫的是 bias 加在 norm 上，原論文的位置。Stage 1 原版是加在 softmax 之後，前面那張 15 組的格子兩種都試過，一樣崩。

[click] 第三步：入選的 4 位算完，用 softmax(n) 加權合併，這裡用的是 norm，不含 bias。AoE 沒有 router，所以 norm 唯一的學習訊號，就是 loss 對這個權重的梯度，上面那條虛線。後面講 norm 從哪裡學到該變大或變小時，會把這個梯度的式子寫出來。

記住兩條線：bias 只作用在選擇上；梯度只作用在 norm 上。下一頁看這兩條線在第 0 層怎麼一起出事。
-->

---
clicks: 3
---

# 第 0 層的崩潰：norm 越長越大，bias 追不上

<AoeRoute :phase="['healthy', 'lead', 'runaway', 'aux'][$clicks]" vt="aoe-route" :width="820" class="ch3-ar" />

<div class="ch3-ar-text">
  <p v-if="$clicks === 0">第 1,900 步：32 位專家都分得到 token。</p>
  <p v-if="$clicks === 1">第 2,850 步：31 號專家的 norm 到 17.6（其他 6–15），每個 token 都選它。可能的正回饋：入選、幫上忙，∂L/∂n 就把它的 norm 再往上推。</p>
  <p v-if="$clicks === 2">第 4,750 步後：56–61（其他 2–30）。這 1,900 步裡 bias 最多只能移 1.9；調到 1e-2 也只有 19，追不上約 40 的差距。</p>
  <p v-if="$clicks === 3">Aux loss 不用 bias，梯度直接壓低被選太多的專家的 norm。同樣第 4,750 步，32 位專家的平均 norm 最多只差 1.1。</p>
</div>

<p class="tiny muted">AoE Stage 1 版 seed 0 · 第 0 層 · Aux loss 版 seed 0 · 單一 token 的出價為示意，norm 範圍與 MaxVio 為實測</p>

<!--
這一頁回答：第 0 層到底怎麼崩的。圖和上一頁一樣，只是數字換成 Stage 1 AoE seed 0 第 0 層的實測範圍。

第 1,900 步，一切正常：32 位專家都有用到，下面負載大致平均。

[click] 第 2,850 步，31 號專家的 norm 長到 17.6，其他專家在 6 到 15。它的橫線在每個 token 都高過 Top-4 的線，所以每個 token 都選它，MaxVio 7，Ch1 說的最壞值，訓練 log 從第 2,810 步起就是 7。

為什麼會一直長？我們的解釋是一個正回饋：它入選、對 loss 有幫助，上面那條梯度就把它的 norm 往上推；norm 越大越常入選，收到的梯度也越多。這個起點的原因我們沒有做因果檢驗，原論文也提過有些專家的 norm 天生偏大，他們叫 egoistic experts。

[click] 第 4,750 步之後，它長到 56 到 61，其他專家 2 到 30。bias 這時在做什麼？它每步把這位專家往下調 0.001，1,900 步最多累積 1.9，就是長條上那一小段；norm 卻長了大約 40。調快十倍到 0.01，最多也只有 19，還是追不上。更根本的是，bias 只改選擇，不會讓 norm 停止長大。

補充 Stage 1 原版的情況：原版把 bias 加在 softmax 之後，分數只在 0 到 1 之間，一位專家獨大後其他人的分數接近 0，選擇就只剩 bias 在排。訓練中 bias 每步都在調，入選者輪流換人，負載看起來還算平均；評測時 bias 凍結，就鎖死在同 4 位，MaxVio 7。這也是為什麼訓練時沒有發現。

[click] 對照組是 Aux loss，不用 bias。Aux loss 是 loss 的一部分，它的梯度直接打在 norm 上：被選太多的專家，norm 被往下壓。同樣在第 4,750 步，32 位專家的平均 norm 都在 43.6 附近，最多只差 1.1。這就是前面那張格子 Aux 那欄沒崩的原因。

但下面負載的 MaxVio 仍有 2.3：Aux loss 沒崩潰，第 0 層在訓練中期還是不太平均，這是 Ch4 的起點。

下一頁回答關鍵問題：崩潰修好之後，AoE 有沒有追上來？
-->

---
---

# 修好崩潰，AoE 的 loss 幾乎沒變

<Ch2R2Arms fix-only />

<div class="ch2-fix-note">
  <p>同樣 10B tokens：修好的版本 3.0328，崩潰的原版 3.0321，差 0.0007，遠小於 0.003 的雜訊門檻。兩者都比主基準差約 0.031，和凍結隨機 router 同一個位置。</p>
  <p><b>崩潰是真的問題，但不是 AoE 落後的主因。</b>這是沒觀察到差異，不是證明崩潰無害。</p>
</div>

<p class="tiny muted">AoE 修復版 · 10B · 2 seeds · 修好的版本在訓練中期第 0 層 MaxVio 仍曾到 2.3–4.3（Ch4 的起點）</p>

<style>
.ch2-fix-note { font-size: 19px; line-height: 1.5; margin-top: 1.2rem; }
.ch2-fix-note p { margin: 0 0 0.7rem; }
</style>

<!--
這一頁回答：L0 崩潰是不是 AoE 落後的主因？

這張圖下一頁會繼續用。上面兩個錨點：主基準和凍結隨機 router。下面兩點是 AoE：空心的是 Stage 1 崩潰的原版，實心的是改用 Aux loss、沒有崩潰的版本，都跑滿 10B tokens。

修好的版本 3.0328，崩潰的原版 3.0321，差 0.0007，z 大約 0.5，基本打平，修好的甚至還略差一點，但在雜訊內。兩者都比主基準差大約 0.031，跟凍結隨機 router 同一個位置。

為什麼這很重要：如果崩潰是主因，修好它應該就追回大部分差距。沒有。所以崩潰是真的問題，但不是 AoE 落後的主因。要注意，這是「沒觀察到差異」，不是證明崩潰無害。

最下面來源行還有一個伏筆：即使用了 Aux loss，10B 訓練中期，第 4.7k 到 10.5k 步，第 0 層在評測時的 MaxVio 仍曾到 2.3 到 4.3。Aux loss 沒有完全壓住第 0 層的不平衡，這是 Ch4 比較不同平衡方法的動機。

下一頁處理另一個可能的解釋：算力。
-->

---
clicks: 2
---

# 把算力拉平後，AoE 仍略輸凍結隨機 router

<Ch2R2Arms :at="$clicks" />

<div class="ch2-arms">
  <div :class="{ 'is-dim': $clicks === 2 }">
    <p class="cav-h">每個 token 的算力對齊</p>
    <p>秩從 128 降到 64，FLOPs 只多 0.6%；代價是總參數再少 21%。</p>
  </div>
  <div :class="{ 'is-dim': $clicks === 1 }">
    <p class="cav-h">總訓練算力對齊</p>
    <p>秩維持 128，少訓練 8.8% 的 tokens（9.12B）。</p>
  </div>
</div>

<p class="tiny muted">每個點是 2 個 seed 的平均 · 主基準、凍結隨機 router 與上面兩組 AoE 都訓練 10B tokens</p>

<style>
.ch2-arms { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; font-size: 17px; line-height: 1.45; margin-top: 0.4rem; }
.ch2-arms p { margin: 0 0 0.3rem; }
.ch2-arms .cav-h { font-size: 18px; font-weight: 600; }
</style>

<!--
這一頁回答：AoE 每個 token 多花了 9.7% 的 FLOPs，把這個優勢拿掉，它會怎樣？

公平比較算力有兩種方式，下面兩欄先講清楚。左邊，讓每個 token 的計算量一樣：把秩從 128 降到 64，FLOPs 就只比主基準多 0.6%，但總參數會再少 21%，剩 464M。右邊，讓整個訓練花的總算力一樣：秩維持 128，但少訓練 8.8% 的 tokens，也就是 9.12B。兩種都各跑 bias 平衡和 Aux loss 平衡兩個版本。

[click] 每 token 算力對齊：bias 版 3.0357，這次第 0 層沒有崩潰；Aux 版 3.0375。落後主基準 0.034 到 0.036。

[click] 總訓練算力對齊：bias 版 3.0451，Aux 版 3.0427，落後主基準 0.041 到 0.044。和 10B 的原版相比多了 0.0129；如果照 token 數和 loss 的對數線性關係推估，少 8.8% tokens 預期多 0.0133，非常吻合，代表這只是少看資料的正常代價。

不論哪種算力對齊，AoE 都略差於完全不學的凍結隨機 router，3.0316。

下一頁把這些結果收成一個問題。

如果被問到：「每 token 對齊時，bias 版和 Aux 版誰比較好？」兩者差 0.0018，在雜訊門檻內，我們沒有在這裡下結論；兩者都明顯落後主基準。
-->

---
layout: statement
---

# 崩潰和算力都不是主因 *錯在前提，還是錯在做法？*

AoE 的前提是：專家算到一半的向量越長，它越能幫這個 token。接下來直接檢驗這個前提。

<!--
這一頁收尾前面的結果，也引出接下來的問題。

我們排除了兩個最直接的解釋。第一，第 0 層的崩潰修好了，loss 沒變。第二，把多出來的算力拿掉，AoE 只是更差，而且差的量跟少看資料的預期一致。在兩種算力對齊方式下，它都比完全不學的凍結隨機 router 還差一點。

那剩下兩種可能。一是 AoE 的核心前提：「專家算到一半的向量越長，代表它越能幫這個 token」，在我們的設定下根本不成立。二是前提成立，但做法的細節拖累了它，例如暫停點放在哪、不同專家的長度能不能直接比。

先檢驗第一個：向量越長，是否真的代表幫助越大。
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

[click] inter：兩支都要算完再相乘，成本明顯變高。後面的 UoE 就是在這裡取前 16 維評分。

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

每一格是一個模型，每根橘色長條是在一個暫停點用 norm 挑專家的 held-out loss，越低越好。藍色實線是原 router，灰色虛線是隨機挑。注意三格縱軸刻度不同。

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

<div class="ch3-two">
<div>
  <h3>選錯專家，還是權重太集中？</h3>
  <p class="ch3-tw-cap">入選的專家裡，第一名拿到的權重</p>
  <Ch3EvenVsNorm :width="420" :rows="[
    { label: 'Mixtral', even: 1/2, lo: 0.731, hi: 0.84, text: '0.73–0.84', evenText: '0.50' },
    { label: 'OLMoE', even: 1/8, lo: 0.329, hi: 0.526, text: '0.33–0.53', evenText: '0.125' },
    { label: 'Qwen3', even: 1/8, lo: 0.507, hi: 0.816, text: '0.51–0.82', evenText: '0.125' },
  ]" />
  <p class="ch3-tw-key"><i class="dot"></i>隨機：k 位平分<i class="bar"></i>norm：五個暫停點</p>
  <p class="ch3-tw-note">norm 組照 softmax(norm) 分權重，第一名拿走大半。「選錯」和「太集中」兩個效果沒有拆開。</p>
</div>
<div>
  <h3>專家數多寡，還是別的差異？</h3>
  <div class="ch3-models">
    <span>Mixtral</span><span>8 選 2</span><span>能用</span>
    <span>OLMoE</span><span>64 選 8</span><span class="bad">比隨機差</span>
    <span>Qwen3</span><span>128 選 8</span><span class="bad">比隨機差</span>
  </div>
  <p class="ch3-tw-note">三個模型的規模和訓練配方也都不同，不能只歸因於專家數。</p>
</div>
</div>

<style>
.ch3-two { display: grid; grid-template-columns: 1fr 1fr; column-gap: 3rem; margin-top: 2rem; align-items: start; }
.ch3-two h3 { font-size: 22px; margin: 0 0 1.2rem; }
.ch3-models { display: grid; grid-template-columns: auto auto auto; justify-content: start; column-gap: 1.6rem; row-gap: 0.7rem; font-size: 20px; margin-bottom: 1.2rem; }
.ch3-models span:nth-child(3n+2) { font-variant-numeric: tabular-nums; color: var(--google-muted); text-align: right; }
.ch3-models .bad { color: var(--viz-red); }
.ch3-tw-cap { font-size: 15px; color: var(--google-muted); margin: -0.6rem 0 0.2rem; }
.ch3-tw-note { font-size: 17px; line-height: 1.5; margin: 1rem 0 0; }
.ch3-tw-key { font-size: 15px; color: var(--google-muted); margin: 0.6rem 0 0; display: flex; align-items: center; gap: 0.4rem; }
.ch3-tw-key i { display: inline-block; }
.ch3-tw-key .dot { width: 12px; height: 12px; border-radius: 50%; background: var(--viz-gray); }
.ch3-tw-key .bar { width: 22px; height: 10px; border-radius: 5px; background: var(--viz-orange); margin-left: 1.2rem; }
</style>

<!--
這頁講上一個結果的兩個限制，它們決定我們能下多強的結論。

第一個是權重：norm 輸給隨機，是因為選錯專家，還是因為權重太集中？左圖每一列是一個模型，看的是「入選的專家裡，第一名分到多少權重」。灰點是隨機組：k 位專家平分，所以 Mixtral 是 1/2，OLMoE 和 Qwen3 是 1/8。橘色是 norm 組：norm 過 softmax 當權重，五個暫停點的範圍。

Mixtral 本來就只選 2 位，第一名從 0.5 變成 0.73 到 0.84，差別不大。但 Qwen3 本來 8 位各拿 0.125，norm 組第一名卻拿到 0.51 到 0.82，等於 8 位專家只剩一位在做事。OLMoE 0.33 到 0.53，也集中了好幾倍，而且 OLMoE 不做重新正規化，8 個權重加起來不一定是 1。

所以「比隨機差」混了兩件事：選錯專家，以及就算選對，權重也太集中在一位身上。我們沒有把兩者拆開；要拆，得用 norm 選專家、但權重改成平分再跑一次。

第二個是模型差異：Mixtral 能用，是因為專家數少，還是別的原因？右邊三個模型的專家數差很多，很自然會想說「粗粒度的 Mixtral 才適合 AoE」。但它們在規模、訓練配方上也都不一樣，所以結果只和粒度假說相容，不能當成驗證。

這個實驗告訴我們 norm 在某些模型上會出大錯，但沒告訴我們錯在哪。下一頁直接拆開 norm 看。
-->

---
layout: default
clicks: 1
---

# 少數專家對幾乎每個 token 都出高價

<div class="ch3-two">
<div>
  <p class="ch3-tw-cap">最常被選的那位專家，被幾成的 token 選中</p>
  <Ch3EvenVsNorm :width="420"
    :ticks="[{ v: 0, text: '0' }, { v: 0.5, text: '50%' }, { v: 1, text: '100%' }]"
    :rows="[
      { label: 'Mixtral', even: 2/8, lo: 0.3675, hi: 0.4625, text: '37–46%', evenText: '25%' },
      { label: 'OLMoE', even: 8/64, lo: 0.826, hi: 0.945, text: '83–95%', evenText: '12.5%' },
      { label: 'Qwen3', even: 8/128, lo: 0.699, hi: 0.938, text: '70–94%', evenText: '6.25%' },
    ]" />
  <p class="ch3-tw-key"><i class="dot"></i>平均分配<i class="bar"></i>用 norm 挑：五個暫停點</p>
</div>
<div v-click="1">
  <p class="ch3-tw-cap">扣掉每位專家的平均出價再挑：最有用的 k 位，挑中的比例比隨機高多少</p>
  <Ch3RangeBars
    mode="interval" :track="false"
    :width="420" :label-width="120" :value-width="110" :row-height="44"
    :domain="[0, 0.12]" :ticks="[0, 0.05, 0.1]"
    :rows="[
      { id: 'oq', label: 'OLMoE、Qwen3', lo: 0.063, hi: 0.113, text: '+0.063–0.113', tone: 'gray' },
      { id: 'mx', label: 'Mixtral', lo: 0.014, hi: 0.023, text: '+0.014–0.023', tone: 'gray' },
    ]"
  />
  <p class="ch3-tw-cap">隨機挑中的比例是 k/E；「最有用」怎麼量，下一頁說明</p>
</div>
</div>

<p class="tiny muted">凍結的預訓練權重 · 拔掉 router 改用 norm 挑專家 · 左圖由負載「最大值 ÷ 平均」乘上 k/E 換算 · 範圍：五個暫停點</p>

<style>
.ch3-two { display: grid; grid-template-columns: 1fr 1fr; column-gap: 3rem; margin: 2rem 0 1.4rem; align-items: start; }
.ch3-tw-cap { font-size: 15px; color: var(--google-muted); margin: 0 0 0.4rem; }
.ch3-tw-key { font-size: 15px; color: var(--google-muted); margin: 0.6rem 0 0; display: flex; align-items: center; gap: 0.4rem; }
.ch3-tw-key i { display: inline-block; }
.ch3-tw-key .dot { width: 12px; height: 12px; border-radius: 50%; background: var(--viz-gray); }
.ch3-tw-key .bar { width: 22px; height: 10px; border-radius: 5px; background: var(--viz-orange); margin-left: 1.2rem; }
</style>

<!--
這頁直接回答前兩頁的謎題：為什麼 Mixtral 可以，OLMoE 和 Qwen3 不行？

左圖看的是：拔掉 router、改用 norm 挑專家之後，每一層最常被選中的那位專家，被幾成的 token 選中。灰點是完全平均分配時應有的比例：OLMoE 64 選 8 是 12.5%，Qwen3 128 選 8 是 6.25%，Mixtral 8 選 2 是 25%。

OLMoE 最忙的那位專家被 83% 到 95% 的 token 選中，Qwen3 是 70% 到 94%。也就是說，不管來的是什麼 token，總是那幾位專家出價最高，norm 排的是「哪位專家」，不是「哪個 token 適合誰」。Mixtral 只有 37% 到 46%，離平均不遠，norm 還在跟著 token 變。

這個比例是從 R2-E 記錄的負載「最大值除以平均」換算的：乘上 k/E 就是最忙專家被選中的比例。範圍是五個暫停點。

為什麼有些專家對每個 token 都出高價？可能是那些專家的權重本身比較大，算出來的 norm 自然大；但各專家權重的大小我們沒有量過，這是推測。

[click] 右圖：把每位專家的平均出價扣掉之後再挑，最有用的 k 位裡，挑中的比例比隨機多多少。「最有用」怎麼量，下一頁講。OLMoE 和 Qwen3 比隨機多出 0.063 到 0.113，換成人數，最有用的 8 位裡 OLMoE 能挑中約 1.7 位、Qwen3 約 1.0 到 1.4 位，隨機只有 1 位和 0.5 位。Mixtral 只多 0.014 到 0.023，因為它本來就沒有這個問題。所以 OLMoE 和 Qwen3 的 norm 裡其實藏著 token 訊號，只是被少數專家的高平均出價蓋掉了。

我們自己從頭訓練的 AoE 沒有這個現象：專家之間平均出價的差異，大約只有 token 訊號的一成。可能的解釋是 AoE 從頭就在 norm 路由下訓練，而預訓練模型的專家從來不需要讓 norm 帶 token 訊號；這是推測，沒有直接檢驗。

所以預訓練模型的崩潰有了解釋，但我們自己的 AoE 沒有這個問題，卻一樣輸給主基準。要知道它錯在哪，得逐位專家、逐個 token 量它到底幫了多少。

如果被問到：和粒度有關嗎？可能，但三個模型差異太多，無法單獨歸因。
-->

---
clicks: 3
---

# 一位專家幫了多少？

<div class="ch3-u">
<Ch3UtilityVectors :at="Math.min($clicks, 2)" :width="420" />
<div class="ch3-u-eq">
  <div class="ch3-u-row">
    <span>幫多少 ≈</span>
    <span :class="{ hl: $clicks === 1 }">長度</span>
    <span>×</span>
    <span :class="{ hl: $clicks === 2 }">方向</span>
    <small>我們叫它效用 u</small>
    <small v-click="1">norm 看得到</small>
    <span></span>
    <small v-click="2">norm 看得到嗎？</small>
  </div>
  <div v-click="3" class="ch3-u-math">

$$
u_{t,e} = -\langle g_t,\ E_e(x_t)\rangle = \|g_t\|\cdot\|E_e(x_t)\|\cdot\cos\theta_{t,e}
$$

<p class="ch3-u-leg">g：loss 對這一層輸出的梯度，反向傳播一次就有<br>E：專家 e 對這個 token 的輸出<br>32 位專家都算，沒入選的也算：如果選了它，會幫多少</p>

  </div>
</div>
</div>

<style>
.ch3-u { display: grid; grid-template-columns: 420px 1fr; column-gap: 1.2rem; align-items: center; margin-top: 1.6rem; }
.ch3-u-row { display: grid; grid-template-columns: repeat(4, auto); justify-content: start; column-gap: 0.4em; row-gap: 0.3rem; font-size: 30px; font-weight: 600; white-space: nowrap; }
.ch3-u-row span { padding: 0 0.15em; border-radius: 6px; text-align: center; transition: background var(--dur-step) var(--ease-standard); }
.ch3-u-row span.hl { background: var(--viz-orange-soft); }
.ch3-u-row small { font-size: 16px; font-weight: 400; color: var(--google-muted); text-align: center; }
.ch3-u-math { margin-top: 1.6rem; color: var(--google-muted); font-size: 15px; }
.ch3-u-leg { font-size: 14px; margin: 0.2rem 0 0; }
</style>

<!--
這頁回答一個問題：要檢驗 AoE 的前提，得先能量「一位專家對這個 token 幫了多少」。

左圖把每位專家的輸出畫成一支箭頭。黑色箭頭 −g 是讓 loss 變小的方向，反向傳播一次就拿得到。專家的箭頭順著 −g 走，加進去 loss 就降；逆著走，loss 反而升。所以「幫多少」大約就是：箭頭有多長，乘上方向對不對。後面都把這個量叫做效用。好處是一次反向傳播就能同時估出所有專家，不用每位各重跑一次。

[click] 先看長度。AoE 的 norm 是專家計算的前半段，norm 大的專家，輸出通常也長，所以 norm 會選專家 2。長度這一項，norm 幾乎是送分題。

[click] 再看方向。專家 2 雖然長，卻和 −g 的夾角超過 90 度，加進去是幫倒忙；專家 1 短，但方向對，才是真正有幫助的那位。所以 AoE 的前提真正要過的關是：norm 看不看得出方向。這張圖是示意，沒有刻度。

[click] 給想看式子的人：效用 u 就是 −g 和專家輸出的內積，拆成梯度長度、輸出長度、夾角的 cos 三項。梯度長度對同一個 token 的所有專家都一樣，不影響誰排前面，所以真正要比的就是長度和方向。我們叫它一階效用，因為它是一階近似，後面會檢查它準不準。

做法：對每個 token 反向傳播一次，拿到這一層輸出的梯度 g，再和每位專家的輸出做內積。32 位專家每位都有一個 u，沒入選的也算，因為我們想知道「如果選了它，會幫多少」。

量的對象有兩類：我們自己在 S-scale 訓練完的 14 個模型，包括 AoE、B1、F2 和一組等一下會講的訓練對照，再加上 AoE 訓練中途的 3 個快照；以及剛才的三個公開模型。每個模型用 65,536 個 held-out token。

安全閥：u 是估計，不一定準。所以在我們自己的模型上，抽 2,048 個 token，做 112 次真實的替換，把後面的網路整個重跑，看真實的 loss 變化和估計一不一致。對不上的層，我們不對它下結論。這個檢查幾頁後會細講。

下一頁就拿出價和效用並排比。

如果被問到：為什麼另外用一份 64k 算 norm 統計量？避免同一批資料既拿來標準化又拿來評估。
-->

---
layout: default
---

# Norm 越大，效用並沒有越大；最後一層甚至相反

<div class="grid gap-10 mt-6" style="grid-template-columns: 310px 1fr">
<div>
<p class="tiny muted ch3-cap">一個 token 裡，專家照出價排、照效用排</p>
<Ch3RankMatch left="出價" right="效用" :width="300" />
<p class="small ch3-cap mt-4">每個 token 算一個這樣的分數，65,536 個 token 取平均，叫<b>校準分數</b>。AoE 的前提成立，它應該明顯大於 0。</p>
</div>
<div>
<p class="tiny muted ch3-cap">校準分數（−1 到 +1）</p>
<Ch3RangeBars
  mode="interval" zero :track="false"
  :width="500" :label-width="215" :value-width="112" :row-height="46"
  :domain="[-0.04, 0.01]" :ticks="[-0.04, -0.02, 0]" :tick-text="['−0.04', '−0.02', '0']"
  :rows="[
    { id: 'hold', label: '第 0–10 層', sub: '少數大於 0 的層', lo: 0.002, hi: 0.004, text: '+0.002–0.004', tone: 'orange' },
    { id: 'r2', label: '第 11 層', sub: 'AoE 的 norm', lo: -0.035, text: '−0.035', tone: 'orange' },
    { id: 'b1', label: '第 11 層', sub: 'B1 的 router', lo: -0.024, text: '−0.024', tone: 'blue' },
  ]"
/>
<p class="small ch3-cap mt-4">第 0–10 層多數和 0 分不開；最後一層，出價越高的專家效用反而越低。逐層和 B1 的 router 比，AoE 的 norm 在 11 層裡沒有一層贏。</p>
</div>
</div>

<p class="tiny muted ch3-src">AoE（Aux loss 版）與 B1：10B tokens，各一個 seed · 「和 0 分不開」：重抽文件 2,000 次，誤差範圍蓋到 0<br>第 0 層不計：效用估計和真的換專家重跑對不上 · 共量 14 個自己訓練的模型、3 個中途快照、3 個公開模型</p>

<style>
.ch3-cap { text-align: left; margin: 0 0 0.4rem; }
.ch3-src { margin-top: 1.2rem; }
</style>

<!--
這頁直接回答前提：出價，也就是 norm，排得越前面的專家，效用是不是真的越高？

先講分數怎麼算，看左邊。對一個 token，把專家照出價從高排到低，再照效用從高排到低，同一位專家連一條線。兩邊順序完全一樣，線都是平的，分數是正 1；完全無關是 0；順序整個顛倒是負 1。這就是排序相關。每個 token 算一個，再對 65,536 個 token 取平均，我們叫它校準分數。真實情況是 32 位專家，圖上只畫 4 位示意。AoE 的前提要成立，這個分數應該明顯大於 0。

再看右邊的結果。第 0 到 10 層，多數層的分數和 0 分不開；少數明顯大於 0 的地方，也只有正 0.002 到 0.004，滿分是 1，這非常小。

最後一層，第 11 層，是負的：AoE 是負 0.035，連 B1 的 router 也是負 0.024。也就是在最後一層，分數越高的專家，估出來的效用反而越低。

我們也在同一批文件上，逐層比 AoE 的 norm 和 B1 的 router 誰的校準分數高。AoE 實際用來出價的 down 暫停點，11 層裡沒有一層贏過 B1；換成 act 暫停點，11 層裡贏 2 層。

「和 0 分不開」的意思：以文件為單位重抽資料 2,000 次，算出誤差範圍，範圍蓋到 0 就不算成立。另外前提成立還要求 norm 挑出的前 4 名，命中最有用 4 位的比例高於隨機的 4/32。

讀法：效用是一階估計，而且第 0 層的估計對不上實際重跑的結果，所以這裡不算第 0 層，後面會講。這頁是「在一階近似下沒看到前提成立的證據」，不是證明 norm 一定選錯。每個模型只有一個 seed；AoE 另一個 seed 的第 11 層是負 0.034，方向一致。

下一頁拆開看：norm 到底跟著效用裡的哪一部分。
-->

---
layout: default
clicks: 2
---

# Norm 看得出輸出多大，看不出方向對不對

<div class="grid gap-10 mt-6" style="grid-template-columns: 330px 1fr">
<div>
<p class="tiny muted ch3-cap">把效用換成大小、方向再算（第 0 層 act）</p>
<Ch3RangeBars
  :width="330" :label-width="80" :value-width="62" :row-height="44"
  :domain="[0, 1]" :ticks="[0, 0.5, 1]" :base="0"
  :rows="[
    { id: 'large', label: '大小', sub: '‖Eₑ‖', lo: 0.959, text: '0.959', tone: 'orange' },
    { id: 'right', label: '方向', sub: 'cos θ', lo: -0.001, text: '−0.001', tone: 'orange' },
  ]"
/>
<p class="small ch3-cap mt-4">norm 明顯跟著大小走，跟方向的相關卻和 0 分不開（誤差範圍 −0.003 到 0.001）。這樣的層，我們叫 <b>direction-blind</b>。</p>
</div>
<div>
<p class="tiny muted ch3-cap" v-click="1">direction-blind 的層數 ÷ 納入計算的層數</p>
<Ch3RangeBars
  :at="$clicks"
  :width="500" :label-width="170" :value-width="96" :row-height="32"
  :domain="[0, 1]"
  :rows="[
    { id: 'r2d', label: 'AoE 10B', sub: 'down 暫停點', lo: 10/11, text: '10/11', tone: 'orange', step: 1 },
    { id: 'r2a', label: 'AoE 10B', sub: 'act 暫停點', lo: 9/11, text: '9/11', tone: 'orange', step: 1 },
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

<p class="tiny muted ch3-src" v-click="1">自己訓練的模型有 12 層，第 0 層估計不可靠，不計 · 公開模型量五個暫停點，寫成最少到最多，沒做可靠度檢查</p>

<style>
.ch3-cap { text-align: left; margin: 0 0 0.4rem; }
.ch3-src { margin-top: 1rem; }
</style>

<!--
上一頁看到 norm 的排序和效用對不上。這頁拆開看為什麼。前面說過，效用大約是長度乘方向，所以用同一種排序相關，把效用分別換成輸出的大小、和方向，各算一次。

先看左邊一個具體例子，第 0 層、act 暫停點。norm 和專家輸出大小的排序相關是 0.959，幾乎一對一；和方向，也就是夾角 cos，相關是負 0.001，等於零。norm 很會告訴你「這位專家的輸出會很大」，但完全不知道「這個輸出方向對不對」。

怎麼判定一層是不是 direction-blind？規則是做實驗前就先訂好的。每個數字都重抽資料 2,000 次，算出一個誤差範圍。如果和大小的相關連誤差範圍都在 0 以上，也就是確定有關；和方向的相關誤差範圍卻蓋到 0，也就是分不出有沒有關，這一層就叫 direction-blind。所以它不是「相關低於某個數字」，而是「和 0 分不分得開」。這個例子方向的誤差範圍是負 0.003 到正 0.001，蓋到 0。

[click] 右邊統計 direction-blind 的層佔多少。我們的 AoE，10B tokens 訓練，在 down 暫停點 11 層中有 10 層，在 act 有 9 層；gate 暫停點結果混雜，這裡沒畫。模型其實有 12 層，這裡只算 11 層，因為第 0 層的效用估計對不上實際重跑的結果，不可靠，所以不算。三個公開模型也一樣：OLMoE 16 層中 13 到 15 層，Qwen3 48 層中 33 到 45 層，Mixtral 32 層中 28 到 32 層。公開模型各量了五個暫停點，每個暫停點算出的層數不一樣，所以寫成最少到最多，深色是最少、淺色延伸到最多。公開模型沒做「估計可不可靠」那道檢查，這三列要保守看待。

[click] 但要誠實補一點：用同一個指標看 B1 的 router，11 層中也有 7 層被判為 direction-blind；凍結隨機的 F2 是 10 層。B1 是表現最好的 router。所以這個指標可能太嚴格，或者「一階方向」不是好 router 必須抓的東西。這頁能說的是：norm 不帶方向資訊；不能說的是：AoE 輸給 B1 就是輸在這裡。

下一頁換一個角度：訓練的時候，norm 到底從哪裡學到該變大或變小。

如果被問到：左邊的例子是第 0 層，不就是被排除的那層？對，這一層的估計不可靠，所以沒算進右邊的 10/11 和 9/11。它是實驗紀錄裡唯一同時列出兩個數字的例子，這裡只拿來示意「跟大小、不跟方向」長什麼樣。

如果被問到：Mixtral 也幾乎全是 direction-blind，為什麼拔 router 的測試它還能用？因為 OLMoE、Qwen3 的崩潰主要來自另一個因素，就是前面講過的：少數專家對幾乎每個 token 都出高價。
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

<div class="ch3-key">
  <span>n</span><span>專家的 norm（出價）</span>
  <span>w</span><span>合併權重</span>
  <span>u</span><span>效用：這位專家幫了多少</span>
  <span>ū</span><span>入選專家效用的加權平均</span>
</div>

<p class="small"><b>stop-gradient 對照</b>：前向照常用 norm 算權重，反向不讓梯度經過權重流回 norm。其他設定和控制組（原版 AoE + Aux loss）完全相同，比 held-out loss。</p>

</div>

<style>
.ch3-grad { padding: 1.2rem 1.4rem; border-radius: 12px; background: var(--viz-band); }
.ch3-grad p { text-align: left; margin: 0.9rem 0 0; }
.ch3-key { display: grid; grid-template-columns: 1.4rem 1fr; row-gap: 0.15rem; font-size: 16px; color: var(--google-muted); }
.ch3-key > span:nth-child(odd) { font-style: italic; color: inherit; }
.ch3-u p { text-align: left; font-size: 19px; line-height: 1.5; margin: 0 0 0.9rem; }
</style>

<!--
這頁回答第三個問題的前半：訓練時，norm 是怎麼學到「這位專家有沒有用」的？

AoE 沒有 router 可以訓練。norm 唯一的學習訊號，是它經過 softmax 變成合併權重之後，loss 對這個權重的梯度。右邊這條式子把那個梯度寫出來，符號對照在式子下面：n 是 norm，w 是這位專家的合併權重，u 是它的效用，u bar 是這個 token 上所有入選專家效用的加權平均。效用高於平均的專家，梯度把它的 norm 往上推；低於平均的往下壓。所以理論上，訓練本身就在把 norm 往「有用」的方向推。

要檢驗這條訊號是不是真的有作用，做一個因果對照：stop-gradient。前向完全照常，權重還是由 norm 算出來；但反向時，梯度不准經過權重流回 norm。其他設定都不變，訓練 2.5B tokens、兩個 seed。控制組就是原版 AoE 加 Aux loss，兩組比 held-out loss。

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
  axis-label="held-out loss（nats，越低越好）；每點是 2 個 seed 的平均"
  :rows="[
    { id: 'ctrl', label: 'AoE 控制組', sub: '訊號照常', value: 3.2319, tone: 'orange' },
    { id: 'nowgrad', label: 'stop-gradient 組', sub: '訊號切斷', value: 3.3400, tone: 'gray' },
  ]"
/>

<div class="ch3-cav">
<p class="small">0.108 nats 是 seed 雜訊門檻（0.0054）的 20 倍，也約是 Ch2 裡 AoE 落後 B1 差距（0.031）的 3 倍，而且沒有崩潰。這條訊號確實在做事。</p>
<p class="small muted">但它教的是什麼還不清楚：切斷它也一併切斷了流回前面各層的一段梯度；而且在效用估得準的第 11 層，stop-gradient 組的 norm 與效用並沒有變得更不相關。</p>
</div>

<style>
.ch3-cav p { text-align: left; margin: 0.5rem 0 0; }
</style>

::source::

R2-H · 2.5B tokens × 2 seeds · S-scale

<!--
這頁回答第三個問題的後半：切斷 norm 的學習訊號會怎樣？

結果：held-out loss 從 3.2319 變成 3.3400，差 0.1081 nats，而且沒有崩潰。對照一下尺度：Ch2 裡 AoE 落後 B1 是 0.031，這裡是它的三倍多；也是這組 2.5B 實驗 seed 雜訊門檻 0.0054 的 20 倍。圖上每個點是兩個 seed 的平均。所以這條梯度確實在做事。

但有兩個保留。第一，stop-gradient 切斷的不只是 norm 的學習訊號，也切斷了經由輸入 x 流回前面各層的那一段梯度，所以 0.108 不能全部歸給「norm 學不到效用」。第二，如果這條訊號真的在教 norm 對齊效用，切斷後 norm 和效用的相關應該更差。但四組都通過一致度檢核的只有第 11 層，那裡的結果是部分支持，而且 stop-gradient 組的相關反而比控制組不那麼負。所以：這條梯度重要，但它教的是什麼，還不清楚。

接下來要回頭檢查一件前面一直擱著的事：一階估計到底可不可信。
-->

---
layout: figure
clicks: 2
---

# 估計可信嗎？一致度檢核在第 0 層多半不及格

::figure::

<p class="small ch3-cap ch3-def"><b>一致度</b>：同一個 token 上，用梯度估的「幫多少」和真的換專家重跑量到的 loss 變化，兩者把專家排出來的順序像不像。1 是完全同序，低於 0.5（虛線）的層不採信。</p>

<Ch3LayerStrip :at="$clicks" />

<p class="small ch3-cap" v-click="2">第 0 層的讀數要打折扣，中間層準不準則完全不知道。</p>

<style>
.ch3-def { text-align: left; margin: 0 0 0.8rem; }
</style>

::source::

R2-H · 14 個訓練完的 checkpoint · 各抽 2,048 個 token × 112 次替換 · 長條是 checkpoint 之間的範圍

<!--
這頁是這一章的轉折：前面所有結論都建立在一階估計上，那估計本身可信嗎？

先講縱軸的一致度是什麼，畫面上方有寫：同一個 token 上，把梯度估的「幫多少」和真的把專家換掉、用高精度 fp32 重跑量到的 loss 變化，各排一次專家的順序，看兩個順序像不像，1 是完全同序。低於 0.5 就不信那一層。每個 checkpoint 抽 2,048 個 token、做 112 次替換；圖上的長條是 14 個 checkpoint 之間的範圍。但它很貴，所以只在第 0、5、11 三層量。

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

對每個抽到的 token、每一層、每位專家：把這位專家的輸出加進該層（權重取這個 token 平均的入選權重，約 1/4），再把後面的網路整個重跑（用 fp32，比訓練時的 bf16 精確，捨入誤差才不會蓋過效用）。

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

<p class="tiny muted ch3-r">Mixtral、Qwen3 截止前未跑完；Qwen3 略偏短文件。樣本比前面梯度估計用的 65,536 個少，誤差範圍寬約 3 倍。公開模型的 tokenizer 與資料各不相同，只在模型內比較。</p>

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

<p class="ch3-floor">四個例外的第 0 層真實效用小於重跑本身的捨入誤差（約 0.0001 nats；一般效用是 0.02–0.07），量不到。</p>

</div>

<style>
.ch3-u p { text-align: left; font-size: 18px; line-height: 1.5; margin: 0 0 0.8rem; }
.ch3-u p.ch3-floor { font-size: 14px; line-height: 1.4; color: var(--google-muted); }
</style>

::figure::

<Ch3Slope :at="$clicks" :width="470" />

::source::

R2-H2 · 縱軸：第 0 層的一致度（梯度估計與真實重跑的排序相關）· 17 個 checkpoint · 各 2,048 個 token

<!--
這頁回答：為什麼一階估計在第 0 層不準？

先講機制。一階近似假設：在這一層加一點點東西，後面的計算會跟著平滑、線性地改變。但 MoE 的每一層都在挑 Top-4。第 0 層的輸出變了一點，後面某一層的某個 token 可能就換了一位專家，這是離散的跳躍，線性近似抓不到。我們叫它下游重路由。第 0 層後面接的層最多，受影響最大。

右圖縱軸就是前兩頁的一致度，這裡只看第 0 層，在一致度檢核用過的那 2,048 個 token 上量。左邊是正常重跑、後面各層可以換專家時的一致度：AoE 10B 只有 0.40，stop-gradient 組只有 0.29，和一致度檢核不及格一致。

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
<p class="tiny muted ch3-cap">我們的 17 個 checkpoint × 3 個暫停點 × 12 層</p>
<p class="tiny muted ch3-cap">算法同前面的校準分數，只把估計的效用換成真實效用：每個 token 內，分數排的專家順序和真實效用排的順序算相關，再平均。顯著：95% 誤差範圍不含 0。</p>
</div>
<div>
<p class="small ch3-cap">反而很多層顯著負相關，連 router 的分數也一樣（12 層中幾層）：</p>
<Ch3RangeBars
  :width="480" :label-width="150" :value-width="70" :row-height="30"
  :domain="[0, 1]"
  :rows="[
    { id: 'act', label: 'AoE 10B', sub: 'act', lo: 11/12, text: '11/12', tone: 'orange' },
    { id: 'down', label: 'AoE 10B', sub: 'down', lo: 8/12, text: '8/12', tone: 'orange' },
    { id: 'b1', label: '主基準 B1', sub: 'router', lo: 4/12, text: '4/12', tone: 'blue', gap: true },
    { id: 'f2', label: '凍結隨機', sub: 'F2', lo: 7/12, text: '7/12', tone: 'gray' },
  ]"
/>
<p class="tiny muted ch3-cap">相關都很小：我們的模型落在 −0.05 到 +0.03 之間</p>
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

左邊：我們的 17 個 checkpoint、3 個暫停點、每個 12 層，沒有任何一層的 norm 和真實效用呈顯著正相關。算法和前面的校準分數一樣，只是把梯度估的效用換成真實重跑量到的：每個 token 內，norm 排的專家順序和真實效用排的順序算相關，再對 token 平均；顯著是指 95% 誤差範圍不含 0。前提說「norm 大代表幫助大」，在真實效用上一層都沒看到。

反過來，很多層是顯著負相關。右邊橘色兩列是 AoE 10B：act 暫停點 12 層裡有 11 層，down 有 8 層；gate 是 0 層，沒畫。但下面兩列要一起看：B1 的 router 12 層裡有 4 層也是負的，凍結隨機的 F2 有 7 層。而且相關本身都很小，我們的模型落在負 0.05 到正 0.03 之間。連 B1 都負，代表負號可能部分來自量法本身。

[click] 我們懷疑的機制是加過頭，overshooting。真實重跑的做法是把專家輸出再加一份進去。對已經入選 Top-4 的高分專家，它的輸出本來就在裡面了，再加一份等於權重加倍，可能純粹因為加太多而傷 loss。這會讓高分專家看起來效用為負，不管分數來自 AoE 的 norm 還是 B1 的 router。檢查方法很簡單：用已經存下的陣列，把入選和未入選的專家分開算相關，不需要新算力。在做完之前，負相關不能讀成「norm 排反了」。

所以這頁的結論是「沒觀察到正相關」，不是「證明 norm 反向」。
-->

---
layout: default
---

# AoE 的兩個本質限制

<div class="grid grid-cols-2 gap-8 mt-6 ch3-lim">
<div class="ch3-card">

### 少數專家對每個 token 都出高價

<p>在專家多的公開模型（OLMoE 64 位、Qwen3 128 位）裡，最常被選的專家被七到九成的 token 選中：norm 挑的是專家，不是適合這個 token 的專家。</p>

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
收束前提的檢驗。AoE 的前提是「norm 越大，專家幫得越多」。我們看到兩個本質限制。

左邊：在專家多的公開模型，也就是 64 位專家的 OLMoE 和 128 位的 Qwen3 裡，少數專家對幾乎每個 token 都出高價，最常被選的那位被七到九成的 token 選中，所以 norm 挑的是「哪位專家」，不是「哪個 token 適合誰」。這解釋了拔 router 測試裡它們比隨機還差。我們自己從頭訓練的 AoE 多數層沒有這個問題。

右邊：norm 跟著的是輸出大小，不是方向。norm 本來就是專家計算的前半段，所以和輸出大小高度相關，但和「方向對不對」幾乎無關，而方向才決定 loss 會不會降。

一階估計在第 0 層的問題，我們用真實重跑查清楚了，是下游重路由造成的。真實重跑也沒看到任何一層的正相關，但負號還混著加過頭的疑慮。所以這些是「沒觀察到前提成立」，不是證明前提錯。

下一頁：如果前提有這兩個限制，架構上的補救能不能繞過它們？例如把每位專家的分數先正規化，扣掉每位專家的平均出價；或改變專家用來計算的輸入，讓被評分的東西和實際計算更一致。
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
    <span>有些專家的 norm 天生就大</span>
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
接下來的問題：從架構和工程上動手修，能不能把 AoE 和主基準 `B1` 的差距補回來？三個修法裡，前兩個直接對著剛才的兩個限制設計，第三個是 AoE 作者自己的後續作品 UoE，改回全秩專家，第一次做到和 `B1` 算力幾乎相等。結論先講：三條路在我們的小規模設定上都沒把差距補起來，但每條路失敗的方式不一樣。

這一頁是三個修法的地圖。圖是前面那張 SwiGLU 專家計算圖：橘色虛線是暫停線，線左邊是 32 位專家都要先算的部分，右邊是只有被選中的 Top-4 才算完的部分。

起點是原版 AoE：每位專家先用 Aₑ 把輸入從 768 維壓到 128 維，得到 xAₑ，在這個 down 節點停下來，比 norm 大小選 Top-4。

[click] 第一個修法是每位專家的分數正規化，對準前面看到的「少數專家對每個 token 都出高價」。圖的結構不變，只是取完 norm 之後，換到每位專家自己的尺度上再比。暫停點可以放在 down、gate 或 act，圖上示範的是 act。

[click] 第二個修法是讓專家只用低秩向量計算。注意 up 分支的輸入線：原本 up 讀完整的 x，現在改接到 xAₑ 後面。打分看到什麼，計算就只用什麼。這對準的是「被評分的向量和專家實際計算的輸入不一致」。

[click] 第三個是 UoE。低秩分解拿掉，回到全秩專家；每位專家只取前 16 維，一路算到 inter 再取 norm。上面那條細橘條就是被切出來的 16 維。它對準的是公平算力和全秩容量。

接下來依序看三個修法，先從正規化開始。
-->

---
clicks: 2
---

# 正規化：每位專家用自己的尺打分，共 60 組

<div class="ch4-two">
<div>

原版 AoE 直接比 norm 大小，norm 天生偏大的專家不管來的是哪個 token 都容易入選。

正規化改成比「這個 token 讓這位專家比自己平常高多少」：減掉它自己的平均 norm（μₑ），再除以它自己的標準差（σₑ），兩個數隨訓練持續更新。

</div>
<SwigluExpert vt="swiglu" :width="440" :node="['down', 'gate', 'act'][$clicks]" mod="norm" bare />
</div>

<div class="ch4-axes">
  <span>怎麼正規化</span><span>不做；只減平均；減平均再除標準差（標準化）；換成分位數（在這位專家過去的分數裡排第幾）</span><span class="n">4 種</span>
  <span>停在哪個節點</span><span>down、gate、act：越往右看得越多，試跑越貴</span><span class="n">3 種</span>
  <span>怎麼維持平衡</span><span>完全不平衡；B1 式的 bias（3 種變體）；Aux loss</span><span class="n">5 種</span>
</div>

<p class="tiny muted" style="margin: 0.5rem 0 0">R2-N · 2.5B tokens · 每組只跑 1 個 seed，用來篩方向，不用來分高下</p>

<style>
.ch4-two { display: grid; grid-template-columns: 1fr 440px; column-gap: 1.6rem; align-items: center; margin-top: 0.6rem; font-size: 18px; line-height: 1.45; }
.ch4-two p { margin: 0 0 0.7rem; }
.ch4-axes { display: grid; grid-template-columns: 7.5rem 1fr 3rem; column-gap: 1rem; row-gap: 0.3rem; margin-top: 0.6rem; font-size: 17px; line-height: 1.35; }
.ch4-axes > span:nth-child(3n+1) { font-weight: 600; }
.ch4-axes .n { text-align: right; font-variant-numeric: tabular-nums; }
</style>

<!--
這一頁講第一個修法的想法和實驗設計。

前面看到，有些專家的 norm 天生就大，跟 token 無關。原版 AoE 直接比 norm 大小，這種專家就會一直入選，分數排的是「哪位專家」而不是「哪個 token 適合誰」。

做法很直接：每位專家維護自己的平均 norm 和標準差，分數先減平均、再除標準差，也就是右圖下方那個式子。這樣大家都放在「比自己平常高多少」這把尺上比。工程上，平均和標準差是用指數移動平均追蹤的，不經過梯度，用 fp32 算，而且用前一步的統計，讓訓練和評估用同一套數字。

正規化本身之外，還有三個選擇要做，我們把它們全部交叉，就是下面那三列。

第一，怎麼正規化：不做；只減平均；減平均再除標準差，後面的圖上簡稱標準化；或者換成分位數，也就是這個分數在這位專家過去的分數裡排第幾。

第二，暫停點停在哪：圖上現在在 down，[click] 往右移到 gate，[click] 再到 act。越往右，看到的資訊越多，但 32 位專家都要多算一段。

第三，怎麼維持平衡：完全不做；`B1` 那種不經過 loss 的 bias，有三種變體：`B1` 原版加在 softmax 之後的，以及直接加在選擇分數上的兩種強度；或者 Aux loss，係數 0.01。

4 乘 3 乘 5，一共 60 組，每組 2.5B tokens，只有一個 seed。所以這個網格是用來篩方向，不是用來分高下。

兩個數值稽核，畫面上沒放，口頭帶過就好。第一，開了正規化之後，原始 norm 不再被約束，會一直漂，第 0 層的平均從 40 漂到 230 都有。追蹤平均的 EMA decay 我們掃了 24 個 run：0.9 平均落後 2.25 個標準差，0.8 落後 1.41 個，兩者各有 2 個 run 崩潰；0.7 以下追得夠快，但第 1 和第 11 層出現尖峰，loss 多 0.04。最後選 lag 較低的 0.8。第二，gate 節點的 Gram 條件數峰值到 7.6 乘 10 的 6 次方，但用 fp64 重算，Top-4 選擇的偏差最多 0.052%，低於事先定的 0.5% 紅線。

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
    <p class="small muted">在 down 節點，比只用 Aux loss 不做正規化的 3.2327 差 0.04–0.105 nats；用分位數時，每個節點都讓第 1 層崩潰。</p>
  </div>
  <div v-click="2">
    <p>正規化搭配 bias，才有穩定不崩潰的組合。</p>
    <p class="small muted">27 組裡 13 組不崩潰；除標準差或分位數配 B1 原版 bias 的 6 組全數不崩潰。其中最好的是 act 節點、分位數、bias：loss 3.2281。</p>
  </div>
</div>
<div>
  <p class="tiny muted" style="margin: 0 0 0.3rem">完全不平衡的 12 組（數字：held-out loss）</p>
  <Ch4NobalGrid :width="360" />
</div>
</div>

<p class="tiny muted" style="margin-top: 0.4rem">R2-N · 2.5B tokens · 單一 seed · held-out loss（nats）越低越好 · 崩潰：評測時任一層 MaxVio ≥ 3，或只用到 ≤ 8 位專家</p>

<style>
.ch4-res { display: grid; grid-template-columns: 1fr 360px; column-gap: 2rem; align-items: start; margin-top: 1rem; }
.ch4-find { font-size: 19px; }
.ch4-find > div { margin-bottom: 1rem; }
.ch4-find p { margin: 0.1rem 0; }
</style>

<!--
這一頁是 60 組的三個發現。

先看右邊這張格子：完全不做平衡的那 12 組，4 種正規化乘 3 個節點，11 組崩潰，也就是大部分 token 擠到少數幾位專家；判定標準和前面一樣，評測時任一層 MaxVio 到 3 以上，或只用到 8 位以下的專家。唯一存活的是 act 節點加「只減平均」，loss 3.2526。直覺上，正規化只是把尺度拉齊，它沒有任何力量去阻止少數專家把 token 搶走，所以光靠它不行。

[click] 第二個發現：正規化和 Aux loss 會打架。在 down 節點，加了正規化再加 Aux loss，loss 變差 0.04 到 0.105 nats，這遠大於 seed 雜訊。最明顯的例子是 down、只減平均、Aux 的 3.3374，對比不做正規化的 down、Aux 3.2327。而且分位數配 Aux，在每個節點都會讓第 1 層崩潰。為什麼會打架，我們只觀察到現象，沒有做因果檢驗。

[click] 第三個發現：正規化配 bias，才出現穩定不崩潰的組合，但不是每一組都穩。3 種正規化、3 個節點、3 種 bias 變體一共 27 組，13 組不崩潰。最乾淨的是「除標準差或分位數，配 `B1` 原版的 bias」，3 個節點共 6 組全部不崩潰；只減平均、或 bias 直接加在選擇分數上的變體，還是有一半以上會崩。對照一下：不做正規化只用 bias 的 9 組崩了 8 組，只做正規化不平衡的 9 組也崩了 8 組，兩個要一起用才有機會。最好的無崩潰組是 act 節點、分位數、加在選擇分數上的 bias，3.2281；如果堅持用最便宜的 down 節點，最好的是 down、只減平均、bias，3.2309。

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
    { id: 'aq', label: 'act 節點 + 分位數 + bias', sub: '算力比原版多 9%', value: 3.2297, tone: 'orange' },
  ]"
  :band="{ lo: 3.2265, hi: 3.2373, label: 'seed 雜訊門檻 ±0.0054', step: 1 }"
  :refs="[{ value: 3.2133, label: 'B1（單一 seed）', tone: 'blue', step: 2 }]"
  :at="$clicks"
  axis-label="held-out loss（nats），越低越好"
/>

<p class="small" style="margin: 0.6rem 0 0">60 組都只跑一個 seed，前三名只差 0.0005，分不出高下。這兩列是後來各補到 2 個 seed 的平均。</p>

<p v-click="1" class="small" style="margin: 0.3rem 0 0">門檻是 seed 間標準差的 2 倍，差距超過才算數。這裡差 0.0022，在門檻之內：沒觀察到差異，不等於一樣好。這個配方還讓訓練吞吐慢 16–19%。</p>

<p class="tiny muted" style="margin-top: 0.3rem">R2-L 的對照組 · 2.5B tokens · 各 2 個 seed · 門檻由 9 組各 2 個 seed 估出</p>

<!--
這一頁回答：最好的正規化配方，到底比原版 AoE 好多少？

先講為什麼不能直接用上一頁的數字：60 組都只跑一個 seed，前三名無崩潰組彼此只差 0.0005，完全在雜訊裡。後來在下一個實驗裡，我們把這些配方的對照組補到 2 個 seed，這一頁用的是那裡的平均。

看圖：原版 AoE 加 Aux loss 是 3.2319，act 節點加分位數加 bias 是 3.2297，差 0.0022，正規化略低一點。

[click] 灰色帶是雜訊門檻，正負 0.0054。它是這樣來的：這批實驗有 9 組各跑了 2 個 seed，合起來估出 seed 之間的標準差 0.00269，門檻取它的兩倍。差距要超過它才算真的差異。0.0022 在帶子裡，所以是「沒觀察到差異」，不是「證明一樣好」。而且這個配方要多花 9% 的 FLOPs，訓練吞吐降 16 到 19%。

[click] 再把 `B1` 放上來：3.2133。最好的正規化配方和它差大約 0.016 nats，這是 3.2297 減 3.2133 算出來的。注意 `B1` 這個數是 2.5B、單一 seed，所以它是參考位置，不是嚴格的配對比較；不過 0.016 大約是門檻的三倍，方向是清楚的。

小結：分數正規化處理了專家平均出價不同的問題，但沒有補回和 `B1` 的差距。

下一個修法換一個角度：打分看到的和計算用的不一致。
-->

---

# 如果專家只用它被打分的那段資訊計算呢？

<div class="ch4-two">
<div>
  <p>原版 AoE 用壓縮後的 xAₑ（128 維）打分，入選後 up 分支卻讀完整的 x（768 維）。分數看到的，和專家實際用來計算的，不是同一份東西。</p>
  <p>這個修法讓 up 分支改讀 xAₑ：打分看到什麼，計算就只用什麼。</p>
  <p>up 分支變小，參數會變少，所以比兩種寬度（專家中間層的神經元數）：</p>
  <div class="ch4-w">
    <span>寬度 512</span><span>和原版一樣寬，總參數少 126M</span>
    <span>寬度 832</span><span>加寬到總參數和算力都與原版完全相同</span>
  </div>
</div>
<SwigluExpert vt="swiglu" :width="380" node="down" mod="lowrank-up" bare />
</div>

<p class="tiny muted" style="margin-top: 0.8rem">R2-L · 2.5B tokens · 2 seeds · 各套用上一段 3 個不崩潰的配方：Aux loss；act + 分位數 + bias；down + 只減平均 + bias</p>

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
  <li v-click="1">也更容易崩潰：act + 分位數配方的 4 個 run 都在第 0 層短暫崩潰，同配方的原版不會。</li>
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

[click] 另一個代價是更容易崩潰。act 加分位數的配方，4 個 run 全部在第 0 層短暫崩潰，MaxVio 到 4.7 到 5.8，訓練結束時恢復。同配方的原版對照組 MaxVio 最高只到 2.2 左右，沒有崩潰。down 只減平均的配方在實際路由下沒有崩潰，但檢查時把 bias 拿掉，4 個 run 全部在第 0 層崩潰，所以它是靠 bias 撐住的。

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

<p class="small" style="margin: 0.8rem 0 0">先用 2.5B tokens 試跑時，UoE 比原版 AoE 還差，達到我們事先訂的門檻，所以改用 10B tokens、2 個 seed 確認。所有設定都沒有崩潰。10B 的 seed 雜訊門檻約 0.003 nats。</p>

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
    { id: 'linear', label: '線性 router，選法與平衡換成 UoE 的', sub: '算力 ±0%', value: 0.0029, tone: 'blue', step: 1 },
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

下一頁收束架構補救。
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
  <p>還有一條線沒收：前面修好崩潰的原版 AoE 已經加了 Aux loss，10B 訓練到一半時，第 0 層的 MaxVio（最忙專家超出平均多少）仍升到 2.3–4.3。</p>
  <p>平衡目標本該把負載拉平，卻沒拉平。所以下一個問題和打分無關：平衡目標本身怎麼推 router，換一個更直接量負載的目標會不會更好？</p>
</div>

<style>
.ch4-sum { display: grid; grid-template-columns: 10.5rem 1fr; column-gap: 0.8rem; row-gap: 0.5rem; margin-top: 1rem; font-size: 19px; line-height: 1.4; }
.ch4-sum > span:nth-child(odd) { font-weight: 600; }
.ch4-next { margin-top: 1rem; padding-top: 0.8rem; border-top: 1px solid var(--viz-grid); font-size: 18px; }
.ch4-next p { margin: 0 0 0.4rem; }
</style>

<!--
收束架構補救：在我們的架構和訓練配方下，三個修法都沒有讓等算力的自主路由接近 `B1`。

分數正規化處理了專家平均出價不同的問題，但最好也只是和 Aux loss 打平，還落後 `B1` 約 0.016，而且更貴。讓專家只用低秩向量計算，處理了打分和計算的不一致，結果六組全部變差。UoE 是最接近的，但 10B 仍落後 0.018，而且主要是拿掉真的共享專家造成的。

所以我們暫時收尾純自主路由作為最終模型候選的評估。要強調：這是「在 S-scale 下沒觀察到優勢」，不是證明這個方向不可行。

[click] 不過在追原版 AoE 的過程中，還有一條線沒收。前面講過，原版 AoE 加了 Aux loss 係數 0.01，10B 訓練到一半時，第 0 層評估時的 MaxVio 到了 2.3 到 4.3，也就是最忙的專家遠比平均忙。Aux loss 本來就是為了把負載拉平，它卻沒拉平。

這讓我們開始懷疑，問題不只在打分，也在平衡目標本身。這是一個獨立的問題：不管 router 怎麼打分，平衡目標都會推它。下一章就從這裡開始：我們換了一個更直接量負載的平衡目標，結果反而更差，為什麼？
-->
