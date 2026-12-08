# Mixture of Experts Routing 研究週報規劃（90–120 分鐘深度 Seminar 版）

> **適用對象**：Cerulean Labs 內部研究者（各人研究方向獨立，預設**沒有 MoE routing 的 shared context**）
> **資料來源**：Notion [Experiments for Mixture of Experts](https://app.notion.com/p/cerulean-dot-works/Experiments-for-Mixture-of-Experts-42aaca4a7ce280cba299e7258e45cb1c)（共 **28 組實驗 + 6 組跨實驗分析**，含 2026-12-08 完成之 `R2-BC`、`R2-B2`–`R2-B7` 與 `R2` 等算力重跑，以及部分完成之 `R2-H2`）
> **敘事參考**：《Seen Through Geometry》之「心智模型先行 → 量尺與對照組校準 → 問題驅動的因果檢驗 → 誠實邊界與下一步」節奏
> **語氣與查核標準**：克制、去修辭化、只陳述數據支持之結論；明確區分「描述性診斷」與「因果介入」、「未觀察到差異」與「等價／證偽」

---

## 一、核心敘事原則與定位對齊

### 1. Stage 1 的敘事邊界
- **一句話定位**：Stage 1 是一組**供內部研究使用的基礎對照與方向探勘實驗（internal foundational sweep）**，目的是建立共享比較座標系（以 `B1` 為主基準，搭配 `B0` 與非學習對照組 `F1`、`F2`）、校準訊噪比足夠的評測指標，並為 Stage 2 找出值得深挖的問題起點。
- **它不是什麼**：**不是對外發表等級的嚴格橫評**，也**不是對各研究方向的最終定論**（部分非錨點方法刻意簡化實作，或存在已知條件限制，例如 `A1`/`C1` 推論期實際激活專家數低於 $k=4$）。
- **推論紀律**：嚴格區分「在 Stage 1 基準設定下未觀察到優勢」與「已被證偽」；並明確標示所有實驗皆建立於 **S-scale（10B / 2.5B tokens）**，不直接外推至大尺度 MoE。

### 2. 借鏡《Seen Through Geometry》的四項敘事安排
1. **心智模型先行**：不堆砌文獻回顧，先用一張 5 旋鈕架構圖與少數核心公式讓非 MoE 同事 5 分鐘內建立共同語言。
2. **把「量尺校準與抓漏」當成敘事的一部分**：如同《Seen Through Geometry》花篇幅說明「為什麼不能只比 Floor、必須加 permutation control」，本報告交代「為什麼放棄下游 bpb、改用 41.8M held-out LM loss（$F: 0.6 \to 200$）」以及「為什麼 `R2-H` 的 M8 validity gate 在 L0 失敗，促使我們補做 `R2-H2` fp32 真實重跑」。
3. **重排 Stage 2 順序以利跨領域理解**：
   - 先講 **前提檢驗（`R2-E` → `R2-H` → `R2-H2`）**，再講 **架構補救（`R2-N` → `R2-L` → `R2-U`）**：先讓聽眾看見 AoE 的兩個本質限制（尺度偏移與 direction-blind），後面看分數正規化、全低秩輸入與 UoE 時更容易理解設計動機與結果。
   - 最後呈現 **平衡機制檢驗（`R2-B` → `X6` → `R2-BC` + `R2-B2`–`R2-B7`）**：這條支線初步定位了軟負載代理在訓練時輸給 Aux 的來源、排除了幾個直覺假說，並收斂到一個待 8-seed 確認的候選修正（`hard-STE + midpoint`）。
4. **每個實驗都同步標註限制與待驗缺口**：不把 screening-level（2–4 seeds）結果寫成定案，不跨硬體或跨不同 seed 數量做不嚴謹對比。

---

## 二、整場報告總覽（8 章架構，約 60–75 頁投影片）

| 章節 | 標題 | 敘事功能 | 涵蓋實驗／分析 | 預估頁數 |
|---|---|---|---|---:|
| **Ch 0** | 開場：三個問題與整週地圖 | 一頁建立直覺、說明整場結構與核心結論邊界 | 全域總覽 | 2–3 頁 |
| **Ch 1** | 共同語言：MoE Routing 的五個旋鈕與評測量尺 | 讓跨方向同事理解 MoE、`B0` vs `B1`、S-scale 平台與 held-out 量尺 | `B0`, `B1`, 評測校準 | 6–7 頁 |
| **Ch 2** | Stage 1：建立座標系、全局觀察與 R2 異常 | 交代 Stage 1 定位、完整整理 `X1–X5`，收束到 `R2` 的崩潰修復與等算力結果 | Stage 1 14 組 + `X1–X5` + `R2` 追蹤 | 12–14 頁 |
| **Ch 3** | Stage 2 (一)：檢驗 AoE 核心前提——Norm 越大是否代表幫助越大？ | 零樣本探針 → 拆解「大小 vs 方向」→ 發現線性近似失效 → fp32 真實重跑 | `R2-E`, `R2-H`, `R2-H2` | 11–13 頁 |
| **Ch 4** | Stage 2 (二)：架構與工程改進能否補救 Expert Autonomy？ | 實測三路改進（分數正規化、全低秩輸入、ACL'26 UoE）與階梯拆解 | `R2-N`, `R2-L`, `R2-U` | 10–12 頁 |
| **Ch 5** | Stage 2 (三)：平衡機制的意外——為何較準的 Soft-load 反而較差？ | 交代 Aux 共變異數、Soft-load 校準、`R2-B` / `R2-BC` 結果與 `X6` 六假說框架 | `R2-B`, `R2-BC`, `X6` | 7–8 頁 |
| **Ch 6** | Stage 2 (四)：六大假說的篩選結果與 `R2-B2` 修正 | 逐一檢視 `R2-B2`–`R2-B7`：排除 H2/H3/H5、釐清 H6、H4 定位至 L1–11、H1 修補 Soft-load 退步 | `R2-B4`, `R2-B3`, `R2-B6`, `R2-B7`, `R2-B5`, `R2-B2` | 11–13 頁 |
| **Ch 7** | 總結：方法論觀察、已知限制與下一步 | 3 個跨方向方法論觀察、明確證據邊界、下週驗證優先順序 | 全週總結 | 4–5 頁 |

---

## 三、逐章詳細規劃

### Ch 0｜開場：三個問題與整週地圖

- **這一段的意義**：開頭 3 分鐘定錨研究問題與報告結構，讓不同研究方向的同事清楚知道每章各自在回答什麼。
- **預計怎麼補 Context**：
  - 用一句白話定義 Sparse MoE：把單一 FFN 拆成 $E$ 個子專家，每個 token 每層只啟用 $k$ 個；負責分派的元件稱為 `router`。
  - 列出貫穿整場的**三個核心問題**：
    1. **學一個 router 到底值多少？**（建立比較座標系）
    2. **把 router 移除、讓專家依自身激活強度（activation norm）自我選擇（Autonomy-of-Experts）是否可行？**（前提檢驗 + 架構補救）
    3. **在 AoE 上改用更直接量測 top-$k$ 負載的平衡目標（Soft-load CV²），為什麼品質反而低於傳統 Aux loss？**（機制拆解）
  - 放一張四階段路線圖，並先給出克制的總結預告：在 S-scale 設定下，純等算力的自主路由未能追上線性 router，且機制檢驗指出激活 norm 主要追蹤輸出大小而非方向；而在追查平衡機制時，我們發現 Soft-load 的退步主要指向前向軟目標，改用硬計數前向（`hard-STE + midpoint`）在 4-seed 篩選中可修補這段退步，但對 `Aux 1e-2` 仍待 8-seed 確認。
- **建議版面**：`cover` → `three-cards`（三個問題）→ `figure`（整週研究路線圖）。

---

### Ch 1｜共同語言：MoE Routing 的五個旋鈕與評測量尺

- **這一段的意義**：替沒有 MoE shared context 的同事建立最小必要工具箱，先把架構、符號、平衡指標與評測量尺講清，後面各章不再反覆打斷。
- **預計怎麼補 Context**：
  1. **一張圖看懂 MoE Block 的 5 個旋鈕**：
     - **Layer 骨架（DeepSeekMoE layout）**：32 個細粒度路由專家（SwiGLU，寬 512）＋ 1 個常駐 Shared Expert（寬 512），每 token 選 Top-4。
     - **旋鈕 1 Scoring**：替 32 位專家打分（`softmax` vs `sigmoid` vs `√softplus`）。
     - **旋鈕 2 Selection**：誰選誰、選幾個（Token-choice Top-$k$、Expert-choice、Dynamic-$k$）。
     - **旋鈕 3 Combine Weights**：選中 4 位後如何加權合併輸出（Top-$k$ 內重新正規化 vs 不正規化）。
     - **旋鈕 4 Load Balancing**：防止所有 token 集中到少數專家（**routing collapse**）。
       - 定義兩個共用平衡指標：**`MaxVio`** $= \max_e(\text{load}_e / \overline{\text{load}} - 1)$（越低越平衡；32 專家 Top-4 全擠進 4 位時為 `7.0`），以及 **`Hard-load CV²`** $= \operatorname{Var}(\text{load})/\overline{\text{load}}^2$（0 代表完全均勻）。
     - **旋鈕 5 Learning Signal & Router–Expert Relation**：Router 靠什麼梯度更新？是否與專家能力對齊？
  2. **兩個基準對照（`B0` vs `B1`）**：
     - **`B0`（Switch / GShard 經典配方）**：`softmax` 打分 + **Aux loss**（$\mathcal{L}_{\text{aux}} = \alpha E \sum_i f_i P_i$），平衡梯度直接進入 router 權重。
     - **`B1`（DeepSeek-V3，主基準）**：獨立 `sigmoid` 打分 + **Loss-free bias**——選 Top-4 使用 `score + bias`，但 combine weights 不加 `bias`；每步以 `bias += rate * sign(mean - load)` 更新，不傳平衡梯度進 router。
     - *註*：`B0` 相對 `B1` 同時改動了兩項（scoring 與 balancing）。
  3. **統一 S-scale 實驗平台**：
     - 12 層 MoE decoder，$d=768$，詞表 128,256；`B1` 為 **583.65M 總參 / 187.27M 激活參 / 1.3501 GFLOPs/training token**（12 層 router 共 295K 參數，佔總參 0.05%）。
     - 資料：Lab 7 混料（`fit-code5-30b-m5`，12 大來源）；Global batch 524,288 tokens（`seq_len=4096`），WSD schedule，**Muon**（decoder 內 2D 矩陣，預設含 router）+ **AdamW**，muP 初始化。
     - 預算分層：**2.5B tokens（4,768 steps）** 做超參掃描與 Stage 2 機制對照；**10B tokens（19,073 steps，2 seeds 同資料順序）** 做主比較。
  4. **評測量尺校準（為什麼改用 held-out LM loss？）**：
     - 原用 Flock 下游英文套件（3 組 accuracy `qa_rc / basic_skills / mmlu` + 3 組 `bpb`）。在 S-scale 上 accuracy 貼近盲猜，`mean bpb` 的 seed SD 高達 **`0.011`（ANOVA $F \approx 0.6$）**，11 個學習 router 無法拉開差異（與 held-out loss 排序相關 `−0.02`）。
     - 改採 **41.8M held-out LM cross-entropy loss（nats/token，85,479 份同分布文件）** 後，pooled seed SD 降至 **`0.0015 nats`（$F \approx 200$，paired sampling SE `0.00012`）**，2-seed 均值差超過 **`~0.003 nats`（$|z|>2$）** 即超出種子雜訊。
- **建議版面**：`figure`（MoE 5 旋鈕架構圖）→ `two-cols-callout`（`B0` vs `B1`）→ `default`（S-scale 規格表）→ `figure-side`（`bpb` $F=0.6$ vs `held-out loss` $F=200$）。

---

### Ch 2｜Stage 1：建立座標系、全局觀察與 R2 異常

- **這一段的意義**：依循 Stage 1 定位（座標系與起點，而非嚴格排名），透過 `X1`–`X5` 呈現全局觀察與已知限制，最後聚焦到 Stage 2 的研究起點 `R2`。
- **預計怎麼補 Context**：
  - 開章先放 **Stage 1 定位與邊界卡**（建立座標系、區分「未觀察到優勢」與「證偽」、限定 S-scale 10B）。
  - 將 14 個方法掛回 Ch 1 的 5 個旋鈕分成 5 群，簡要交代設計動機與實作簡化／caveats：
    - *Gating & Optimizer*：`B1`（主基準）、`B0`（softmax+aux）、`B2`（DeepSeek-V4 `√softplus`，省去 seq-wise balance loss）、`O1`（僅 router 改 AdamW，訓練前半段 L0 出現暫時飽和 MaxVio=7 後恢復）。
    - *Non-learned / Geometric Controls*：`F1`（token-id hash，無上下文）、`F2`（凍結隨機 router + loss-free bias）、`R3`（Online K-means 無梯度幾何分群，省略原論文 sign bias）。
    - *Differentiable Routing*：`D1`（Default MoE：前向稀疏、反向以專家輸出 EMA 補 dense router gradient；採 backward-only 簡化實作且 L0 無偏置路由飽和）、`D2`（ReMoE：`ReLU(z)>0` 取代 top-$k$，以動態 L1 懲罰控制平均 $k=4$）。
    - *Who Chooses & Dynamic-$k$*：`C1`（Expert Choice + 推論期因果 MLP 預測器）、`A1`（Top-$p$ 動態選專家）、`A2`（4 個零算力 Null Experts 搭配 $k=5$，附加非原論文 per-layer `null_bias` 控制器）。
    - *Router–Expert Coupling*：`R1`（`B1` + ERC loss，以加噪 router 行向量作 proxy token 過專家）、**`R2`（Autonomy-of-Experts，移除 router）**。

#### Stage 1 全體 14 組參考座標（10B tokens，2-seed 均值）

| 排名 | 代號 | 名稱 | Held-out Loss (nats, ↓) | Δ vs B1 ($z$) | Global MaxVio (最差層) | 實際激活 $k$ | 已知限制 / 現象備註 |
|---:|---|---|---:|---:|---:|---:|---|
| 1 | `A2` | Null experts ($n=4, k=5$) | **2.9985** | −0.0031 (−2.0) | 0.070 (0.113) | 3.99 | 附加 `null_bias` 控制器；分配幾乎均勻（4.0±0.45）；與 B1 處於雜訊邊緣，下游 bpb 未重現領先 |
| 2 | `R1` | B1 + ERC loss | **3.0014** | −0.0001 (−0.1) | 0.118 (0.154) | 4.00 | Hinge ($\alpha=1$) 在 debug run 約第 30 步即歸零，訓練期幾乎不活化 |
| 3 | **`B1`** | **Sigmoid + loss-free bias（主基準）** | **3.0016** | **0.0000 (0.0)** | **0.079 (0.112)** | **4.00** | 主座標錨點；下游 mean bpb 最低（1.2696） |
| 4 | `O1` | Router on AdamW ($10^{-3}$) | **3.0036** | +0.0020 (+1.3) | 0.080 (0.111) | 4.00 | 訓練前半段 L0 暫時飽和（27–33% 記錄步數 MaxVio=7）後恢復；`3e-3` 出現 loss spike / 崩潰 |
| 5 | `B0` | Softmax top-k + aux ($10^{-2}$) | **3.0036** | +0.0020 (+1.3) | 0.065 (0.190) | 4.00 | 單 batch 平衡優於 B1（0.138 vs 0.210），與 B1 品質平手 |
| 6 | `B2` | Sqrt(Softplus) gating | **3.0044** | +0.0028 (+1.9) | 0.204 (0.298) | 4.00 | B1 sigmoid 在 S-scale 幾乎未飽和（0.13% $\|z\|>4.6$），反飽和特性未受考驗 |
| 7 | `D1` | Default MoE (dense grad) | **3.0112** | +0.0097 (+6.4) | 0.076 (0.137) | 4.00 | Backward-only 簡化實作；seed0 訓練中 33–38% 步數 L0 飽和（MaxVio=7），結束時無偏置 L0 仍為 7，僅靠 bias 維持平衡 |
| 8 | `D2` | ReMoE (ReLU routing, $\alpha=1.1$) | **3.0124** | +0.0108 (+7.2) | **1.054 (2.011)** | 4.02 | 最不平衡（41–51/384 專家低載）；算力後重（L1=1.3 → L11=7.6），14% 位置開 0 專家 |
| 9 | `C1` | Expert Choice + causal predictor | **3.0129** | +0.0113 (+7.6) | 0.111 (0.435) | **3.50** | 推論實際激活低於 $k=4$ 約 **12.5%**；另加 4.92M 預測器參數 |
| 10 | `A1` | Top-$p$ routing ($p=0.47$) | **3.0201** | +0.0186 (+12.4) | 0.235 (0.337) | **3.52** | 推論實際激活低於 $k=4$ 約 **12%**（訓練中 $k$ 從 4.2 漂至 3.5）；算力前重（L0=7.6 → L11=2.1） |
| 11 | **`F2`** | **Frozen random router (`std 0.1`)** | **3.0316** | **+0.0300 (+20.0)** | 0.109 (0.174) | 4.00 | 非學習對照錨點（`std 0.02` 時為 3.0533）；專家適應出高於 B1 的 coupling（0.516 vs 0.478） |
| 12 | **`R2`** | **Autonomy-of-Experts (no router)** | **3.0321** | **+0.0306 (+20.4)** | **0.685 (7.000 L0)** | 4.00 | Stage 2 起點；Stage 1 改用 softmax+bias 導致 L0 永久崩潰；+9.7% FLOPs 且 −15% 總參 |
| 13 | `R3` | Online K-means router | **3.0407** | +0.0391 (+26.1) | 0.675 (1.009) | 4.00 | 省略原論文 sign bias；hidden state 強烈各向異性，每層皆有近乎重複的 centroid 對（$\cos>0.997$），劣於 `F2` |
| 14 | **`F1`** | **Token-id hash routing** | **3.1080** | **+0.1065 (+71.0)** | **0.007 (0.007)** | 4.00 | 最低錨點；近乎完美平衡但無上下文 |

#### 五組跨實驗分析（`X1`–`X5`）的核心觀察
1. **`X1`（學習 router 的邊際收益）**：
   - `B1` (`3.0016`) 領先 `F2 std 0.1` (`3.0316`, `+0.030, z=+20`) 與 `F1` (`3.1080`, `+0.107, z=+72`)，遠超過頂尖學習 router 之間的間距（Top-6 約落於 `±0.003` 內）。
   - 三項細節：(a) `F2` 將 `init_std` 從 `0.02 → 0.1` 降低 `0.0218 nats`（約追回 `0.02` 差距的 42%）；(b) 無梯度跟隨資料的 `R3` 劣於固定隨機投影 `F2`（`+0.0091, z=+6.2`）；(c) 未學習的懲罰在各領域大致均勻（code/math 至多略大），偏離最明顯的是模板化指令 `tulu_flan`（`stackexchange`、`reddit` 亦有顯著偏離）。
2. **`X4`（動態算力的實際流向）**：
   - **沒有任何 dynamic-$k$ 方法將主要算力分配給高 entropy（困難）token**：前 10% 最高 entropy 位置僅分得 **9.7–10.9%** 算力（均勻為 10%；`A1` 呈負相關 $\rho=-0.27$，給高 entropy 句尾標點最少專家）。
   - 各方法跨 seed 高度一致（Pearson `0.86–0.94`），但各自沿不同軸分配，彼此相關性不一（`A1` vs `A2` `−0.53`，`C1` vs `A2` `+0.60`）：`A1`/`D2` 追隨**字詞稀有度**、`C1` 追隨**文件位置**（BOS 8.0 → 後段 3.3）、`A2` 接近均勻。
   - 算力未對齊之校正：`A1 (3.52)` 與 `C1 (3.50)` 均低於 $k=4$；同 ~3.5 算力下 `C1` 優於 `A1` `0.0072`（$z=4.8$），同 ~4.0 算力下 `D2` 劣於 `B1` `+0.0108`（$z=7.1$）。
3. **`X2` & `X3`（路由診斷與 Misrouting）**：
   - `X3`（16,384 tokens × 12 層 × 64 組等-$k$ 替代路線（32 組隨機 + 32 組單專家替換，逐層）完整重跑）：**85–91%** 的 token-layer 存在使 loss 降低 $>0.01$ nats 的替代路線；對 `B1` 而言，有 **43.9%** 的隨機等-$k$ 路線優於 router。
   - **兩項需謹慎解讀的現象**：
     - Raw oracle gap 無法用來衡量路由好壞，甚至在較差模型上更小（`R2 0.197`, `F1/F2 0.202` vs `B1 0.237`），因為它主要反映專家分化敏感度；`D1` 表面 gap 較小幾乎全來自 L0 飽和（排除 L0 後與 `B1` 接近平手）。
     - 跨 14 組沒有任何單一診斷能穩健預測 held-out loss（`coupling`, `flip_rate`, `mi_source`, `ept_cv`, `oracle_gap`, `MaxVio` 之 CI 皆跨 0）。唯一 CI 不含 0 的 `swap_win`（$\rho=-0.54$，方向為「較佳模型對單一專家替換較不敏感」）亦屬**脆弱訊號**：限定 fixed-$k$ 或排除 `R2` 後即跨過 0，且凍結 `F2` 為反例。
4. **`X5`（Balance vs Quality Frontier）**：
   - 在學習 router 間**未觀察到 balance–quality trade-off**（12 組學習 router 中，不平衡與較高 loss 正相關，global MaxVio $\rho=+0.67$，主要由 `R2`/`R3`/`D2`/`A1` 帶動）；`B0` 單 batch 平衡明顯優於 `B1`（`0.138` vs `0.210`）且品質平手；`X5` 同時揭露 `R2` 的 L0 永久崩潰（`MaxVio = 7.0`）。

#### 銜接 Stage 2：`R2` (Autonomy-of-Experts) 的崩潰修復與等算力對照
- **補齊 AoE 結構（引入「Pause Node」概念）**：
  - 核心作法：移除 router，讓每位專家在計算中途的某個**暫停節點（Pause Node）**停下來，取出激活的 L2 norm 當分數，挑 Top-4 後才讓入選專家算完剩餘部分。
  - 原論文為了讓全體專家試跑夠便宜，將 gate 矩陣低秩分解成 $W_g = A_e(768\to r)\cdot B_e(r\to 512)$，在最前端切出暫停點 **`down` ($xA_e$)**，以 $\|xA_e\|_2$ 選 Top-4。
  - 結構限制：在 $E=32, k=4$ 下要同時對齊總參與 FLOPs 數學上需要 $r=1$，因此 `r=128` 實際多花 **+9.7% FLOPs** 卻少 **15% 總參**。
- **L0 崩潰成因與修復**：Stage 1 改用 `softmax + bias`（無平衡梯度），step ~2,850 起一位專家 norm 領先（17.6 vs 同儕 6–15），step 4,750 後升至 56–61（同儕 2–30）致 softmax 飽和，訓練期靠 sign bias 輪替掩蓋、eval 凍結鎖死 4 專家。2.5B 修復實驗顯示單純改用 `logitbias` 仍崩潰，改回原論文 **`aux 1e-2`** 才消除崩潰。
- **修復後的 10B 結果**：無崩潰的 `aux 1e-2` 10B 均值為 **`3.0328`**，與崩潰原版 **`3.0321`** 基本打平（Δ `+0.0007`, $z=+0.5$）——顯示 L0 崩潰並非 `R2` 落後 `B1`（`+0.031`）的主因。（同時觀察到 10B 中期 step 4.7k–10.5k L0 eval MaxVio 曾達 `2.3–4.3`，成為 Ch 5 `R2-B` 的動機。）
- **等算力對照組（2026-12-08，8 runs）**：拿掉 `r=128` 的 +9.7% FLOPs 優勢後：
  - **Arm A（`r=64`, 10B，等 FLOPs/tok +0.6%，代價為 −21% 總參 `464M`）**：orig **`3.0357`**（無 L0 崩潰）/ aux **`3.0375`**（落後 B1 `+0.034–0.036`）。
  - **Arm B（`r=128`, 9.12B，等總 FLOPs，代價為 −8.8% tokens）**：orig **`3.0451`** / aux **`3.0427`**（落後 B1 `+0.041–0.044`；相對 `3.0321` 的 `+0.0129` 符合 token 縮減的對數線性預測 `+0.0133`）。
  - 在兩種等算力定義下，`R2` 皆略劣於凍結隨機 `F2`（`3.0316`）。
- **轉場問題**：*既然主因既非 L0 崩潰、也非算力不足，AoE 的效能落差究竟來自核心前提不成立，還是架構實作細節？* → 進入 Ch 3。

---

### Ch 3｜Stage 2（一）：檢驗 AoE 核心前提——Norm 越大是否代表幫助越大？

- **這一段的意義**：直接檢驗 AoE（與 ERC、UoE 共用）的底層假設——「專家內部激活 norm 越大，代表它對該 token 貢獻越大」，同時將 **SwiGLU 專家的 5 個 Pause Nodes** 建立為貫穿 Ch 3–Ch 4 的共用視覺圖。
- **預計怎麼補 Context**：
  1. **核心視覺母題：SwiGLU 專家的 5 個 Pause Nodes（+ 低秩 `down`）——「試跑成本 vs 資訊完整度」權衡圖**：

     | 節點（由左至右） | 數學式 | 直覺意義 | 試跑成本 vs 資訊完整度 | 出現於哪些實驗 |
     |---|---|---|---|---|
     | *(`down`，低秩版)* | $x A_e$ | 低秩壓縮後的 gate 前半段 | 最便宜，但經過 rank-$r$ 壓縮、尚未過非線性 | `R2`, `R2-N`, `R2-L`, `R2-H/H2` |
     | **1. `gate`** | $x W_g$（低秩版 $xA_eB_e$） | Gate 分支線性投影 | 便宜；只看線性匹配、不知開關是否被 SiLU 關掉 | `R2-E`, `R2-N`, `R2-H/H2` |
     | **2. `up`** | $x W_{up}$ | Up（值）分支線性投影 | 便宜；與 `gate` 平行，看準備輸出什麼值 | `R2-E`, `R2-H` |
     | **3. `act`** | $\text{SiLU}(x W_g)$ | Gate 過完非線性激活 | 中等；反映哪些神經元實際開啟 | `R2-E`, `R2-N`, `R2-H/H2` |
     | **4. `inter`** | $\text{SiLU}(x W_g) \odot x W_{up}$ | Gate 與 Up 相乘後的中間層 | 偏貴（兩分支皆需計算）；**這也是 UoE (`R2-U`) 取前 16 維評分的位置** | `R2-E`, `R2-U`, `R2-H` |
     | **5. `out`** | $W_{down}(\text{SiLU}(x W_g) \odot x W_{up})$ | 專家最終輸出（上界參考） | **最貴**（全體專家算完，失去稀疏意義），僅作為資訊最完整時的參考 | `R2-E`, `R2-H` |

     - **視覺設計（Slidev `clicks`）**：在同一張 SwiGLU 計算圖上，讓「暫停切線（Pause Line）」由左向右依序經過 `gate` → `up` → `act` → `inter` → `out`；左側著色表示「所有 $E$ 位專家都必須試跑的成本」，右側灰階表示「只有 Top-$k$ 入選專家才需算完的部分」。
  2. **一階效用公式（`R2-H`）**：以單次 backward 取得 MoE 層輸出（residual add 前）的完整序列 loss 梯度 $g_t = \partial L/\partial y_t$，定義專家 $e$ 對 token $t$ 的一階效用：
     $$u_{t,e} = -\langle g_t, E_e(x_t)\rangle = \|g_t\| \cdot \underbrace{\|E_e(x_t)\|}_{\text{Large（輸出大小）}} \cdot \underbrace{\cos\theta_{t,e}}_{\text{Right（方向對齊）}}$$
     因為 $xA_e$ 本身就是 gate 的前半段，norm 大自然容易使 $\|E_e\|$ 大；AoE 的前提關鍵在於 norm 能否預測方向 $\cos\theta > 0$。
  3. **另兩條分析公式**：
     - **雙因素分解**：$n_{t,e} = m + a_e + b_t + c_{t,e}$，區分與內容無關的 per-expert 偏移 $a_e$ 與真正的 token 交互訊號 $c_{t,e}$。
     - **Combine-weight 梯度路徑**：$\frac{\partial L}{\partial n_{t,e}} = -w_{t,e}(u_{t,e}-\bar u_t)$，以及權重尖銳化壓力 $\frac{\partial L}{\partial c} = -\operatorname{Cov}_w(u,n)$。

#### 實驗 1：`R2-E` — 零樣本拔掉預訓練 MoE 的 Router（5 個 Pause Nodes 對照）
- **方法**：凍結預訓練權重，移除每層 router，依序在 **5 個 pause nodes（`gate` / `up` / `act` / `inter` / `out`）** 以 fp32 L2 norm 透過各模型原生 softmax + top-$k$ 管線路由，另加**均勻隨機路由（$1/k$ 權重）**作對照。
- **核心對比數據**：

| 預訓練模型 ($E / k$) | 原 Router (MMLU) | 5 個 Pause Nodes Held-out Loss (`gate` → `up` → `act` → `inter` → `out`) | 隨機路由 | 最佳 Recall@$k$ (隨機) | Load Max/Mean |
|---|---|---|---|---|---|
| **Mixtral-8x7B** (8 / 2) | **1.928** (56.4%) | `2.520` → `2.338` → `2.122` → `2.108` → **`2.087`** (93% MMLU 保留) | 3.682 (+1.75) | 0.716 `act` (0.25) | 1.47–1.85 |
| **OLMoE-1B-7B** (64 / 8) | **2.345** (45.6%) | **`12.159`** → `12.174` → `12.804` → `13.069` → `13.491` (MMLU ~25%) | **9.156** | 0.251 `out` (0.125) | 6.61–7.56 |
| **Qwen3-30B-A3B** (128 / 8) | **2.281** (60.8%) | **`12.313`** → `13.419` → `15.672` → `15.069` → `14.088` (MMLU ~25%) | **8.977** | 0.341 `gate` (0.0625) | 11.19–15.01 |

- **結果與誠實邊界**：
  - Mixtral 重現 AoE 論文（93% MMLU、優於隨機 1.2–1.6 nats，且節點越靠後越準），確認實作管線無誤。
  - OLMoE 與 Qwen3 在 5 個節點全部崩潰至盲猜水準，held-out loss 甚至高於均勻猜字表，並比隨機路由差 3.0–6.7 nats。
  - **Caveats**：(1) 隨機組用平坦 $1/k$ 權重，norm 組用 softmax(norms)（Mixtral 與 Qwen3 的 top-1 權重達 0.7–0.8），因此「劣於隨機」混合了「選錯專家」與「權重過度集中」兩個因素；(2) Mixtral 與 OLMoE/Qwen3 同時存在粒度、$k$、模型規模與訓練配方差異，此結果與粒度假說相容但非單變因驗證。

#### 實驗 2：`R2-H` — 一階效用解剖（17 個 S checkpoints + 3 預訓練模型 + `nowgrad` 訓練組）
- **方法**：於 S 模型（65,536 held-out tokens + 互斥 64k 算 $\mu_e/\sigma_e$）與預訓練模型（16k + 互斥 16k）計算 M1–M7 指標與 2,000 次 document bootstrap；**S 模型另內建 M8 validity gate**（2,048 targets × 112 swaps fp32 真實重跑，M8 $<0.5$ 的層排除於判決；開發期同步發現 bf16 重跑捨入雜訊與訊號等大，必須用 fp32）。
- **核心結果與細緻 caveats（Q1–Q5）**：
  1. **Q2（Large vs Right）**：S 模型（`R2 10B` `down` 10/11 層、`act` 9/11 層；`gate` 節點則混雜）與三預訓練模型（OLMoE 13–15/16、Qwen3 33–45/48、Mixtral 28–32/32）多為 **direction-blind**——norm 與 $\|E_e\|$ 高度相關（如 L0 `act` $\rho=0.959$），但與 $\cos\theta$ 相關接近 0（`−0.001`）。*誠實補充*：在此一階指標下，就連 `B1`（7/11 層）與 `F2`（10/11 層）router 也被歸類為 direction-blind。
  2. **Q1（Calibration）**：L0–L10 前提多不成立（成立處 M1 僅 `+0.002 ~ +0.004`），L11 多數模型與節點皆為負（`R2 10B down` `−0.035`、`B1 router` `−0.024`）；AoE norm 幾乎未贏過 `B1` router，M6 $\approx 0$。
  3. **Q3 & Q5（解釋 `R2-E` 差異）**：訓練後的 AoE 在路由節點多數層並非 offset-dominated（如 `R2 10B` `down` 的 $\operatorname{Var}(a_e)/\operatorname{Var}(c_{t,e}) \approx 0.08–0.15$；`R2-N` 部分配置例外）；但在預訓練模型中，**OLMoE (`gate` 11/16) 與 Qwen3 (`gate` 41/48) 嚴重 offset-dominated，而 Mixtral 不是（僅 1–3/32）**，去中心化後 OLMoE/Qwen3 的 top-$k$ 召回比隨機提升 `+0.063 ~ +0.113`（Mixtral 僅 `+0.014 ~ +0.023`）。
  4. **Q4（`nowgrad` 因果消融，2.5B × 2 seeds）**：對 combine weights 加 stop-gradient 後，held-out loss 惡化 **`+0.1081 nats`（`3.3400` vs `3.2319`）**，無崩潰。*Caveats*：(a) 切斷 combine-weight 梯度同時也會切斷經由 $x$ 回傳給前層的這條梯度路徑；(b) 唯一四組皆通過 M8 的 L11 呈現 `"partial"`，且 `nowgrad` 的相關度反而比控制組不那麼負。
  5. **方法論限制（引出 `R2-H2`）**：M8 在 L11 全過（0.84–0.97），L5 除 `nowgrad`（0.47）外全過，但 **L0 有 9/14 個最終 checkpoint 失敗（0.28–0.45）**，且 L1–4、L6–10 未量測。

#### 實驗 3：`R2-H2` — 全層全專家 fp32 真實效用重跑
- **方法**：對每個目標 token、每層、每位專家，以該 token 平均選中權重（~1/4）加入該專家輸出並以 **全 fp32** 重跑後續網路（允許下游自由重路由），量測「該 token 起至文件結尾」之 loss 變化，並在同一批 token 上並排對照 `R2-H` 的一階估計。
- **8,192 個目標 token 的來源與抽樣設計（Context 必補）**：
  - **17 個自訓 S-scale checkpoints（全數完成 8,192 tokens）**：抽自 `R2-H` 的 **65,536-token held-out 評測集**（Stage 1 `analyses/heldout` 前 16 個 packed 4,096-token rows、約 145 份混合來源文件，與算 $\mu_e/\sigma_e$ 的另一份 64k 文件互斥），且**包含 `R2-H` 做 M8 swap 驗證的全部 2,048 個 token**，可直接在同一批 token 上對照「估計 vs 真實」及「add vs swap」。
  - **三個公開預訓練模型**：抽自 `R2-H` 準備的 **16k held-out 整份文件**（由 Stage 1 held-out 無損還原純文字後以各模型 tokenizer 重編碼，與 $\mu_e/\sigma_e$ 文件互斥）：**OLMoE 完成 8,192 tokens**；截止前 **Mixtral 完成 3,220 tokens**（161/410 slices，每 slice 混抽 20 個跨文件 token，近均勻隨機子集）、**Qwen3 完成 908 tokens**（每 slice 1 token，截止時剩約 4% 最慢的長文件未完，故子集略偏短文件）。
  - *統計備註*：從 65,536 縮至 8,192 tokens 使信賴區間比 `R2-H` 寬約 **3 倍**；公開模型因詞表與資料切分不同，僅做模型內部比較。
- **核心發現與關鍵待驗點**：
  1. **早層線性估計失效的原因明確指向下游重路由**：凍結後續層專家選擇後，一階估計與真實效用的相關度在第一層與中間層幾乎所有 checkpoint 皆升至 **`0.96–1.00`**（`R2 10B s0` L0：`0.40 → 0.995`；`nowgrad` L0：`0.29 → 0.96`）。四個例外（`R2orig`、`R2 10B step 4750/10450`、`R2-N down-center`）係因 L0 真實效用已落於 fp32 捨入地板下。
  2. **fp32 捨入地板稽核**：典型效用 `0.02–0.07` nats 對比捨入地板 `~0.0001`，上述幾個 L0 例外落於地板下，不應解讀為模型性質。
  3. **真實效用讀數**：17 個 S checkpoints、3 種 norm readout 中 **0 個層出現顯著正向相關**，多層呈現負相關（但 `B1` router 4/12 層、`F2` 7/12 層亦呈負號）。
  4. **尚未排除的關鍵 Caveat（零算力可檢核）**：因為 `R2-H2` 對「已經選中的 $k$ 個高分專家」再額外加權，可能純粹因過量加權（overshooting）傷害 loss，進而替 AoE 與 `B1`/`F2` 同時製造負相關——**在用已存陣列跑完 chosen vs unchosen 拆分前，不應把負相關直接解讀為 norm 反向排序**。

---

### Ch 4｜Stage 2（二）：架構與工程改進能否補救 Expert Autonomy？

- **這一段的意義**：承接 Ch 3 診斷，檢視三個針對性補救方向——分數正規化、全低秩對齊、全秩等算力 UoE——確認在 S-scale 上是否能彌補與 `B1` 的差距。
- **預計怎麼補 Context**：直接**複用 Ch 3 的 SwiGLU Pause Node 計算圖**，標示三者各自的改動位置：
  - **`R2-N`**：橫跨低秩圖上的 **`down` → `gate` → `act`**，在取 norm 後加入 per-expert 分數正規化。
  - **`R2-L`**：把原本讀完整 $x$ 的 **`up` 分支**改接到低秩 **`down` ($xA_e$)** 之後。
  - **`R2-U` (UoE)**：取消低秩分解，從全秩專家的 `gate / up` 切出前 16 維走到 **`inter`** 取 norm，並將這 16 維輸出加總當 Virtual Shared Expert。

#### 補救一：`R2-N` — Per-Expert Score Normalization（60-cell 網格，2.5B，單 seed 42）
- **方法**：為每位專家維護跨 token detached fp32 EMA 統計量（前一步統計，確保 train/eval 一致），交叉 4 種正規化（`off / center / zscore / quantile` 57 節點）× 3 個 pause node（`down / gate / act`）× 5 種平衡法（`nobal / bias1e-3 / logitbias 1e-3, 1e-2 / aux 1e-2`）。
- **前置與數值稽核**：
  - **EMA Decay Sweep（24 runs）**：開正規化後原始 norm 無約束漂移（L0 $\mu_e$ 範圍 40–230），`decay=0.9` 平均 L0 lag 達 $2.25\sigma$（`0.8` 為 $1.41\sigma$，兩者各有 2 runs 崩潰）；$\le 0.7$ 在 L1/L11 出現尖峰與 +0.04 loss 損失，最終以 lag 較低選定 **`decay=0.8`**。
  - **Gram 精度檢查**：`gate` 節點 `gram_cond_max` 記錄峰值雖達 $7.6\times 10^6$（落在檢查點之間），fp64 驗證確認 top-4 偏差皆 $\le 0.052\%$（低於 0.5% 紅線）。
- **核心結果與邊界**：
  1. **正規化本身無法防止崩潰**：12 組 `nobal` 有 **11 組崩潰**（僅 `act/center/nobal` 存活，loss `3.2526`）。
  2. **正規化與 `aux 1e-2` 明顯互斥**：合用在 `down` 節點使 loss 惡化 **`+0.04 ~ +0.105 nats`**（`down/center/aux` `3.3374` vs `down/off/aux` `3.2327`），且在所有 `quantile` 節點誘發 L1 崩潰。
  3. **正規化 + bias 可維持無崩潰**：最佳無崩潰組為 `act-quantile-logitbias-br1e-3`（`3.2281`），原生 `down` 最佳無崩潰組為 `down-center-bias1e-3`（`3.2309`）。
  4. **誠實提醒（單 seed 雜訊與對比 `B1`）**：整個 60-cell 網格均為**單 seed（42）**；前三名無崩潰組僅差 `0.0005`（雜訊內），後來在 `R2-L` 補齊 2 seeds 後，`act-quantile` 控制組均值（`3.2297`）與 `aux` 控制組均值（`3.2319`）僅差 `−0.0022`（低於 2-seed 門檻 `0.0054`），但要多花 +9% FLOPs、吞吐降 16–19%，且距 `B1`（`3.2133`）仍有 ~`0.016` nats。

#### 補救二：`R2-L` — 專家僅從被評分的 $C=xA_e$ 計算（15 runs，2 seeds，2.5B）
- **方法**：將 up 分支 $xU_e$ 換為 $CU'_e$；比較 `f=512`（−126M 總參）與 **`f=832`**（於 `down` 與 R2 精確等參等算力：495.3M / 209.0M / 1.4805 GFLOPs），測試於 `R2-N` 挑出的 3 個無崩潰配方（`aux / act-quantile / down-center`）。
- **核心結果（pooled SD `0.00269`，門檻 `0.0054`）**：
  - **6 組全數顯著劣於控制組**：`f=512` 落後 `+0.0339 ~ +0.0372`；等參等算力 `f=832` 仍落後 **`+0.0092 ~ +0.0142 nats`**（即便 `act-quantile f=832` 多花 +5.1% FLOPs 亦然）。
  - **崩潰抗性下降**：`act-quantile` 4/4 在 L0 出現短暫崩潰（MaxVio 4.7–5.8，終點恢復）；`down-center` 4/4 去 bias 後於 L0 崩潰。
  - **機制觀察與限制**：L0 原始分數均值在 `down` 配方反而較控制組小（`aux f832` 僅 `2.1` vs `26.3`），`||A_e||_F` 則與控制組相近；預註冊假說將退步歸於 rank-128 瓶頸限制 up 分支輸入，但僅測試 `rank=128`、未掃更高秩，尚未直接驗證。

#### 補救三：`R2-U` — Union-of-Experts（ACL 2026，近似等算力自主路由之階梯拆解）
- **Context 補齊**：AoE 作者後繼作，恢復全秩 SwiGLU（$f=512$），以前 16 維神經元（$512/32$）計算全部 32 專家並以 `inter` norm 選 Top-4；這 512 維輸出加總作為 **Virtual Shared Expert** 取代獨立共享專家 → **首度與 `B1` 近似等算力（1.338 vs 1.350 GFLOPs/tok）**。
- **文獻實作查核（客觀記錄）**：原論文主張無 aux loss 下的負載表現，但開源碼 `uoe.py` 預設 `aux_loss_coef=0.01`（`expert_bias` 為未接線的死碼）；論文的 "load entropy" 實為單 token softmax 熵且內文敘述與圖表矛盾；基準為較弱的 softmax MoE。
- **Phase 1–3 實證結果（全部零崩潰）**：
  - 2.5B：`virtual` 得 **`3.2505`**（劣於低秩 R2 `3.2327`；seq-level vs batch-level aux 差 `−0.0002`），觸發預註冊門檻。
  - 10B：`virtual` 2-seed 均值 **`3.0197`**——較低秩 `R2 aux`（`3.0328`）改善 `−0.0131`，但仍**落後 `B1`（`3.0016`）`+0.0181 nats`**。
  - **Phase 3 五階梯拆解（10B × 2 seeds）**：

| 10B 階梯臂 | 結構差異 | Model GFLOPs/tok | 2.5B (1 seed) | 10B (2-seed mean) | 10B Δ vs B1 | 讀數重點 |
|---|---|---:|---:|---:|---:|---|
| **`B1`** | Sigmoid + loss-free bias + 真共享 | 1.350 | 3.2133 | **3.0016** | 0 | 主基準 |
| **`linear`** ($\alpha=10^{-3}$) | 線性 router + UoE 權重/aux + 真共享 | 1.350 | 3.2192 | **3.0045** | +0.0029 | 換用 UoE 權重與 aux 的基準差 |
| **`virtualshared`** ($\alpha=10^{-2}$) | 虛擬共享 **＋ 真共享**（Phase 3 新臂） | 1.423 (+5.4%) | 3.2282 | **3.0048** | +0.0032 | 與 `routeonly` 同參但多 +1.8% FLOPs，追回 `−0.0056` |
| **`routeonly`** ($\alpha=10^{-2}$) | 16 維僅評分 + 真共享（原論文 Abl.3） | 1.398 (+3.5%) | 3.2256 | **3.0104** | +0.0088 | 雖多 +3.5% FLOPs，仍落後 `linear` `+0.0059` |
| **`virtual` (UoE)** ($\alpha=10^{-3}$) | 16 維兼虛擬共享，**無真共享** | 1.338 (−0.9%) | 3.2505 | **3.0197** | **+0.0181** | 較 `virtualshared` 拿掉真共享多虧 `+0.0149`（在 S-scale 上並非免費） |
| **`R2 aux`** | AoE 低秩 128 + 真共享 | 1.481 (+9.7%) | 3.2327 | **3.0328** | +0.0312 | 含低秩瓶頸、額外 FLOPs 與較少總參之聯合差距 |

  - *Caveats*：(1) 10B 各臂使用的 $\alpha$ 不同（`linear / virtual` 為 `1e-3`，`routeonly / virtualshared` 為 `1e-2`；僅 `virtualshared` vs `routeonly` 為 aux 對齊）；(2) `virtualshared` 比 `routeonly` 多 `+1.8%` model FLOPs（等參但不完全等算力）；(3) 結論限定於 S-scale（10B、Muon、muP、32E Top-4），不等同證偽原論文在 100B / AdamW 之表現。
  - *附帶診斷*：10B `virtual` 在 eval 改用全專家 norm 路由（Table 6）會使 held-out loss 上升 `+0.96 ~ +0.98 nats`；2.5B 訓練中原始分數可升至 `~3,440`。
- **Ch 4 收束**：在我們的 S-scale 架構與訓練配方下，三路補救均未使等算力自主路由接近 `B1`，因此暫時收尾純自主路由作為最終模型候選的評估。

---

### Ch 5｜Stage 2（三）：平衡機制的意外——為何較準的 Soft-load 反而較差？

- **這一段的意義**：承接 Ch 2 中 `R2 aux 1e-2` 在 10B 中期 L0 出現不平衡（MaxVio 2.3–4.3）的觀察，交代 `R2-B` / `R2-BC` 發現的反直覺現象，並鋪陳 `X6` 六大假說的檢驗框架。
- **預計怎麼補 Context（先講直覺，再帶公式）**：
  1. **Switch Aux Loss 的結構特性**：
     - $\mathcal{L}_{\text{aux}} = \alpha E \sum_i f_i P_i$ 裡，$f_i$ 是離散硬負載（不可微），$P_i$ 是全 32 專家 softmax 平均機率（負責傳梯度）。除掉平衡值後：
       $$R = 1 + E^2 \operatorname{Cov}_i(\tilde f_i, P_i)$$
     - 它量測的是 $f$ 與 $P$ 的**共變異數**而非負載變異數；當全體 softmax 過平（$P_i \approx 1/32$）或 softmax 飽和（主導專家括號項歸零、其餘 $p_{t,j}\to 0$）時恢復力會減弱，具有平衡與完全崩潰兩個駐點。
  2. **設計「直接估計 Top-$K$ 負載」的新目標——Soft-load CV²（`R2-B`）**：
     - 由於「是否進入 Top-4」是不可微的階躍函數，改以平滑 Sigmoid 近似：對每個 token 取第 4、5 名 norm 的中點 $\tau_t = \frac{1}{2}(n_{t,(4)} + n_{t,(5)})$（detached），除以每層 norm 展度 EMA $s$ 的 $m$ 倍，計算可微軟負載與變異係數平方：
       $$\hat f_i = \frac{1}{T}\sum_t \sigma\!\left(\frac{n_{t,i}-\tau_t}{m\cdot s}\right), \qquad \mathcal{L}_{\text{soft}} = \beta \cdot \frac{\operatorname{Var}_i(\hat f_i)}{(\operatorname{Mean}_i \hat f_i)^2}$$
     - 特性：對 norm 整體等比縮放不變、不經由全體 softmax、可同時推動門檻內外專家。
     - **為什麼校準出 `m = 0.05`？** 原本 $m=1$（直接除 $s$）比第 4/5 名中位間隙寬了 20–100 倍，Sigmoid 過糊導致追蹤硬負載極差（$\rho=0.218$）；縮窄至 `m = 0.05` 後，與硬負載 CV² 相關提升至 `0.938`。
- **實驗觀察三步驟**：
  1. **`R2-B` Phase 0 預檢（1,248 layer-checkpoint 對）**：
     - Aux 盲區假說**未通過預註冊門檻**（$\rho(R-1, \text{MaxVio}) = 0.692$，原需 $<0.5$）。
     - 校準 `m = 0.05` 後，Soft-load CV² 成為良好的硬負載**診斷器**（$\rho=0.938$，MaxVio $\rho=0.835$，$\sum\hat f = 4.114 \approx 4$，6.2% token-expert 對落於梯度帶內）——但診斷準確不代表訓練目標較佳。
  2. **`R2-B` Phase 4 結果（2.5B, GB200, 2 seeds, 門檻 `0.0053`, 零崩潰）**：
     - Aux 劑量掃描（$10^{-3} / 10^{-2} / 10^{-1}$）：$B$ 從 `0.635 → 0.386 → 0.243`，held-out loss 無顯著變化（`3.2303 → 3.2319 → 3.2336`）。
     - 劑量匹配的 `Soft-load (β=1e-3, m=0.05)` 比 `Aux 1e-2` **更平衡**（全域 $B$: `0.357` vs `0.386`；L0 $B_{L0}$: `0.307` vs `0.545`）且 **source MI 較高**（`0.0433` vs `0.0299`），但 held-out loss 反而**較差 `3.2380` vs `3.2319`（`+0.0061 nats`）**；加重至 $\beta=10^{-2}$ 時更升至 `3.2463`（`+0.0144`）。
  3. **`R2-BC` 共享 H200 對照組（19 runs, 7 paired seeds）重現與基線事實**：
     - 7 paired seeds 中 6/7 為正：Soft-load − Aux = **`+0.0031 nats`（95% CI `[+0.0013, +0.0049]`）**（約為 GB200 幅度的一半但統計顯著），且 Soft-load 硬負載 CV² 更緊（`0.017–0.021` vs `0.020–0.028`，L0 `0.011–0.019` vs `0.026–0.058`）。
     - 無平衡控制組（`no-balance`, 2 seeds）雖從 step 1192 起崩潰（MaxVio `7.0`），但取得四組對照中**最低的 held-out loss（`3.2302`：`3.2293 / 3.2310`）**；`selection-only bias`（`3.2325`，L0/L1 崩潰）居於中間。顯示在 2.5B 下，負載平衡是付出小幅品質代價換取系統穩定，而問題在於**為何 Soft-load 的代價高於 Aux**。
  4. **建立 `X6` 六大競爭假說框架（H1–H6）**：所有子實驗在相同 H200 協議與 `R2-BC` 逐 seed 配對（各子實驗須先通過 bitwise no-op 驗證），並明確標示本輪屬 2026-12-08 deadline **screening-level（2–4 seeds、固定劑量、無劑量校正）**。

---

### Ch 6｜Stage 2（四）：六大假說的篩選結果與 `R2-B2` 修正（`R2-B2`–`R2-B7`）

- **這一段的意義**：逐一檢視六組針對性實驗的診斷、介入設計、結果與各自限制，呈現如何收斂出 `R2-B` 退步的成因，同時如實界定目前尚未定案的部分。

#### 六大假說逐一檢驗（H2 → H3 → H5 → H6 → H4 → H1）

1. **H2 — Norm 尺度是否扭曲了 Combine Weights？（`R2-B4`）→ 在測試範圍內不支持**
   - *代碼核實*：先前觀察到的 `top1_score`（L0 `0.098` vs `0.177`）是全 32 專家 softmax；實際使用的 4 專家 combine weight 在全層平均上幾乎相同（`0.462` vs `0.459`），僅 L0 略尖（`0.413` vs `0.363`）。
   - *推論凍結路由掃描（14 ckpts, 33.2M tokens）*：$T \in \{0.125 \dots 8, \text{uniform}\}$ 下，**所有 14 個模型在任何範圍皆以 $T=1$ 最佳**（L0-only 變化 $\le +0.007$）。
   - *訓練介入（$T=2$, 3 paired seeds `1, 0, 2`；seed 42 因容量取消）*：Aux（`+0.0051 [+0.0019, +0.0082]`）與 Soft-load（`+0.0065 [+0.0050, +0.0080]`）同等退步，交互項無顯著（`+0.0015 [−0.0028, +0.0057]`）；兩者均僅部分吸收 $T$（norm 展度增 1.29–1.35×）。
   - *限制*：僅訓練單一固定 $T=2$（且 $T$ 同時縮放 combine-weight 路徑的 LM 梯度，並使兩組 CV² 略降），標準化 combine logits 留待後續。

2. **H3 — 共享參數 $A_e$ 上的平衡梯度與 LM 梯度衝突？（`R2-B3`）→ 在此劑量下不足以解釋差距**
   - *方法*：以 `balance_tap` 在逐專家 $A_e$ 分離兩股梯度；`projE`（單邊 PCGrad）在 $\langle g_{\text{LM}}, g_B\rangle < 0$ 時移除反向分量，對照同路徑但僅縮放長度不旋轉的 `shamE`（主對比，避開 split-backward 的 `4.5e-3` bf16 捨入差）。
   - *診斷（12 ckpts）*：兩梯度近乎正交（略偏同向），平衡梯度量級中位數僅為 LM 梯度的 **1–2%**，Soft-load 衝突並未大於 Aux。
   - *訓練介入（4 paired seeds）*：主對比 **`projE − shamE` = `−0.0004 [−0.0019, +0.0010]`**（無可檢出效果；Muon 對動量正交化亦可能稀釋微小方向變化）。
   - *限制*：僅測試 `soft-load 1e-3` 的逐專家 $A_e$ 投影，未測上游共享層、Aux 家族或其他劑量。

3. **H5 — 強平衡壓抑有用的領域特化（Source Specialization）？（`R2-B6`）→ 在 MI / 時間視窗設定下未獲支持**
   - *41.8M tokens 診斷（11 source groups）*：領域特化確實存在（高於 shuffled null 100–200×，集中於 `starcoder` KL 0.35–0.39、`stackexchange` ~0.18、`pes2o` ~0.09），但跨家族 MI 與 loss 無顯著相關（排除失效的 m1 組 $\rho=-0.21, p=0.51$；含之 $-0.44, p=0.11$）。
   - *訓練介入（16-step 滑動視窗，4 paired seeds）*：
     - **Aux w16**：成功將 source MI **翻倍（`0.024 → 0.049`）**且全域 CV² 維持極緊（`0.0012` vs `0.0005`），但 held-out loss **4/4 seeds 變差（`+0.0039 [+0.0003, +0.0075]`，`basic_skills` 亦 4/4 降）**。
     - **Soft-load w16**：**4/4 seeds 於 L0 崩潰**（僅 12–21/32 專家活躍），平衡未對齊。
   - *限制*：16-step 視窗是延遲平滑的歷史負載訊號（非同步 global-batch），顯式條件目標（Part C）尚未實作測試。

4. **H6 — 均勻硬負載是否與專家真實效用衝突？（`R2-B7`）→ 局部置換成本存在，但單邊超額懲罰未修補差距**
   - *L0 / L5 / L11 精確 Fixed-$K$ Swap 診斷（2,048 tokens × 112 次 fp32 重跑，維持原 slot 權重）*：在 **L5 與 L11**，將 token 從過載專家換至低載專家系統性傷害 loss（`−0.013` 到 `−0.031`；seed 42 L5 有偏態極端值 `−0.165` 未配對 vs `+0.002` 配對），且配對下 Soft-load 的單次最佳 swap regret 在三層皆高於 Aux（6 組配對中 5 組 CI 排除 0；L0 約為 2 倍）。這與「2.5B 下平衡整體有小幅成本」相容。
   - *單邊超額懲罰訓練（Excess-over-Cap Hinge，$\max(0, \hat f_i/\overline{\hat f} - 1 - \delta)^2$，2 seeds）*：`δ=0, β=1e-3`（`3.2354`）、`δ=0.25, β=1e-3`（`3.2351`）、`δ=0.25, β=1e-2`（`3.2433`）全部仍略劣於或明顯劣於 `Aux 1e-2`，且硬負載 CV² 皆較對照組寬鬆（`0.037–0.190` vs `0.019–0.028`），無法在等平衡下修補 Soft-load 退步。

5. **H4 — 差距是否源於過度平衡 Layer 0？（`R2-B5`）→ L0 假說未獲支持，差距定位於 L1–11**
   - *4-seed 2×2 因子實驗（L0 `{Aux, Soft-load}` × L1–11 `{Aux, Soft-load}`，固定係數）*：
     - 4-seed 全體差（`SS − AA`）：`+0.0021 [−0.0010, +0.0053]`（4 seeds 區間仍跨 0；7 seeds 時於 `R2-BC` 顯著為 `+0.0031`）。
     - **L0 主效應（L0 Aux → Soft-load）**：**`−0.0004 [−0.0021, +0.0013]`**（未檢出 loss 代價，但 4 seeds 不代表證實等價），同時將 L0 CV² 降低約 2.5 倍（`0.042 → 0.016`）、時間波動降低約 4 倍（`0.030 → 0.008`）。
     - **L1–11 主效應（L1–11 Aux → Soft-load）**：**`+0.0025 [+0.0010, +0.0040]`（4/4 seeds 為正，CI 排除 0）**，但全層硬負載 CV² 幾乎無差（`−0.002`）。
   - *推論*：原動機看到的 L0 大幅平衡差異並不驅動 loss 差距；退步集中於 L1–11，且指向損失函數機制本身而非平衡度過緊。

6. **H1 — 前向目標 vs 反向代理（`R2-B2`）→ 修補 Soft-load 退步；對 `Aux 1e-2` 仍待 8-seed 定案**
   - *原版 Soft-load 前向的兩個潛在偏差*：
     1. **軟殘差偏誤**：在 $m=0.05$ 下，單 token 軟計數總和平均為 **`4.114`（非 `4.000`）**，使軟超載殘差 $\hat f_i - \overline{\hat f}$ 偏離真實 0/1 Top-4 統計。
     2. **分母梯度項**：$\frac{\operatorname{Var}(\hat f)}{(\operatorname{Mean}(\hat f))^2}$ 的分母 $\operatorname{Mean}(\hat f)$ 位於計算圖中，微分會額外產生拉大分母（鼓勵整體軟總和膨脹）的分量。
   - *`R2-B2` 拆解設計（不改任何實際路由與 combine 規則）*：
     - **改前向（`hard-STE`）**：前向改用**真實 0/1 硬 Top-4 負載**與固定常數分母 $(K/E)^2 = (4/32)^2$（拔除分母梯度，唯有真實硬負載完全均勻時為 0），反向以 STE（$z = h + q - \operatorname{sg}(q)$）沿用原本 `midpoint` Sigmoid 的斜坡傳梯度——亦即「推誰與推多大力的係數」換成精確硬超載 $(f_{h,i} - 4/32)$，「怎麼推」保持不變。
     - **改反向（`solved-implicit`）**：每 token 以 40 步二分法解出 $\sum q_i = 4$ 並對約束做隱函數微分。
   - *2.5B AoE（rank-128）完整對照表（同硬體與跨硬體明確標示）*：

| 方法（全為 AoE rank-128, 2.5B；參考 `B1` 2.5B = `3.2133`） | 硬體 / Seeds | Held-out Mean | Hard CV²（括號為 L0） | 配對 Δ vs Soft-load | 配對 Δ vs Aux 1e-2 |
|---|---|---:|---:|---|---|
| **`hard-STE + midpoint` (`R2-B2`)** | H200 / 4 (`42,1,0,2`) | **3.2301** *(s42,1: 3.2311)* | **0.0199** (`0.010–0.018`) | **`−0.0057 [−0.0076, −0.0038]`** (4/4 贏) | `−0.0036 [−0.0073, +0.0002]` (4/4 負，**CI 跨 0，未定案**) |
| `soft + solved-implicit` (`R2-B2`) | H200 / 2 (`42,1`) | 3.2325 | 0.0248 | `−0.0035`（平衡較鬆 +0.0049） | `−0.0005` |
| `hard-STE + solved-implicit` (`R2-B2`) | H200 / 2 (`42,1`) | 3.2328 | 0.0268 | `−0.0032`（平衡較鬆 +0.0068） | `−0.0002` |
| Shared `Soft-load 1e-3` (`R2-BC`) | H200 / 4 (`42,1,0,2`) | 3.2358 | 0.0194 (`0.011–0.017`) | 0 | `+0.0021` *(7-seed: `+0.0031 [+0.0013, +0.0049]`)* |
| Shared `Aux 1e-2` (`R2-BC`) | H200 / 4 (`42,1,0,2`) | 3.2337 | 0.0240 (`0.032–0.058`) | `−0.0021` | 0 |
| Shared `No-balance` (`R2-BC`, 崩潰) | H200 / 2 (`42,1`) | **3.2302** | 1.777 (崩) | — | *(同 2 seeds: `B2 − NoBal = +0.0010 [−0.0149, +0.0168]`)* |
| *歷史參考：`R2 aux 1e-2` / `aux 1e-3`* | GB200 / 2 (`42,1`) | 3.2319 / 3.2303 | — | *(跨硬體參考，不混併)* | — |

   - **誠實解讀（4 項要點）**：
     1. **明確成立的結論**：`hard-STE + midpoint` 在同等硬負載 CV²（Δ `+0.0005`）下穩定修補了 Soft-load 的全部退步（`−0.0057 [−0.0076, −0.0038]`，4/4 seeds 一致），而改動反向 Jacobian 的 `solved-implicit` 在 hard 前向下未勝過 `midpoint`（soft 前向下 `−0.0035` 但 CI 跨 0），且兩者平衡皆變鬆。
     2. **尚未定案的部分（vs 共享 `Aux 1e-2`）**：4 個配對 seed 雖全為負向（`−0.0033, −0.0004, −0.0058, −0.0047`，均值 `−0.0036`）且 L0 CV² 明顯較緊，但 95% CI `[−0.0073, +0.0002]` 仍擦過 0（且下游 `basic_skills` 4/4 低於 Aux，`−0.0110 [−0.0177, −0.0044]`），**目前不能宣稱確定贏過 `Aux 1e-2`**，只能定位為與 `Aux 1e-2` 大致打平或略偏有利的候選，待補齊 8 seeds 確認。
     3. **同 seed 對照 `no-balance`**：嚴格比對相同 2 seeds（42, 1），`hard-STE`（`3.2311`）與無平衡（`3.2302`）差 `+0.0010`（2 seeds 雜訊寬，無顯著差異），顯示它在零崩潰下未付出明顯高於無平衡的品質代價。
     4. **尺度提醒**：以上皆為 AoE（rank-128, 2.5B）內部的平衡機制比較，距離線性 router `B1`（`3.2133`）仍有約 `+0.017` nats 差距；且「精確硬殘差 $f_h$」與「固定 $K/E$ 分母」尚未拆分消融。

#### 章末 30 秒口述總結（串聯 Ch 5–Ch 6）
> 「我們原本想用更貼近硬負載的 Soft-load CV² 取代 AoE 的 Aux loss，結果它雖然更平衡，held-out loss 卻反過來比 Aux 差（`R2-B` / `R2-BC`）。透過六組對照實驗，我們排除了 combine 權重尺度（`B4`）、$A_e$ 梯度衝突（`B3`）、16 步視窗領域 MI（`B6`）與單邊超額鬆綁（`B7`），並由 `B5` 將差距定位在 L1–11 的目標函數本身。最後 `B2` 顯示：只把前向換成精確硬 Top-4 計數與固定分母、反向沿用原本的 Sigmoid STE（`hard-STE + midpoint`），就能在同等硬負載下穩定修補 Soft-load 的全部退步（`−0.0057`），把 loss 拉到與 `Aux 1e-2` 相近、但尚無法判定優劣（`−0.0036`，4 seeds 未定案）的水準，同時換到更緊的 L0 平衡。」

---

### Ch 7｜總結：方法論觀察、已知限制與下一步

- **這一段的意義**：收斂出不限於 MoE 的 3 個方法論觀察，列出完整證據邊界，並給出具體的下一步驗證優先順序。
- **3 個跨領域方法論觀察**：
  1. **好的診斷指標 ≠ 好的訓練目標**：Soft-load（$m=0.05$）追蹤硬負載 $\rho=0.938$，作為訓練目標卻不如 `hard-STE`；同理 `X3` 的 raw oracle gap 反而偏好差模型、`R2-B6` 翻倍 source MI 反而傷 loss。
  2. **拆開「大小（Magnitude）」與「方向（Direction）」**：AoE 激活 norm 高度預測輸出大小 $\|E_e\|$ 卻幾乎不預測方向 $\cos\theta$（`R2-H`），與《Seen Through Geometry》中「BLI 忽略 norm growth、需拆解 scale 與 rotation」屬同類幾何陷阱。
  3. **量尺校準與對照組紀律**：沒有 41.8M held-out loss 看不到 router 間距；沒有 random control 看不出 OLMoE/Qwen3 劣於隨機；沒有 M8 gate 會誤信早層一階近似；沒有 `shamE` 與 `R2-BC` 共享對照組難以歸因。
- **已知限制（Limits）**：
  - **尺度邊界**：全數結論建立於 S-scale（10B / 2.5B tokens），不外推至大尺度 MoE。
  - **Stage 1 定位**：內部座標系與起點，非對外發表級橫評；未觀察到優勢 ≠ 證偽原論文。
  - **Stage 2 待補與限制**：`R2-B2`–`R2-B7` 屬 deadline screening（2–4 seeds、多為單一固定劑量）；`R2-B2` 對 `Aux 1e-2` 尚未跨過顯著門檻且未拆解硬殘差 vs 固定分母；`R2-H2` 尚待零算力拆分「已選 vs 未選專家」檢核 overshooting；`R2-U` 10B 各臂 $\alpha$ 未完全一致；`R2-N` 60-cell 網格為單 seed。
- **What's Next（依優先順序）**：
  1. **5-run 補齊 `R2-B2` 8-seed 定案（約 2 小時 wall time）**：復用 `R2-BC` 既有 seeds `4, 5, 6`，僅補跑 `R2-B2` seeds `{3, 4, 5, 6}` + `R2-BC aux` seed `3`，同時取得無選擇偏誤的 fresh 4-seed 驗證與 8-seed 完整配對（預期將 95% CI 半寬由 `±0.0037` 壓至 `±0.0020`），並檢核 `basic_skills` 落差是否為雜訊。
  2. **零算力收尾 `R2-H2`**：以已存陣列完成 chosen vs unchosen 拆分，確認 `R2-H2` 負相關是否由已選專家過量加權所致。
  3. **兩條延伸**：(a) 若 8-seed 確認正向，拆分 `hard-STE` 中「精確硬計數殘差」與「固定 $K/E$ 分母」各自貢獻並跑 10B 驗證中期 L0 穩定性；(b) 已立項的 `R2-B8` 將 `hard-STE` 遷移至 `B1` 的 sigmoid router，對照 aux 與 loss-free bias 測試其通用性。

---

## 四、34 份實驗與分析 100% 覆蓋對照表

| 階段 | 類別 | 實驗／分析代號 | 對應章節 |
|---|---|---|---|
| **Stage 1** | 基準與座標系 | `B1`, `B0`, `F1`, `F2` | Ch 1, Ch 2 |
| **Stage 1** | Gating / Optimizer / Geometric | `B2`, `O1`, `R3` | Ch 2 |
| **Stage 1** | Differentiable / Dynamic-$k$ / Coupling | `D1`, `D2`, `C1`, `A1`, `A2`, `R1` | Ch 2 |
| **Stage 1** | 主線起點與等算力追蹤 | `R2`（含 L0 崩潰修復 `aux1e-2` 與 `r=64` / `9.12B` 重跑） | Ch 2 |
| **Stage 1** | 跨實驗分析 | `X1`, `X2`, `X3`, `X4`, `X5` | Ch 2 |
| **Stage 2** | 核心前提驗證 | `R2-E`, `R2-H`, `R2-H2` | Ch 3 |
| **Stage 2** | 工程與架構補救 | `R2-N`, `R2-L`, `R2-U`（含 Phase 3 `virtualshared` 拆解） | Ch 4 |
| **Stage 2** | 平衡悖論與框架 | `R2-B`, `R2-BC`, `X6` | Ch 5 |
| **Stage 2** | 六假說因果驗證 | `R2-B4`, `R2-B3`, `R2-B6`, `R2-B7`, `R2-B5`, `R2-B2` | Ch 6 |
