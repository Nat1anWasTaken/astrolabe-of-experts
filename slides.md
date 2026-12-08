---
theme: ./theme
title: MoE Routing 研究週報
colorSchema: light
aspectRatio: 16/9
canvasWidth: 980
exportFilename: moe-routing-weekly
transition: view-transition
layout: cover
meta: Cerulean Labs · 2026-12-08
---

# Mixture of Experts Routing 研究週報

28 組實驗、6 組跨實驗分析，全在同一個小模型上

<!--
大家好，今天報告這一週 MoE routing 的實驗。

先講範圍：一共 28 組實驗，加上 6 組把多個實驗放在一起看的分析。全部跑在我們自己的小模型平台上，總參數大約 6 億，訓練量 10B 或 2.5B tokens。所以今天所有結論都只在這個尺度成立，我不會把它外推到大模型。

再說清楚定位：前半段是內部用的基礎對照，目的是建立一個大家共用的比較座標，不是對外發表等級的橫評。某個方法在這裡沒有觀察到優勢，不等於原論文被證偽。哪些結論已經確定、哪些只是少量 seed 的初步篩選，我會逐一標出來。

我預設大家都沒有 MoE routing 的背景，所以前 10 分鐘先建立共同語言。下一頁先講 Sparse MoE 是什麼。
-->

---
src: ./pages/ch0.md
---

---
src: ./pages/ch1.md
---

---
src: ./pages/ch2.md
---

---
src: ./pages/ch3.md
---

---
src: ./pages/ch4.md
---

---
src: ./pages/ch5.md
---

---
src: ./pages/ch6.md
---

---
src: ./pages/ch7.md
---
