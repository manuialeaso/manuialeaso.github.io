# 發版工具（12-04）

整包發版（main = 正式站）：

```
git fetch origin main
git worktree add --detach <dir> FETCH_HEAD
cd <dir> && git checkout dev-batch1202 -- .
(cd tools/release && npm i acorn)          # 第一次
node tools/release/pack.js <dir>            # 合併程式：改寫 index.html／dimension.html，產生 packs/
python3 tools/release/release_full.py <dir> # 重算 ?v=、程式清單、sw、version；verify bad 0 才能發
git add -A && git commit && git push origin HEAD:main
```

- pack.js 只合併「頂層沒有宣告、沒有指令、不讀自己 <script>」的檔案，照頁面順序只併相鄰的，每包上限 300 KB；每個檔案各自包在 try 裡。會排 Promise 的檔案一定放在一包最後。
- 開發版（dev）的入口頁維持一支一支載入；合併只在發版時做。不想合併就跳過 pack.js 那一步並刪掉 packs/。
- 驗證方式：測試站放 dimension-p.html／index-p.html，和沒合併的頁面比對全域函式原始碼、DB.items／mobs／maps／MOB_DROPS 雜湊（12-04 比對結果完全相同）。
