/* afk-wbwiki.js — 小百科「世界王與遠征」分頁（內容讀 afk-worldboss／afk-wbrelic／afk-wbraid／afk-bracedim／afk-soulstage 的資料，數字改了這裡自動跟上）
 *   只在測試裝置顯示（這些系統目前只開給測試裝置）。 */
(function (W) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var card = function (t, body) { return '<div class="m-wiki-card"><div class="m-wiki-name">' + esc(t) + '</div>' + body + '</div>'; };
  var li = function (x) { return '<div class="m-wiki-desc" style="margin-top:4px;">・' + x + '</div>'; };
  var big = function (n) { n = Number(n) || 0; return n >= 1e16 ? (n / 1e16).toLocaleString('en-US') + ' 京' : n >= 1e12 ? (n / 1e12).toLocaleString('en-US') + ' 兆' : n >= 1e8 ? (n / 1e8).toLocaleString('en-US') + ' 億' : n.toLocaleString(); };
  var WD = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var NOTE = ['七王計時戰：星期一到星期六的王各出場 35 秒，最後 90 秒是殷海薩的殘影，七隻削下的量合計；獎勵 ×1.5', '會呼喚眷屬；牠和眷屬出手快 3 倍', '每條命是目標的 10%，倒下 3 秒後重生並吸乾全隊的 MP；每 15 秒全隊失去 10% 生命', '我方出手的間隔變成 3 倍；會呼喚眷屬', '四隻一起上，物理防禦很高；你武器的屬性跟哪一隻相同，那一隻就免疫', '兩隻一起上，魔法防禦很高；會呼喚眷屬', '四隻一起上；你武器的屬性剋牠傷害 ×1.5、被牠剋 ×0.5（火剋地、地剋風、風剋水、水剋火）'];
  W.__afkWbWiki = function (H) {
    var A = W.__afkWorldBoss; if (!A) return '<div class="m-wiki-note">還沒開放。</div>';
    var tbl = (H && H.tbl) || function (head, rows) { return '<table class="m-wiki-tbl"><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; };
    var h = '<div class="m-wiki-note">每天從時空裂口探出身來的世界王、每週兩天的接力遠征，以及用牠們的戰利品打造的東西。</div>';
    h += card('世界王',
      li('從<b>多人會所</b>進場（自由走動按「多人」；固定站位在角色的「天賦・巔峰」旁邊；奇岩村的薇拉也可以）。瘋狂席琳、夢域鏡、次元裂縫的角色可以挑戰；受僱當傭兵的時候不能去。') +
      li('<b>一般挑戰</b>：每天一次、5 分鐘。王打不倒，看你在時間內削下多少。') +
      li('難度：二轉以上一律是次元難度；還沒二轉的角色照所在的世界，夢域鏡是次元目標的 30%、瘋狂席琳是 10%，開場 10 秒後會照你的輸出往上調整。每隻王的目標不同，列在下面。') +
      li('徽章：進場 1 個、30% 給 2、60% 給 3、100% 給 5、150% 給 8、200% 給 10。每週最多 60 個，身上最多放 240 個。三種難度的徽章分開。') +
      li('<b>單人挑戰</b>：每天另外一次、5 分鐘。只有你自己上場，場邊夥伴的技藝和光環打出來的不算；寵物和召喚物可以帶。') +
      li('單人獎勵是巔峰點數藥水：30% 給 1 瓶、60% 給 2 瓶、100% 給 3 瓶（每週最多 15 瓶）；打滿之後累計 250%、300% 各再 1 瓶，不算在每週上限內。') +
      li('每一隻王都會：暈眩、相消（抹掉增益）、反彈一次傷害、全體傷害、追擊最虛弱的人、中毒、流血；最後一分鐘暴走。王不吃即死；照血量比例扣血的效果（例如背神者）一場只生效一次，最多算目標的 10%。'));
    var SKILLS = ['創世之光、時間倒流、萬象模仿、終焉審判、殘影', '產卵、急行軍、甲殼硬化（眷屬在場時削下的力量只算一半）、酸液噴吐、地道突襲', '涅槃重生、重生吸魔、星辰燃燒、烈焰俯衝、灰燼護盾', '永夜、呼喚眷屬、冰封、暴風雪、冰鏡', '屬性免疫、鋼鐵意志、四騎連斬、死亡宣告、黑焰', '魔力壁障、呼喚眷屬、業火、獄雷、吸魂', '屬性剋制、呼喚眷屬、龍息輪轉、龍威、龍鱗硬化'];
    var row = function (i) { var ct = esc(A.counterText ? A.counterText(A.BOSSES[i]) : ''); return '<div style="border-top:1px solid rgba(148,163,184,.25);padding:8px 0"><b style="color:#fcd34d">' + WD[i] + '　' + esc(A.BOSSES[i].n) + '</b><div>目標：一般 ' + big(A.capOf(i, 'normal', 'rift')) + '、單人 ' + big(A.capOf(i, 'solo', 'rift')) + '</div><div>' + NOTE[i] + '。</div><div style="color:#cbd5e1">技能：' + SKILLS[i] + '。</div>' + (ct ? '<div style="color:#fde68a">相剋：' + ct + '。</div>' : '') + '</div>'; };
    h += card('七隻世界王', [1, 2, 3, 4, 5, 6, 0].map(row).join('') + li('相剋每一下各自判定，照<b>出手的人手上的武器</b>算（寵物和召喚物照你的武器）：每隻王各有有利和不利的武器種類，也看武器的屬性（火剋地、地剋風、風剋水、水剋火）。七天輪下來，每一種武器都有吃香和吃虧的日子。') + li('王的防禦和魔防很高，靠易傷、破甲、削魔防的效果可以打得更痛。'));
    try { if (A.fillShop) A.fillShop(); } catch (e) {}
    var boxTxt = function (id) { var bx = (A.BOX || {})[id]; if (!bx) return ''; var pool = bx.pool.map(function (e) { var k = DB.items[e[0]] ? e[0] : (A.byName ? A.byName(e[0]) : null); return k ? [DB.items[k].n, e[1], e[2]] : null; }).filter(Boolean); var tot = pool.reduce(function (n, e) { return n + e[2]; }, 0) || 1; return '<b>' + esc(bx.n) + '</b>：' + pool.map(function (e) { return esc(e[0]) + ' ×' + e[1] + '（' + Math.round(e[2] / tot * 1000) / 10 + '%）'; }).join('、'); };
    h += card('徽章兌換', tbl(['徽章', '可以換'], ['rift', 'dream', 'mad'].map(function (t) { return [esc(DB.items[A.BADGE[t]].n), (A.SHOP[t] || []).filter(function (e) { return DB.items[e.id]; }).map(function (e) { return esc(DB.items[e.id].n) + ' ×' + e.n + '（' + e.cost + ' 個' + (e.wk ? '，每週 ' + e.wk + ' 次' : '') + '）'; }).join('、') || '—']; })) + li('材料箱打開隨機得到一樣：' + ['afk_wb_box_rift', 'afk_wb_box_dream', 'afk_wb_box_mad'].map(boxTxt).filter(Boolean).join('；') + '。') + li('巔峰點數藥水：喝了巔峰等級 +1（要先開放巔峰；滿級不能喝）。') + li('另外，瘋狂席琳徽章 20 個可以換<b>守城戰免戰符</b>（這一週不會被攻城，每週 1 次）；夢域鏡徽章 60 個可以換<b>聖衣點亮</b>（替一件封印型態的聖衣解除封印，每週 1 次）。'));
    var R = W.__afkWbRelic;
    if (R) h += card('世界王遺物',
      li('共 ' + R.rows.length + ' 件，全部是武器，所有職業都能拿。來源是「世界王遺物袋子」（全服排行前三名）。') +
      li('袋子打開隨機得到一樣：世界王遺物 0.01%、頭目的遺物 0.1%、王者級遺物 1%、一般遺物 10%、次元材料 ×5～20（80%）、異化次元結晶 ×1～3（5%）、血龍鑽 500～50,000（3.89%）。') +
      li('不能強化、合成、昇華，只能在多人會所的世界王分頁用<b>魄魂</b>升 +1～+5：魄魂 ' + R.COST_SOUL.join('／') + '，每級另外要 ' + R.COST_BLOOD.toLocaleString() + ' 血龍鑽；升 +5 還要一把 +0 的同名武器。') +
      li('每升一級：所有傷害 +6%，說明裡帶 ★ 的數字 +8%；+5 另外解開「+5」那一項。') +
      li('每把另有 3 個隨機附加效果，第一次裝備時決定：' + R.RAND.map(esc).join('、') + '。') +
      tbl(['名稱', '效果'], R.rows.map(function (r) { return ['<b>' + esc(r.name) + '</b>', esc(r.txt.b)]; })));
    var RD = W.__afkWbRaid;
    if (RD) h += card('多人副本（接力遠征）',
      li('從<b>多人會所</b>的「多人討伐」分頁出發。每週三、週六開放，三個副本各自每週 2 場。') +
      li('你是隊長，每一隊是你＋2 名夥伴，照隊伍順序兩人一組，最多 3 隊。一次只有一隊上場；那一隊的夥伴都倒下、時間到、巨人的弱點移到下一隊，或你按「換下一隊」就換隊。守衛不能上場。') +
      tbl(['副本', '條件', '時間', '目標', '機制'], Object.keys(RD.RAIDS).map(function (k) { var c = RD.RAIDS[k]; return [esc(c.n), c.need, Math.round(c.ms / 60000) + ' 分鐘', big(c.cap), k === 'giant' ? '每 2 分鐘換弱點，對到的那一隊傷害 ×2、其他 ×0.5；弱點移到下一隊會自動換隊' : k === 'twin' ? '兩隻王被削下的量差太多會狂暴' : '每一隊最多 3 分鐘']; })) +
      li('討伐點數：達到目標 25 點、150% 給 38 點、200% 給 50 點，每週最多 300 點；另外給各副本的材料。') +
      li('遺物自選卷：10／50／150 張可以指定換一件小怪掉的遺物（來源怪 40 級以下／40～64 級／65 級以上）。') +
      li('討伐點數可以換：' + (RD.SHOP || []).filter(function (e) { return DB.items[e.id]; }).map(function (e) { return esc(DB.items[e.id].n) + ' ×' + e.n + '（' + e.cost + ' 點）'; }).join('、') + '。') +
      li('特別兌換：<b>黃道十二宮再打一次</b>（100 點，每週 1 次）、<b>聖衣自選</b>（600 點，指定一件還沒有的聖衣，拿到的是封印型態）。'));
    var BD = W.__afkBraceDim;
    if (BD) h += card('手環・次元階',
      li('3 階的手環可以在席琳神殿「手環工匠 赫菲」再升三個次元階，數值是 3 階的 1.2／1.4／1.6 倍。') +
      li('每階材料：侵蝕龍鱗 20／40／80、天空的縫線 5／10／20、胤魂石 5／10／15。') +
      li('次元參另有次元效果：抵抗——次元裂縫裡異常狀態持續時間 −15%；元素——地圖侵蝕時屬性抗性最低保留多 50；負重——負重上限再 +1,000；力量——次元裂縫裡最大 HP 至少保留 60%；馴獸——寵物與召喚物對世界王的傷害 +10%；共鳴——抵抗、元素、負重、力量四項各一半。') +
      li('<b>織羽手環・次元</b>：六種次元參各一個＋天空的縫線 30。數值是織羽手環的 1.6 倍，五項次元效果全部生效，取回力量 10%，對世界王傷害 +5%。跟織羽手環不能一起裝。'));
    var SS = W.__afkSoulStage;
    if (SS) h += card('之魂・溯源',
      li('二轉以上、裝著粹煉過的之魂，在席琳神殿「伊奧」那裡溯源，共 3 階。') +
      li('每階材料：之魂碎片 30／60／100、席琳的水之記憶 20／40／60、凝結的時之沙 10／20／30。之魂碎片來自多人副本「雙王之間」。') +
      li('1 階：次元裂縫裡裁決之光的門檻從 10% 降到 5%；地圖侵蝕扣血每秒少 0.1%。') +
      li('2 階：席琳套裝的件數需求再 −1（跟之魂、魂之符文合計最多 −3）。') +
      li('3 階：對世界王傷害 +5%。'));
    return h;
  };
})(window);
