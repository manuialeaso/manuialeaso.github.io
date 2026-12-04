/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-bossrelic.js, afk-echorelic.js, afk-relicevo.js, afk-relicmech.js */
;try{/*@ afk-bossrelic.js */
/* ============================================================================
 * afk-bossrelic.js — 王者遺物（地圖王、副本王專屬遺物 79 件；設計稿 claude/boss-relic-design.md，Ping 11-13 19:35／20:28 定案）
 *
 *   ‧一隻王一件，掉落率跟其他遺物一樣（MOB_DROPS[王的名字] 0.01%，走核心的掉落流程，吃一樣的掉落倍率）；不跟王者卡冊連動。
 *   ‧部位底子（傷害、命中、AC…）＝現有同部位遺物的平均（11-13 量的，見 BASE）；遺物合成、昇華支配、詞綴照 afk-relicplus 共通規則。
 *   ‧特效分 5 階：本體（+0）／+5／+10／昇華支配／昇華支配 +5（tier()，跟現有 250 件同一套切法）。
 *       百分比 ×1／1.25／1.5／2.4／3.5；機率 ×1／1.2／1.4／1.8／2.2（最多 100%）；間隔、冷卻 ÷1／1.1／1.2／1.4／1.6；疊層 +0／0／1／2／3。
 *   ‧武器另有「王者之威」造成的傷害 +N%（MIGHT_BASE，各部位不同；木人場對齊現有同部位遺物用）。
 *   ‧保命效果（短暫無敵、保住 1 HP、站起來）：同一個人身上同時只算一件（階段最高的那件）。
 *   ‧掛點：afk-procfx 的 dealt／taken／tick／kill／death；__afkRelicTier（buildDef 時寫入階段）；
 *         金幣 dollFieldVal('goldBonus')、經驗 __afkTtmiExpMult。
 *   ‧內部：觸發型（命中時 c%）同一個人同一種效果 0.5 秒內最多一次。
 *   ‧圖示：assets/icons/relic-boss/<key>.webp（GPT 圖，11-13 交件）。經典模式沒有效果。外掛開關 bossrelic。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bossrelic', name: '王者遺物', group: '遊戲內容', desc: '79 隻地圖王、副本王各掉一件專屬遺物' });
  if (T && !T.enabled('bossrelic')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var X = function () { return W.__afkProc; };
  var tk = function () { try { return Number(state.ticks) || 0; } catch (e) { return 0; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RATE = 0.0001;

  // ── 部位底子（11-13 現有遺物同部位平均，四捨五入）與職業、武器種類 ──
  var BASE = {
    sword1: { type: 'wpn', tags: ['單手劍'], req: 'royal,knight,elf,mage,dark,dragon', s: { dmgS: 7, dmgL: 8, hit: 11, dmgBonus: 11 }, img: 'relic_goblin_blade', cat: '單手劍' },
    dagger: { type: 'wpn', tags: ['匕首'], req: 'royal,knight,elf,mage,dark', s: { dmgS: 6, dmgL: 6, hit: 11, dmgBonus: 9 }, img: 'relic_doberman_fang', cat: '匕首' },
    wand: { type: 'wpn', isWand: true, ignHardSkin: true, req: 'royal,knight,elf,mage,illusion', s: { dmgS: 6, dmgL: 6, hit: 11, dmgBonus: 11, extraMp: 3 }, img: 'relic_zombie_shin', cat: '魔杖' },
    blunt2: { type: 'wpn', w2h: true, eff: 'crush', ignHardSkin: true, tags: ['雙手鈍器'], req: 'royal,knight,elf,illusion,dragon,warrior', s: { dmgS: 21, dmgL: 23, hit: 11, dmgBonus: 12 }, img: 'relic_golem_fist', cat: '雙手鈍器' },
    chainsword: { type: 'wpn', w2h: true, chainsword: true, eff: 'combo', ignHardSkin: true, weakExpose: true, req: 'dragon', s: { dmgS: 23, dmgL: 21, hit: 15, dmgBonus: 15, comboRate: 20 }, img: 'relic_starfish_arm', cat: '鎖鏈劍' },
    spear: { type: 'wpn', w2h: true, eff: 'pierce', pierceChance: 100, ignHardSkin: true, tags: ['矛'], req: 'royal,knight,warrior', s: { dmgS: 13, dmgL: 14, hit: 13, dmgBonus: 12, mhp: 9 }, img: 'relic_executor_skewer', cat: '矛' },
    bow: { type: 'wpn', w2h: true, isBow: true, ranged: true, ignHardSkin: true, req: 'royal,knight,elf,mage,illusion', s: { dmgS: 3, dmgL: 3, hit: 13, dmgBonus: 12, rapidfire: 70 }, img: 'relic_orcarcher_bow', cat: '弓' },
    claw: { type: 'wpn', w2h: true, eff: 'combo', ignHardSkin: true, tags: ['鋼爪'], req: 'dark', s: { dmgS: 17, dmgL: 15, hit: 11, dmgBonus: 12, comboRate: 40 }, img: 'relic_spider_claw', cat: '鋼爪' },
    dual: { type: 'wpn', w2h: true, eff: 'combo', ignHardSkin: true, tags: ['雙刀'], req: 'dark', s: { dmgS: 15, dmgL: 11, hit: 14, dmgBonus: 14, comboRate: 30 }, img: 'relic_elastic_rib', cat: '雙刀' },
    katana: { type: 'wpn', tags: ['單手劍', '武士刀'], req: 'royal,knight,elf,dark,dragon', s: { dmgS: 15, dmgL: 13, hit: 16, dmgBonus: 15 }, img: 'relic_darkelf_grindblade', cat: '武士刀' },
    sword2: { type: 'wpn', w2h: true, eff: 'cleave', tags: ['雙手劍'], req: 'royal,knight,dragon', s: { dmgS: 22, dmgL: 24, hit: 13, dmgBonus: 16 }, img: 'relic_venom_fang', cat: '雙手劍' },
    shield: { type: 'arm', slot: 'shield', req: 'royal,knight,elf,mage,dark,dragon,illusion', s: { ac: 5, mr: 4, dr: 3, mhp: 7, block: 12 }, img: 'relic_orc_lid', cat: '盾牌' },
    armor: { type: 'arm', slot: 'armor', req: 'all', s: { ac: 10, mr: 4, dr: 2 }, img: 'relic_wolf_shawl', cat: '盔甲' },
    cloak: { type: 'arm', slot: 'cloak', req: 'all', s: { ac: 6, mr: 5, er: 2, dr: 1 }, img: 'relic_dwarf_sheet', cat: '斗篷' },
    helm: { type: 'arm', slot: 'helm', req: 'all', s: { ac: 5, mr: 5 }, img: 'relic_mushroom_cap', cat: '頭盔' },
    gloves: { type: 'arm', slot: 'gloves', req: 'all', s: { ac: 5 }, img: 'relic_monsterhand_skin', cat: '手套' },
    boots: { type: 'arm', slot: 'boots', req: 'all', s: { ac: 7, er: 2, mmp: 8, mpR: 1 }, img: 'relic_shepherd_boots', cat: '長靴' },
    shin: { type: 'arm', slot: 'shin', req: 'all', s: { ac: 3, mr: 1 }, img: 'relic_orc_loincloth', cat: '脛甲' },
    amulet: { type: 'acc', slot: 'amulet', req: 'all', s: { mr: 1, er: 1, mmp: 4 }, img: 'relic_ghoul_bracelet', cat: '項鍊' },
    ear: { type: 'acc', slot: 'ear', req: 'all', s: { ac: 1, hpR: 4 }, img: 'relic_bear_fishbone', cat: '耳環' },
    ring: { type: 'acc', slot: 'ring', req: 'all', s: { mr: 1, mhp: 8, hpR: 2, mpR: 2 }, img: 'relic_mermaid_tear', cat: '戒指' },
    belt: { type: 'acc', slot: 'belt', req: 'all', s: { ac: 1, hpR: 2 }, img: 'relic_ohm_shackle', cat: '腰帶' }
  };

  // ── 79 件：[王的代號, 部位, 遺物名, 說明, 特效…]；特效 [種類, +0 的數值] ──
  var LIST = [
    ['gorun', 'shield', '老樹精的年輪盾', '老樹精哥倫掉下的一圈年輪，年年長出新的嫩芽。', ['regen', { p: 1 }], ['summon', { name: '小樹精', p: 30 }], ['share', { p: 4 }]],
    ['dela', 'chainsword', '黛菈的蔓刺鞭', '墮落樹妖的藤蔓編成的鞭子，倒刺會緊緊纏住獵物。', ['entangle', { c: 10, p: 15 }], ['vsMarked', { p: 15 }]],
    ['sarna', 'armor', '巨蟒的蛻皮甲', '巨蟒薩爾納蛻下的皮，鱗片之間還滲著毒液。', ['magicCut', { p: 5 }], ['thorn', { c: 20, p: 5 }]],
    ['odi', 'sword1', '叛騎士的斷誓劍', '歐迪背棄誓言那天折斷的劍，斷口反而更鋒利。', ['block', { c: 6 }], ['blockNext', { p: 50 }]],
    ['kajie', 'dagger', '盜賊王的沙暗匕首', '卡傑藏在沙塵裡出手的匕首，見光之前一切就結束了。', ['stealth', { t: 15, p: 150 }], ['gold', { p: 10 }], ['weak', { e: 'earth', c: 20, p: 20 }]],
    ['kentgen', 'amulet', '斷劍將軍的軍令章', '肯特將軍至死別在胸前的軍令章，部下見到它便不會退。', ['allyDmg', { p: 10 }], ['lowHpTeam', { p: 3 }]],
    ['scar', 'dual', '刀疤的雙刃', '盜賊團長刀疤的一對短刃，一刀見血、一刀奪財。', ['mpSteal', { c: 15, n: 5 }], ['double', { c: 10 }]],
    ['melo', 'wand', '潮汐女巫的珠杖', '梅洛以海潮淬鍊的珠杖，咒文一出便捲起水柱。', ['splash', { c: 15, p: 40 }], ['magicCut', { p: 5 }], ['weak', { e: 'water', c: 20, p: 20 }]],
    ['polly', 'gloves', '巨人王的投石臂甲', '獨眼巨人之王投擲巨石時穿的臂甲，越遠越有勁。', ['ranged', { p: 8 }], ['berserk', { p: 15 }]],
    ['fenris', 'cloak', '冰狼王的毛皮斗篷', '芬里斯的毛皮，披上的人身邊總跟著一頭冰狼。', ['summon', { name: '冰狼', p: 30 }], ['res', { k: 'resWater', n: 20 }], ['weak', { e: 'water', c: 20, p: 20 }]],
    ['saka', 'spear', '蠍王的尾鉤', '蠍王薩卡的尾鉤，毒液一層疊過一層。', ['poison', { c: 15, p: 2, k: 3 }], ['invuln', { th: 30, d: 2, cd: 120 }], ['weak', { e: 'earth', c: 20, p: 20 }]],
    ['karan', 'ring', '戰魂的不滅戒', '不散的戰魂卡蘭留下的戒指，倒下的人還會再握緊武器。', ['lastStand', { cd: 180, p: 20 }]],
    ['wag', 'claw', '銀狼人的利爪', '銀色狼人瓦格的爪子，專挑虛弱的獵物下手。', ['hunt', { p: 12 }], ['lifesteal', { p: 2 }]],
    ['red', 'bow', '黑鬍子的燧發短銃', '海賊船長雷德的短銃，必要時整艘船的砲口都會跟著開火。', ['pulse', { name: '砲擊', t: 8, p: 60 }], ['gold', { p: 10 }], ['weak', { e: 'water', c: 20, p: 20 }]],
    ['isfi', 'armor', '深海守護者的鱗甲', '伊斯菲在深海守了千年的鱗甲，潮水會替穿的人療傷。', ['physCut', { p: 5 }], ['regen', { p: 1 }], ['absorb', { e: 'water', p: 20 }]],
    ['sphinx', 'ear', '獅身人面的謎之耳環', '答不出謎題的人，攻擊都會原封不動地回到自己身上。', ['guard', { p: 3 }], ['reflect', { c: 15, p: 30 }], ['weak', { e: 'earth', c: 20, p: 20 }]],
    ['kuku', 'helm', '羽蛇祭司的羽冠', '庫庫祭祀羽蛇時戴的羽冠，羽毛裡藏著神的庇護。', ['magicDmg', { p: 8 }], ['invuln', { th: 30, d: 2, cd: 120 }], ['weak', { e: 'wind', c: 20, p: 20 }]],
    ['ronin', 'katana', '落武者的居合刀', '無名落武者的佩刀，收刀的那一瞬間才看得見刀光。', ['iai', { t: 6, p: 250 }], ['block', { c: 6 }]],
    ['drake', 'amulet', '黑鱗幼龍的逆鱗', '黑鱗幼龍喉下唯一倒長的鱗片，碰到便噴出龍息。', ['pulse', { name: '龍息', t: 8, p: 60 }], ['res', { k: 'resFire', n: 20 }], ['weak', { e: 'fire', c: 20, p: 20 }]],
    ['recruit', 'amulet', '教官人偶的訓練徽章', '修練場教官人偶胸口的徽章，戴著它練功事半功倍。', ['exp', { p: 5 }], ['regen', { p: 1 }]],
    ['spartoi', 'shield', '骨兵長的骨盾', '沉默的骨兵長用同袍骸骨拼成的盾，敲一下骷髏兵就會站起來。', ['summon', { name: '骷髏兵', p: 30 }], ['block', { c: 6 }]],
    ['hermit', 'amulet', '隱遁王的地獄犬項圈', '薩爾瓦養的地獄犬戴的項圈，聞到血味的那一刻最兇。', ['petDmg', { p: 10 }], ['ambush', { p: 100 }]],
    ['gate', 'shield', '鐵壁將軍的塔盾', '正門的鐵壁將軍扛了一輩子的塔盾，再大的王也撞不開。', ['block', { c: 6 }], ['bossCut', { p: 5 }]],
    ['tamer', 'chainsword', '馴獸王的皮鞭', '受詛咒的馴獸王的皮鞭，鞭聲一響百獸發狂。', ['allyDmg', { p: 10 }], ['berserk', { p: 15 }]],
    ['sadtio', 'dagger', '血祭司的獻祭短刃', '神廟深處的血祭司用來獻祭的短刃，刺下去的血都歸持有者。', ['lifesteal', { p: 2 }], ['magicCut', { p: 5 }]],
    ['bandit', 'boots', '游擊頭子的輕靴', '巴洛打了就跑的輕靴，總能搶在對手前面出手。', ['ambush', { p: 100 }], ['atk', { p: 6 }]],
    ['tiger', 'ear', '白虎王的牙飾', '森林白虎王塔加的獠牙，受傷越重越兇猛。', ['melee', { p: 8 }], ['berserk', { p: 15 }], ['weak', { e: 'wind', c: 20, p: 20 }]],
    ['scarbeast', 'ring', '異界獸的變異核', '闇龍傷痕裡長出的異界獸核心，還在一下一下地跳動。', ['poison', { c: 15, p: 2, k: 3 }], ['regen', { p: 1 }], ['vsWeak', { p: 15 }]],
    ['lizardk', 'shin', '蜥蜴王的鱗片護腿', '密林蜥蜴王戈札的鱗片，刀槍法術都難以穿透。', ['guard', { p: 3 }], ['magicCut', { p: 3 }]],
    ['handy', 'gloves', '怪手的吸盤手套', '海底隧道怪手的吸盤，抓住就不放，還會招來觸手。', ['entangle', { c: 10, p: 15 }], ['summon', { name: '觸手', p: 30 }]],
    ['dwarfgen', 'blunt2', '侏儒大將軍的戰旗', '侏儒大將軍插在陣前的戰旗，人越多旗越重。', ['perAlly', { p: 2 }], ['teamDmg', { p: 4 }]],
    ['lykan2', 'helm', '狼群首領的頭骨盔', '北島狼群首領的頭骨，戴上它狼群便認你為王。', ['summon', { name: '狼群', p: 30 }], ['berserk', { p: 15 }], ['weak', { e: 'water', c: 20, p: 20 }]],
    ['orcelder', 'wand', '大長者的骨杖', '妖魔部落大長者的骨杖，敲地一下詛咒與戰士一起現身。', ['curse', { c: 10, p: 10 }], ['summon', { name: '妖魔戰士', p: 30 }]],
    ['griffin', 'bow', '格利芬王的翼羽弓', '荒地格利芬王的翼羽製成的弓，第一箭總是最狠。', ['ambush', { p: 100 }], ['pulse', { name: '俯衝', t: 8, p: 60 }], ['weak', { e: 'wind', c: 20, p: 20 }]],
    ['kraken', 'belt', '大王烏賊的墨囊', '大王烏賊的墨囊，被打中時一團墨就噴了出去。', ['ink', { c: 15, p: 25 }], ['summon', { name: '觸手', p: 30 }], ['weak', { e: 'water', c: 20, p: 20 }]],
    ['spiderq', 'cloak', '蜘蛛女王的絲網斗篷', '地底蜘蛛女王的絲網，碰到的人手腳都慢了下來。', ['web', { c: 15, p: 15 }], ['summon', { name: '小蜘蛛', p: 30 }], ['vsWeak', { p: 15 }]],
    ['keeper', 'amulet', '守墓人的提燈', '被遺忘的守墓人提著的燈，燈火不滅，守墓人也不會倒下。', ['summon', { name: '骷髏', p: 30 }], ['lastStand', { cd: 180, p: 20 }]],
    ['one', 'ear', '夢魘幼龍的眠鱗', '歐涅身上的鱗片，看久了就會沉沉睡去。', ['control', { c: 5, d: 3, name: '睡眠' }], ['berserk', { p: 15 }], ['vsWeak', { p: 15 }]],
    ['warden', 'chainsword', '監獄長的鎖鍊', '奇岩監獄長的鎖鍊，鎖上的囚犯再也逃不掉。', ['curse', { c: 10, p: 10 }], ['block', { c: 6 }]],
    ['pharaoh', 'helm', '法老的黃金面具', '法老的影子留下的面具，面具下的眼睛仍在詛咒盜墓者。', ['curse', { c: 10, p: 10 }], ['summon', { name: '木乃伊', p: 30 }], ['weak', { e: 'fire', c: 20, p: 20 }]],
    ['bone', 'armor', '龍骨守衛的骨甲', '龍骨守衛的肋骨鎧甲，受擊時會震起一陣地鳴。', ['shield', { t: 15, p: 5 }], ['reflect', { c: 15, p: 30 }]],
    ['antguard', 'gloves', '近衛長的甲殼護手', '巨蟻近衛長的甲殼，兵蟻聽到它的聲音就會趕來。', ['summon', { name: '兵蟻', p: 30 }], ['physCut', { p: 5 }]],
    ['rat', 'dagger', '毒鼠王的鼠牙', '下水道毒鼠王的門牙，咬過的傷口永遠不會乾淨。', ['poison', { c: 15, p: 2, k: 5 }], ['hunt', { p: 12 }]],
    ['golem', 'ring', '魔導人偶的核心', '失控魔導人偶的動力核心，同時擋得住劍與魔法。', ['guard', { p: 3 }], ['magicDmg', { p: 8 }], ['vsWeak', { p: 15 }]],
    ['watcher', 'cloak', '監視者的暗影披風', '暗影監視者的披風，藏身其中，出手前沒人看得見。', ['ambush', { p: 100 }], ['blind', { c: 10, p: 20 }]],
    ['giantking', 'shield', '守陵王的墓碑盾', '巨人墓守陵王以墓碑改成的盾，亡魂還在碑後守著。', ['shield', { t: 15, p: 5 }], ['summon', { name: '巨人亡魂', p: 30 }]],
    ['crystal', 'amulet', '鋼心巨像的水晶心', '水晶洞鋼心巨像胸中的水晶，溫潤的光會慢慢治好傷口。', ['block', { c: 6 }], ['regen', { p: 1 }], ['weak', { e: 'earth', c: 20, p: 20 }]],
    ['ghoulking', 'claw', '食屍鬼王的腐爪', '格魯腐爛的爪子，撕開的傷口會爛下去，吃掉的生命會回來。', ['poison', { c: 15, p: 2, k: 3 }], ['killHp', { p: 2 }]],
    ['elder13', 'ear', '老長老的智慧耳環', '地監老長老歐巴的耳環，聽得見咒文，也擋得住咒文。', ['shield', { t: 15, p: 5 }], ['curse', { c: 10, p: 10 }]],
    ['pan', 'wand', '潘恩的污染笛', '污染的森林之主潘恩的笛子，笛聲讓藤蔓纏上敵人。', ['entangle', { c: 10, p: 15 }], ['regen', { p: 1 }], ['weak', { e: 'earth', c: 20, p: 20 }]],
    ['dudama', 'blunt2', '大族長的戰斧', '都達瑪拉大族長的戰斧，舉起來全族都會跟著衝。', ['summon', { name: '妖魔戰士', p: 30 }], ['perAlly', { p: 2 }]],
    ['crypt18', 'sword1', '屍骨將的骨刃', '奇岩墓穴屍骨將的骨刃，握著它的人倒下後還能再站起來。', ['block', { c: 6 }], ['revive', { cd: 240, h: 20 }]],
    ['lykan', 'amulet', '萊卡的月牙項鍊', '狼人頭目萊卡的項鍊，月牙形的獠牙專咬殘血的獵物。', ['hunt', { p: 12 }], ['ambush', { p: 100 }]],
    ['kastel', 'belt', '掘地將軍的礦工腰帶', '卡司特掘地將軍的腰帶，一拍地面就震得到處都是土石。', ['pulse', { name: '地震', t: 8, p: 60 }], ['summon', { name: '卡司特', p: 30 }], ['weak', { e: 'earth', c: 20, p: 20 }]],
    ['shelob', 'ring', '毒蛛的毒腺', '沙下毒蛛夏洛的毒腺，毒液一沾上就動彈不得。', ['poison', { c: 15, p: 2, k: 3 }], ['entangle', { c: 10, p: 15 }]],
    ['ogre23', 'ring', '食人妖精隊長的鐵指環', '食人妖精隊長的鐵指環，打得越凶搶得越多。', ['berserk', { p: 15 }], ['gold', { p: 10 }]],
    ['ogre24', 'belt', '食人妖精祭司的骨鈴', '食人妖精祭司的骨鈴，鈴聲是詛咒也是祝福。', ['curse', { c: 10, p: 10 }], ['regen', { p: 1 }]],
    ['skelwar', 'sword2', '骷髏劍聖的古劍', '龍谷骷髏劍聖的古劍，擋下一劍就還一劍，倒下了也會再站起來。', ['block', { c: 6 }], ['blockNext', { p: 50 }], ['revive', { cd: 240, h: 20 }]],
    ['monia', 'gloves', '莫妮亞的毒絲手套', '織網的莫妮亞女王用毒絲織的手套。', ['entangle', { c: 10, p: 15 }], ['poison', { c: 15, p: 2, k: 3 }]],
    ['aruba', 'blunt2', '巨人首領的戰錘', '阿魯巴巨人首領的戰錘，砸下去整片地都在搖。', ['pulse', { name: '地震', t: 8, p: 60 }], ['berserk', { p: 15 }], ['weak', { e: 'earth', c: 20, p: 20 }]],
    ['scuba', 'cloak', '戰爭母后的翅膜', '思克巴戰爭母后的翅膜，振翅一次全軍都跟著衝。', ['summon', { name: '思克巴', p: 30 }], ['teamDmg', { p: 4 }]],
    ['scubaq', 'helm', '思克巴女帝的冠冕', '龍谷深處思克巴女帝的冠冕，護著女帝，也護著她的僕從。', ['shield', { t: 15, p: 5 }], ['allyDmg', { p: 10 }]],
    ['whiteant', 'belt', '工兵長的蟻酸瓶', '白蟻巢工兵長的蟻酸瓶，潑上去的盔甲會慢慢溶掉。', ['curse', { c: 10, p: 10, name: '酸蝕' }], ['summon', { name: '工兵蟻', p: 30 }]],
    ['naga', 'wand', '蛇女祭司的蛇杖', '地下水道蛇女祭司的蛇杖，咒文繞著杖身盤成一道盾。', ['curse', { c: 10, p: 10 }], ['shield', { t: 15, p: 5 }], ['weak', { e: 'water', c: 20, p: 20 }]],
    ['eyes', 'ear', '千眼的凝視之眼', '歐庫千隻眼睛裡的一隻，被它盯上的會變成石頭。', ['control', { c: 5, d: 3, name: '石化' }], ['invuln', { th: 30, d: 2, cd: 120 }], ['weak', { e: 'earth', c: 20, p: 20 }]],
    ['armor37', 'shield', '守門巨像的石臂甲', '象牙塔守門巨像的石臂，什麼都擋得下來。', ['shield', { t: 15, p: 5 }], ['block', { c: 6 }]],
    ['armor38', 'armor', '空殼騎士的鎧甲', '象牙塔空殼騎士的鎧甲，裡面空無一人，卻永遠不會倒。', ['block', { c: 6 }], ['revive', { cd: 240, h: 20 }]],
    ['reaper', 'spear', '收魂者的鐮刀', '象牙塔收魂者的鐮刀，每收走一個魂就多一分力。', ['killMp', { p: 3 }], ['ambush', { p: 100 }]],
    ['wraith', 'amulet', '哀泣亡靈的淚滴', '象牙塔哀泣亡靈的眼淚，冰冷得連死亡都碰不到。', ['invuln', { th: 30, d: 2, cd: 120 }], ['poison', { c: 15, p: 2, k: 3 }]],
    ['ohm1', 'gloves', '歐姆統領的狂戰護腕', '狂暴的歐姆統領的護腕，越痛打得越狠。', ['berserk', { p: 15 }], ['shield', { t: 15, p: 5 }]],
    ['remnant', 'amulet', '薩恩的指揮官徽章', '殘兵指揮官薩恩的徽章，殘兵們還在等它的號令。', ['allyDmg', { p: 10 }], ['summon', { name: '殘兵', p: 30 }]],
    ['bast', 'wand', '守墓神官的權杖', '金字塔守墓神官的權杖，詛咒入侵者，也喚醒倒下的守墓人。', ['curse', { c: 10, p: 10 }], ['revive', { cd: 240, h: 20 }], ['weak', { e: 'fire', c: 20, p: 20 }]],
    ['elemlab', 'ring', '四元素核心碎片', '失控的四元素核心崩下的碎片，四種力量互相抵消。', ['res4', { n: 10 }], ['shield', { t: 15, p: 5 }], ['weakAura', { e: 'rand', t: 12, p: 20 }]],
    ['necro', 'spear', '教頭的雙刃戟', '冥法軍教頭的雙刃戟，攻守一體。', ['berserk', { p: 15 }], ['block', { c: 6 }]],
    ['jelly', 'belt', '果凍王的黏液', '火焰之影果凍王的黏液，傷口沾上就慢慢合起來。', ['regen', { p: 1 }], ['invuln', { th: 30, d: 2, cd: 120 }], ['absorb', { e: 'fire', p: 20 }]],
    ['wingdemon', 'boots', '翼魔教官的蝠翼靴', '修練地監翼魔教官的靴子，從高處撲下的第一擊最致命。', ['ambush', { p: 100 }], ['shield', { t: 15, p: 5 }], ['weak', { e: 'wind', c: 20, p: 20 }]],
    ['ogrechief', 'ear', '大首領的獸牙耳環', '邪惡的食人妖精大首領的耳環，戴上它小弟們都會來幫忙。', ['berserk', { p: 15 }], ['summon', { name: '食人妖精', p: 30 }]],
    ['desire', 'wand', '四元之主的元素球', '慾望洞穴四元之主的元素球，四種元素輪流守護持有者。', ['magicDmg', { p: 8 }], ['shield', { t: 15, p: 5 }], ['regen', { p: 1 }], ['weakAura', { e: 'rand', t: 12, p: 20 }], ['vsWeak', { p: 15 }]],
    ['lab', 'gloves', '試作兵器的機械臂', '魔族實驗室試作兵器的機械臂，壞了也會自己重新啟動。', ['block', { c: 6 }], ['revive', { cd: 240, h: 20 }], ['vsWeak', { p: 15 }]]
  ];

  // ── 補齊遺物 150 件（Ping 11-19 15:48 定案；設計稿 claude/relic-fill-150-design.md）：[代號, 部位, 遺物名, 說明, 怪物名, 特效…] ──
  var LIST2 = [
    ["fill_m01", "ear", "仙人掌狗的尖刺耳飾", "仙人掌狗耳邊的一撮硬刺，碰到的人都會挨上一下。", "仙人掌狗", ["thorn", {"c": 20, "p": 5}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_m02", "gloves", "瘋狂仙人掌的刺手套", "瘋狂仙人掌的刺皮縫成的手套，越被打越想還手。", "瘋狂仙人掌", ["reflect", {"c": 15, "p": 30}], ["revenge", {"p": 50}]],
    ["fill_m03", "helm", "孢子人的菌帽", "孢子人頭上的菌傘，裡面塞滿了隨時會爆開的孢子。", "孢子人", ["poison", {"c": 15, "p": 2, "k": 3}], ["bomb", {"name": "孢子", "c": 10, "p": 40}]],
    ["fill_m04", "spear", "骷髏槍兵的骨矛", "骷髏槍兵一輩子只會往同一個地方刺，刺到穿為止。", "骷髏槍兵", ["focus", {"p": 3, "k": 5}]],
    ["fill_m05", "armor", "犰狳的捲殼甲", "犰狳捲起來的硬殼，重擊打上去只會滑開。", "犰狳", ["bigHitCut", {"th": 20, "p": 25}]],
    ["fill_m06", "belt", "白蟻的酸囊", "白蟻腹中的酸囊，潑上去連石頭都會鬆動。", "巨大白螞蟻", ["curse", {"c": 10, "p": 10, "name": "酸蝕"}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_m07", "shield", "甲蟲的硬殼盾", "甲蟲的背殼，擋得住劍，更擋得住重錘。", "甲蟲", ["block", {"c": 6}], ["bigHitCut", {"th": 20, "p": 25}]],
    ["fill_m08", "boots", "鷹獅的翼爪靴", "鷹獅俯衝時的爪子，第一擊總是從風裡來。", "鷹獅", ["ambush", {"p": 100}], ["weak", {"e": "wind", "c": 20, "p": 20}]],
    ["fill_m09", "ring", "毒蟲的毒囊", "毒蟲的毒囊，越虛弱的獵物越經不起。", "毒蟲", ["poison", {"c": 15, "p": 2, "k": 3}], ["vsMarked", {"p": 15}]],
    ["fill_m10", "cloak", "翼蜘蛛的絲翼", "翼蜘蛛振翅時灑下的絲，一閃身就不見了。", "翼蜘蛛", ["web", {"c": 15, "p": 15}], ["phase", {"c": 5}]],
    ["fill_m11", "shin", "沙漠蜥蜴的鱗片護腿", "沙漠蜥蜴的鱗片，被沙暴打過反而更結實。", "沙漠蜥蜴", ["absorb", {"e": "earth", "p": 20}], ["guard", {"p": 3}]],
    ["fill_m12", "sword1", "盜賊團的彎刀", "盜賊團戰士的彎刀，砍倒一個就想再搶下一個。", "盜賊團戰士", ["gold", {"p": 10}], ["killRush", {"p": 5, "k": 3}]],
    ["fill_m13", "bow", "盜賊團的短弓", "盜賊團弓手的短弓，連射到第五箭時手最穩。", "盜賊團弓手", ["ranged", {"p": 8}], ["echo", {"p": 100}]],
    ["fill_m14", "wand", "盜賊團的咒杖", "盜賊團魔法師的咒杖，咒文裡帶著燒灼的味道。", "盜賊團魔法師", ["mpSteal", {"c": 15, "n": 5}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_m15", "amulet", "惡靈的冥火", "船舶之墓的冥火，飄忽得連刀都砍不中。", "惡靈", ["killMp", {"p": 3}], ["phase", {"c": 5}]],
    ["fill_m16", "claw", "實驗體的腐爪", "實驗體吞下的獵物，連最後一口力氣都不浪費。", "惡魔實驗體(食腐獸)", ["killHp", {"p": 2}], ["overkill", {"p": 50}]],
    ["fill_m17", "ear", "實驗體的火核耳環", "實驗體體內的火核，靠著火焰活下去。", "惡魔實驗體(深淵火靈)", ["absorb", {"e": "fire", "p": 20}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_m18", "dagger", "藍舌的舌刺", "藍舌的舌刺，舔一次就停不下來。", "藍舌", ["lifesteal", {"p": 2}], ["focus", {"p": 3, "k": 5}]],
    ["fill_m19", "dual", "沙鰭的雙鰭刃", "沙鰭在沙中游動的兩片鰭，一來一回都是刀。", "沙鰭", ["double", {"c": 10}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_m20", "katana", "劍齒虎的劍齒刀", "劍齒虎的長牙磨成的刀，等最好的那一刻才出手。", "劍齒虎", ["iai", {"t": 6, "p": 250}], ["execute", {"c": 5, "p": 10}]],
    ["fill_m21", "belt", "食腐獸的胃袋", "食腐獸的胃袋，越吃越有力氣。", "食腐獸", ["killHp", {"p": 2}], ["killRush", {"p": 5, "k": 3}]],
    ["fill_m22", "ring", "特提斯的觸鬚環", "特提斯的觸鬚，纏住的獵物會被拖進深水。", "特提斯", ["entangle", {"c": 10, "p": 15}], ["weak", {"e": "water", "c": 20, "p": 20}]],
    ["fill_m23", "amulet", "閃電球的雷核", "閃電球的雷核，電光會從一個人跳到另一個人身上。", "閃電球", ["chain", {"c": 15, "p": 50}], ["weak", {"e": "wind", "c": 20, "p": 20}]],
    ["fill_m24", "spear", "混沌司祭的長戟", "混沌司祭的長戟，詛咒一層一層刻進同一道傷口。", "混沌的司祭(槍兵)", ["curse", {"c": 10, "p": 10}], ["focus", {"p": 3, "k": 5}]],
    ["fill_m25", "sword2", "混沌騎兵的大劍", "混沌騎兵的大劍，砍穿一個還不夠。", "混沌的司祭(騎兵)", ["melee", {"p": 8}], ["overkill", {"p": 50}]],
    ["fill_m26", "gloves", "混沌野獸的爪套", "混沌野獸的爪套，挨的每一下都會記住。", "混沌的司祭(野獸)", ["berserk", {"p": 15}], ["revenge", {"p": 50}]],
    ["fill_m27", "cloak", "翼魔的蝠翼", "翼魔的蝠翼，收起來就沒人看得見。", "翼魔", ["stealth", {"t": 15, "p": 150}], ["phase", {"c": 5}]],
    ["fill_m28", "helm", "阿努斯的胡狼頭盔", "胡狼神阿努斯的頭盔，看得見每個獵物剩下的壽命。", "底比斯 阿努斯", ["hunt", {"p": 12}], ["execute", {"c": 5, "p": 10}]],
    ["fill_m29", "dagger", "黑阿努斯的冥刃", "黑阿努斯的冥刃，留下的印記五秒後才會發作。", "底比斯 阿努斯(黑)", ["vsMarked", {"p": 15}], ["bomb", {"name": "冥印", "c": 10, "p": 40}]],
    ["fill_m30", "ear", "巴斯的貓眼耳環", "巴斯的貓眼，盯住的獵物看不清方向。", "底比斯 巴斯", ["blind", {"c": 10, "p": 20}], ["phase", {"c": 5}]],
    ["fill_m31", "wand", "紅巴斯的日輪杖", "紅巴斯的日輪杖，日光底下萬物都怕火。", "底比斯 巴斯(紅)", ["magicDmg", {"p": 8}], ["weakAura", {"e": "fire", "t": 12, "p": 20}]],
    ["fill_m32", "shield", "近衛隊長的紋章盾", "近衛隊長的紋章盾，扛住了，全隊就能往前衝。", "拉斯塔巴德近衛隊隊長", ["blockNext", {"p": 50}], ["bigHitCut", {"th": 20, "p": 25}], ["teamDmg", {"p": 4}]],
    ["fill_m33", "boots", "翼龍的皮靴", "翼龍的皮靴，踩過的風都變得鋒利。", "翼龍", ["atk", {"p": 6}], ["weak", {"e": "wind", "c": 20, "p": 20}]],
    ["fill_m34", "ring", "小眼魔的眼珠", "小眼魔的眼珠，被看上一眼腳就動不了。", "小幻象眼魔", ["control", {"c": 5, "d": 3, "name": "石化"}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_m35", "armor", "殭屍王的腐甲", "殭屍王的腐甲，被打得越慘，還手越狠。", "恐怖的殭屍王", ["regen", {"p": 1}], ["revenge", {"p": 50}]],
    ["fill_m36", "belt", "艾莉絲的蛇鱗腰帶", "艾莉絲的蛇鱗，毒與石化從來不分家。", "艾莉絲", ["poison", {"c": 15, "p": 2, "k": 3}], ["control", {"c": 5, "d": 3, "name": "石化"}]],
    ["fill_m37", "amulet", "木乃伊王的聖甲蟲", "木乃伊王陪葬的聖甲蟲，詛咒入侵者燒成灰。", "木乃伊王", ["curse", {"c": 10, "p": 10}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_m38", "cloak", "吸血鬼的血色斗篷", "吸血鬼的斗篷，吸來的血會在身上凝成一層殼。", "馬昆斯吸血鬼", ["lifesteal", {"p": 2}], ["dmgShield", {"p": 3}]],
    ["fill_m39", "shin", "土精靈王的岩護腿", "土精靈王的岩護腿，大地的力量傷不了它的主人。", "土精靈王", ["absorb", {"e": "earth", "p": 20}], ["weakAura", {"e": "earth", "t": 12, "p": 20}]],
    ["fill_m40", "ring", "水精靈王的水滴戒", "水精靈王的水滴，潮水會替它的主人療傷。", "水精靈王", ["absorb", {"e": "water", "p": 20}], ["weakAura", {"e": "water", "t": 12, "p": 20}]],
    ["fill_m41", "boots", "風精靈王的疾風靴", "風精靈王的疾風靴，穿著它就站在風的這一邊。", "風精靈王", ["absorb", {"e": "wind", "p": 20}], ["weakAura", {"e": "wind", "t": 12, "p": 20}]],
    ["fill_m42", "wand", "火精靈王的焰杖", "火精靈王的焰杖，火焰只會燒向敵人。", "火精靈王", ["absorb", {"e": "fire", "p": 20}], ["weakAura", {"e": "fire", "t": 12, "p": 20}]],
    ["fill_m43", "sword2", "范德的騎士劍", "騎士范德的騎士劍，盯上的對手絕不放過。", "騎士范德", ["block", {"c": 6}], ["focus", {"p": 3, "k": 5}]],
    ["fill_m44", "amulet", "深淵水靈的潮珠", "深淵水靈凝成的潮珠，冰冷得能凍穿任何防禦。", "深淵水靈", ["res", {"k": "resWater", "n": 20}], ["weak", {"e": "water", "c": 20, "p": 20}], ["vsWeak", {"p": 15}]],
    ["fill_m45", "ear", "深淵風靈的風環", "深淵風靈纏成的風環，風聲裡藏著弱點的位置。", "深淵風靈", ["res", {"k": "resWind", "n": 20}], ["weak", {"e": "wind", "c": 20, "p": 20}], ["vsWeak", {"p": 15}]],
    ["fill_m46", "belt", "深淵火靈的焰環", "深淵火靈燒成的焰環，被它照到的都會怕火。", "深淵火靈", ["res", {"k": "resFire", "n": 20}], ["weak", {"e": "fire", "c": 20, "p": 20}], ["vsWeak", {"p": 15}]],
    ["fill_m47", "wand", "巴風特司祭的骨杖", "巴風特司祭的骨杖，詛咒會順著屍體一路傳下去。", "死亡的司祭(巴風特)", ["curse", {"c": 10, "p": 10}], ["chain", {"c": 15, "p": 50}]],
    ["fill_m48", "blunt2", "巴列斯司祭的戰鎚", "巴列斯司祭的戰鎚，砸碎一個，餘勁還能再砸一個。", "死亡的司祭(巴列斯)", ["berserk", {"p": 15}], ["overkill", {"p": 50}]],
    ["fill_m49", "helm", "惡魔司祭的角冠", "惡魔司祭的角冠，戴上它，咒文都帶著硫磺味。", "死亡的司祭(惡魔)", ["magicDmg", {"p": 8}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_m50", "ear", "小惡魔的火叉耳環", "小惡魔的火叉，第一下總是從背後來。", "火焰之影親衛兵(小惡魔)", ["ambush", {"p": 100}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_m51", "gloves", "巴列斯親衛的鐵拳套", "巴列斯親衛的鐵拳，挨了打就要加倍打回去。", "火焰之影親衛兵(巴列斯)", ["melee", {"p": 8}], ["revenge", {"p": 50}]],
    ["fill_m52", "shield", "巴風特親衛的山羊盾", "巴風特親衛的山羊盾，撞上來的都會被彈回去。", "火焰之影親衛兵(巴風特)", ["block", {"c": 6}], ["reflect", {"c": 15, "p": 30}]],
    ["fill_m53", "cloak", "思克巴親衛的翅膜", "思克巴親衛的翅膜，輕輕一閃就讓開了攻擊。", "火焰之影親衛兵(思克巴)", ["allyDmg", {"p": 10}], ["phase", {"c": 5}]],
    ["fill_m54", "armor", "惡魔親衛的焦甲", "惡魔親衛的焦甲，在火裡泡過，再大的火也只是溫暖。", "火焰之影親衛兵(惡魔)", ["absorb", {"e": "fire", "p": 20}], ["bigHitCut", {"th": 20, "p": 25}]],
    ["fill_m55", "spear", "親衛槍兵的焰矛", "親衛槍兵的焰矛，刺進去的地方會一直燒。", "火焰之影親衛兵(槍兵)", ["hunt", {"p": 12}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_m56", "boots", "親衛騎兵的馬靴", "親衛騎兵的馬靴，一路踏過去，越踏越快。", "火焰之影親衛兵(騎兵)", ["atk", {"p": 6}], ["killRush", {"p": 5, "k": 3}]],
    ["fill_m57", "helm", "親衛隊長的山羊盔", "親衛隊長的山羊盔，隊長不倒，隊伍就不散。", "火焰之影親衛隊(巴風特)", ["teamDmg", {"p": 4}], ["bigHitCut", {"th": 20, "p": 25}]],
    ["fill_m58", "ring", "炎魔分身的火影戒", "炎魔分身的火影，你的每五次攻擊裡，總有一次是它替你出手。", "炎魔的分身", ["echo", {"p": 100}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_m59", "claw", "炎魔惡魔的焦爪", "炎魔惡魔的焦爪，爪子劃過的地方會冒出火焰。", "炎魔的惡魔", ["pulse", {"name": "火焰", "t": 8, "p": 60}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_m60", "ear", "咆哮翼魔的聲囊", "咆哮翼魔的聲囊，吼聲會震得一整排敵人發暈。", "實驗變異怪(咆哮翼魔)", ["control", {"c": 5, "d": 3, "name": "暈眩"}], ["chain", {"c": 15, "p": 50}]],
    ["fill_m61", "shield", "水晶惡魔的晶盾", "水晶惡魔的晶盾，連魔法都會被它照回去。", "實驗變異怪(水晶惡魔)", ["reflect", {"c": 15, "p": 30}], ["mirror", {"c": 10, "p": 50}]],
    ["fill_m62", "ring", "潔尼斯的女王戒", "潔尼斯女王的戒指，咒文到了它面前會原路折返。", "潔尼斯女王", ["magicDmg", {"p": 8}], ["mirror", {"c": 10, "p": 50}]],
    ["fill_m63", "amulet", "幻象眼魔的幻眼", "幻象眼魔的幻眼，看見的永遠不是真的。", "幻象眼魔", ["blind", {"c": 10, "p": 20}], ["phase", {"c": 5}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_m64", "dagger", "吸血鬼的獠牙", "吸血鬼的獠牙，吸來的血一半留著當鎧甲。", "吸血鬼", ["lifesteal", {"p": 2}], ["dmgShield", {"p": 3}]],
    ["fill_m65", "gloves", "殭屍王的腐手", "殭屍王的腐手，每一下痛楚都化成力氣。", "殭屍王", ["killHp", {"p": 2}], ["revenge", {"p": 50}]],
    ["fill_m66", "boots", "黑豹的軟墊靴", "黑豹的軟墊靴，悄無聲息地咬住就不鬆口。", "黑豹", ["ambush", {"p": 100}], ["focus", {"p": 3, "k": 5}]],
    ["fill_m67", "belt", "支配木乃伊王的裹屍布", "支配者木乃伊王的裹屍布，詛咒會在獵物身上慢慢發酵。", "木乃伊王(支配)", ["curse", {"c": 10, "p": 10}], ["bomb", {"name": "詛咒", "c": 10, "p": 40}]],
    ["fill_m68", "ear", "支配艾莉絲的蛇眼", "支配者艾莉絲的蛇眼，被看住的獵物連逃都忘了。", "艾莉絲(支配)", ["control", {"c": 5, "d": 3, "name": "石化"}], ["vsMarked", {"p": 15}]],
    ["fill_m69", "sword1", "支配范德的斷罪劍", "支配者范德的斷罪劍，殘存的敵人一劍了斷。", "騎士范德(支配)", ["block", {"c": 6}], ["execute", {"c": 5, "p": 10}]],
    ["fill_m70", "wand", "巫妖的冥杖", "巫妖的冥杖，冥火會從天上找到每一個敵人。", "巫妖", ["killMp", {"p": 3}], ["starfall", {"name": "冥火", "t": 10, "p": 80}]],
    ["fill_m71", "blunt2", "烏格奴斯的巨鎚", "烏格奴斯的巨鎚，砸下去連大地都裂出弱點。", "烏格奴斯", ["pulse", {"name": "地震", "t": 8, "p": 60}], ["weakAura", {"e": "earth", "t": 12, "p": 20}]],
    ["fill_b01", "sword1", "哈蒙將軍的怨劍", "哈蒙將軍不肯安息的怨念，倒下了也要站起來報仇。", "哈蒙將軍的怨靈", ["revive", {"cd": 240, "h": 20}], ["block", {"c": 6}], ["revenge", {"p": 50}]],
    ["fill_b02", "gloves", "沙人的砂礫拳套", "沙人的砂礫拳套，揮出去就是一陣沙暴。", "沙人", ["blind", {"c": 10, "p": 20}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_b03", "shield", "岩石野獸的岩盾", "岩石野獸的岩盾，越重的攻擊越打不穿。", "岩石野獸", ["block", {"c": 6}], ["reflect", {"c": 15, "p": 30}], ["bigHitCut", {"th": 20, "p": 25}]],
    ["fill_b04", "blunt2", "岩石戰士的石鎚", "岩石戰士的石鎚，每一下都讓大地鬆動。", "岩石戰士", ["pulse", {"name": "地震", "t": 8, "p": 60}], ["weakAura", {"e": "earth", "t": 12, "p": 20}]],
    ["fill_b05", "armor", "墳墓守護者的石棺甲", "墳墓守護者的石棺，裡面的人怎樣都不會死去。", "墳墓守護者", ["physCut", {"p": 5}], ["lastStand", {"cd": 180, "p": 20}]],
    ["fill_b06", "shield", "巨大守護者的墓門盾", "巨大守護者的墓門，擋下的攻擊都會記在帳上。", "巨大墳墓守護者", ["block", {"c": 6}], ["shield", {"t": 15, "p": 5}], ["revenge", {"p": 50}]],
    ["fill_b07", "spear", "巴列斯的獄炎戟", "巴列斯的獄炎戟，燒穿一個還會燒向下一個。", "炎魔的巴列斯", ["berserk", {"p": 15}], ["weak", {"e": "fire", "c": 20, "p": 20}], ["overkill", {"p": 50}]],
    ["fill_b08", "cloak", "墮落的黑翼", "墮落天使的黑翼，詛咒與鮮血是它的供品。", "墮落", ["curse", {"c": 10, "p": 10}], ["lifesteal", {"p": 2}], ["phase", {"c": 5}]],
    ["fill_b09", "wand", "扭曲女王的權杖", "扭曲女王的權杖，所有咒文都會繞回施法的人身上。", "扭曲的潔尼斯女王", ["magicDmg", {"p": 8}], ["curse", {"c": 10, "p": 10}], ["mirror", {"c": 10, "p": 50}]],
    ["fill_b10", "ear", "不幸眼魔的邪眼", "不幸眼魔的邪眼，被看上的人只剩石頭與黑暗。", "不幸的幻象眼魔", ["control", {"c": 5, "d": 3, "name": "石化"}], ["blind", {"c": 10, "p": 20}]],
    ["fill_b11", "cloak", "恐怖吸血鬼的夜之斗篷", "恐怖吸血鬼的夜之斗篷，夜裡出手，血化成盾。", "恐怖的吸血鬼", ["lifesteal", {"p": 2}], ["stealth", {"t": 15, "p": 150}], ["dmgShield", {"p": 3}]],
    ["fill_b12", "ring", "狄高的水之心", "水之領域狄高的心臟，潮水在它四周永不止息。", "狄高", ["absorb", {"e": "water", "p": 20}], ["weakAura", {"e": "water", "t": 12, "p": 20}], ["vsWeak", {"p": 15}]],
    ["fill_b13", "amulet", "安加斯的火之心", "火之領域安加斯的心臟，靠近的一切都會燒起來。", "安加斯", ["absorb", {"e": "fire", "p": 20}], ["weakAura", {"e": "fire", "t": 12, "p": 20}], ["pulse", {"name": "火焰", "t": 8, "p": 60}]],
    ["fill_b14", "boots", "巴薩斯的風之心", "風之領域巴薩斯的心臟，風會替它的主人多揮一刀。", "巴薩斯", ["absorb", {"e": "wind", "p": 20}], ["weakAura", {"e": "wind", "t": 12, "p": 20}], ["double", {"c": 10}]],
    ["fill_b15", "dual", "史雷佛的暗殺雙刃", "暗殺軍王的雙刃，隱身、出手、了結，一氣呵成。", "暗殺軍王史雷佛", ["stealth", {"t": 15, "p": 150}], ["execute", {"c": 5, "p": 10}], ["hunt", {"p": 12}]],
    ["fill_b16", "gloves", "死亡殭屍王的屍爪", "死亡殭屍王的屍爪，死過一次的人不怕再死。", "死亡的殭屍王", ["killHp", {"p": 2}], ["revive", {"cd": 240, "h": 20}]],
    ["fill_b17", "sword2", "火焰之影的魔劍", "火焰之影的魔劍，劍上的暗焰會在敵陣裡爆開。", "火焰之影", ["pulse", {"name": "暗焰", "t": 8, "p": 60}], ["berserk", {"p": 15}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_b18", "claw", "巴蘭卡的獸王爪", "巴蘭卡的獸王爪，魔獸聞到血腥就會趕來。", "魔獸軍王巴蘭卡", ["summon", {"name": "魔獸", "p": 30}], ["focus", {"p": 3, "k": 5}], ["killRush", {"p": 5, "k": 3}]],
    ["fill_b19", "wand", "蕾雅的法令權杖", "蕾雅的法令權杖，違抗法令的咒文會被原封退回。", "法令軍王蕾雅", ["curse", {"c": 10, "p": 10}], ["shield", {"t": 15, "p": 5}], ["mirror", {"c": 10, "p": 50}]],
    ["fill_b20", "boots", "地獄黑豹的影步靴", "地獄黑豹的影步靴，影子總比本體快一步出手。", "地獄的黑豹", ["ambush", {"p": 100}], ["echo", {"p": 100}]],
    ["fill_b21", "ring", "賽尼斯的魔女戒", "魔女賽尼斯的戒指，咒文會在敵人之間跳來跳去。", "賽尼斯(首領)", ["magicDmg", {"p": 8}], ["mpSteal", {"c": 15, "n": 5}], ["chain", {"c": 15, "p": 50}]],
    ["fill_b22", "sword2", "肯恩的反逆大劍", "反王肯恩的大劍，越是被逼到絕境越是兇狠。", "反王肯恩", ["melee", {"p": 8}], ["lastStand", {"cd": 180, "p": 20}], ["revenge", {"p": 50}]],
    ["fill_b23", "belt", "不死木乃伊王的黃金腰帶", "不死木乃伊王的黃金腰帶，詛咒永遠不會消失。", "不死的木乃伊王", ["curse", {"c": 10, "p": 10}], ["revive", {"cd": 240, "h": 20}], ["bomb", {"name": "詛咒", "c": 10, "p": 40}]],
    ["fill_b24", "ear", "冷酷艾莉絲的蛇髮", "冷酷艾莉絲的蛇髮，毒牙與石化之眼一起發作。", "冷酷的艾莉絲", ["poison", {"c": 15, "p": 2, "k": 3}], ["control", {"c": 5, "d": 3, "name": "石化"}], ["vsMarked", {"p": 15}]],
    ["fill_b25", "amulet", "深淵之主的元素珠", "深淵之主的元素珠，四種元素輪流撕開敵人的防禦。", "深淵之主", ["res4", {"n": 10}], ["weakAura", {"e": "rand", "t": 12, "p": 20}], ["vsWeak", {"p": 15}]],
    ["fill_b26", "armor", "大地魔像的岩甲", "大地魔像的岩甲，大地的攻擊只會讓它更硬。", "佩特拉大地魔像", ["physCut", {"p": 5}], ["thorn", {"c": 20, "p": 5}], ["absorb", {"e": "earth", "p": 20}]],
    ["fill_b27", "gloves", "佩特拉魔像的岩拳", "佩特拉魔像的岩拳，攻守都硬得像石頭。", "佩特拉魔像", ["melee", {"p": 8}], ["block", {"c": 6}]],
    ["fill_b28", "shield", "佩特拉守護者的古盾", "佩特拉守護者的古盾，守了廢墟千年從未被打穿。", "佩特拉守護者", ["block", {"c": 6}], ["guard", {"p": 3}], ["bigHitCut", {"th": 20, "p": 25}]],
    ["fill_b29", "cloak", "不死鳥的羽衣", "不死鳥的羽衣，燃盡之後還會從灰裡飛起來。", "不死鳥", ["revive", {"cd": 240, "h": 20}], ["absorb", {"e": "fire", "p": 20}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_b30", "blunt2", "古代巨人的巨木棒", "古代巨人的巨木棒，砸倒一個，地震還會傳到下一個。", "古代巨人", ["pulse", {"name": "地震", "t": 8, "p": 60}], ["berserk", {"p": 15}], ["overkill", {"p": 50}]],
    ["fill_b31", "ring", "冰魔的冰核", "冰魔的冰核，寒氣會鑽進敵人的骨頭裡。", "冰魔", ["absorb", {"e": "water", "p": 20}], ["control", {"c": 5, "d": 3, "name": "冰凍"}], ["weak", {"e": "water", "c": 20, "p": 20}]],
    ["fill_b32", "helm", "阿努比斯的胡狼冠", "阿努比斯的胡狼冠，秤過靈魂的重量，再取走它。", "底比斯 阿努比斯", ["hunt", {"p": 12}], ["execute", {"c": 5, "p": 10}], ["killMp", {"p": 3}]],
    ["fill_b33", "bow", "賀洛斯的鷹眼弓", "賀洛斯的鷹眼，從高空就看得見獵物的破綻。", "底比斯 賀洛斯", ["ranged", {"p": 8}], ["ambush", {"p": 100}], ["weak", {"e": "wind", "c": 20, "p": 20}]],
    ["fill_b34", "wand", "海露拜的冥法杖", "冥法軍王的權杖，冥火從天而降，骷髏從地而起。", "冥法軍王海露拜", ["curse", {"c": 10, "p": 10}], ["summon", {"name": "骷髏", "p": 30}], ["starfall", {"name": "冥火", "t": 10, "p": 80}]],
    ["fill_b35", "helm", "混沌的面甲", "混沌的面甲，戴上它的人周圍什麼都會亂掉。", "混沌", ["curse", {"c": 10, "p": 10}], ["guard", {"p": 3}], ["weakAura", {"e": "rand", "t": 12, "p": 20}]],
    ["fill_b36", "spear", "死亡的鐮槍", "死亡的鐮槍，揮過的地方不會留下活口。", "死亡", ["hunt", {"p": 12}], ["execute", {"c": 5, "p": 10}], ["killHp", {"p": 2}]],
    ["fill_b37", "dagger", "史勒夫的毒針", "史勒夫的毒針，刺下去的毒五秒後才真正發作。", "可疑的魔族史勒夫", ["poison", {"c": 15, "p": 2, "k": 3}], ["stealth", {"t": 15, "p": 150}], ["bomb", {"name": "毒", "c": 10, "p": 40}]],
    ["fill_b38", "armor", "變異實驗體的再生肉甲", "變異實驗體的再生肉甲，傷口長回來時會帶著怒氣。", "變異實驗體", ["regen", {"p": 1}], ["shield", {"t": 15, "p": 5}], ["revenge", {"p": 50}]],
    ["fill_b39", "belt", "須曼的湖底鱗帶", "地底湖須曼的鱗帶，湖水會纏住每一個敵人。", "須曼", ["absorb", {"e": "water", "p": 20}], ["entangle", {"c": 10, "p": 15}], ["weak", {"e": "water", "c": 20, "p": 20}]],
    ["fill_b40", "wand", "冰之女王的冰晶杖", "冰之女王的冰晶杖，整片戰場都會被冰封。", "冰之女王", ["control", {"c": 5, "d": 3, "name": "冰凍"}], ["magicDmg", {"p": 8}], ["weakAura", {"e": "water", "t": 12, "p": 20}], ["shield", {"t": 15, "p": 5}]],
    ["fill_b41", "ear", "玉藻的九尾耳飾", "玉藻九條尾巴上的狐火，真身從來不在你看見的地方。", "白面金毛九尾狐・玉藻", ["summon", {"name": "狐火", "p": 30}], ["blind", {"c": 10, "p": 20}], ["starfall", {"name": "狐火", "t": 10, "p": 80}], ["phase", {"c": 5}]],
    ["fill_b42", "sword2", "闇黑范德的黑騎士劍", "闇黑范德的黑騎士劍，擋下一劍就還一劍，一劍比一劍重。", "闇黑的騎士范德", ["block", {"c": 6}], ["blockNext", {"p": 50}], ["focus", {"p": 3, "k": 5}]],
    ["fill_b43", "ring", "史塔伯洛的厄運戒", "史塔伯洛的厄運戒，把霉運種在敵人身上。", "不幸的史塔伯洛", ["curse", {"c": 10, "p": 10}], ["gold", {"p": 10}], ["bomb", {"name": "厄運", "c": 10, "p": 40}]],
    ["fill_b44", "amulet", "歪曲女王的項鍊", "歪曲女王的項鍊，魔法在它面前會扭曲回去。", "歪曲的潔尼斯女王", ["magicDmg", {"p": 8}], ["shield", {"t": 15, "p": 5}], ["mirror", {"c": 10, "p": 50}]],
    ["fill_b45", "helm", "支配眼魔的眼冠", "支配者眼魔的眼冠，能看穿大地的弱點。", "不幸的幻象眼魔(支配)", ["control", {"c": 5, "d": 3, "name": "石化"}], ["guard", {"p": 3}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_b46", "ring", "支配吸血鬼的血戒", "支配者吸血鬼的血戒，血喝得越多，盾就越厚。", "恐怖的吸血鬼(支配)", ["lifesteal", {"p": 2}], ["berserk", {"p": 15}], ["dmgShield", {"p": 3}]],
    ["fill_b47", "amulet", "琪娜的長老聖印", "長老琪娜的聖印，護著持有者，也點燃敵人。", "長老．琪娜", ["regen", {"p": 1}], ["shield", {"t": 15, "p": 5}], ["weak", {"e": "fire", "c": 20, "p": 20}]],
    ["fill_b48", "wand", "艾迪爾的長老杖", "長老艾迪爾的法杖，偷來的魔力化成寒流。", "長老．艾迪爾", ["magicDmg", {"p": 8}], ["mpSteal", {"c": 15, "n": 5}], ["weak", {"e": "water", "c": 20, "p": 20}]],
    ["fill_b49", "ear", "巴塔斯的長老耳環", "長老巴塔斯的耳環，聽得見咒文，也聽得見風。", "長老．巴塔斯", ["guard", {"p": 3}], ["magicCut", {"p": 5}], ["weak", {"e": "wind", "c": 20, "p": 20}]],
    ["fill_b50", "ring", "巴洛斯的長老戒", "長老巴洛斯的戒指，詛咒會從腳下的土裡長出來。", "長老．巴洛斯", ["curse", {"c": 10, "p": 10}], ["killMp", {"p": 3}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_b51", "belt", "泰瑪斯的長老腰帶", "長老泰瑪斯的腰帶，危急時會張開一道光。", "長老．泰瑪斯", ["regen", {"p": 1}], ["invuln", {"th": 30, "d": 2, "cd": 120}]],
    ["fill_b52", "boots", "安迪斯的長老靴", "長老安迪斯的靴子，快得讓人以為有兩個他。", "長老．安迪斯", ["double", {"c": 10}], ["ambush", {"p": 100}], ["echo", {"p": 100}]],
    ["fill_b53", "cloak", "拉曼斯的長老斗篷", "長老拉曼斯的斗篷，咒文打上去只會被彈開。", "長老．拉曼斯", ["magicCut", {"p": 5}], ["mirror", {"c": 10, "p": 50}]],
    ["fill_b54", "helm", "巴陸德的長老冠", "長老巴陸德的冠冕，讓整支隊伍看得見敵人的弱點。", "長老．巴陸德", ["teamDmg", {"p": 4}], ["lowHpTeam", {"p": 3}], ["vsWeak", {"p": 15}]],
    ["fill_b55", "amulet", "不滅巫妖的命匣", "不滅巫妖的命匣，只要命匣還在，巫妖就不會真的死去。", "不滅的巫妖", ["revive", {"cd": 240, "h": 20}], ["killMp", {"p": 3}], ["starfall", {"name": "冥火", "t": 10, "p": 80}]],
    ["fill_b56", "spear", "鐮刀死神的大鐮", "鐮刀死神的大鐮，一揮就收走殘存的生命。", "邪惡的鐮刀死神", ["hunt", {"p": 12}], ["execute", {"c": 5, "p": 10}], ["overkill", {"p": 50}]],
    ["fill_b57", "chainsword", "炎魔的獄火鞭", "炎魔的獄火鞭，抽到哪裡，哪裡就是地獄。", "炎魔", ["pulse", {"name": "獄火", "t": 8, "p": 60}], ["berserk", {"p": 15}], ["absorb", {"e": "fire", "p": 20}], ["weakAura", {"e": "fire", "t": 12, "p": 20}]],
    ["fill_b58", "armor", "支配殭屍王的屍甲", "支配者殭屍王的屍甲，死不了，也忘不了痛。", "死亡的殭屍王(支配)", ["physCut", {"p": 5}], ["revive", {"cd": 240, "h": 20}], ["revenge", {"p": 50}]],
    ["fill_b59", "claw", "支配黑豹的影爪", "支配者黑豹的影爪，影子會在第五下替你補上一擊。", "地獄的黑豹(支配)", ["ambush", {"p": 100}], ["hunt", {"p": 12}], ["echo", {"p": 100}]],
    ["fill_b60", "helm", "支配木乃伊王的黃金面具", "支配者木乃伊王的黃金面具，詛咒比主人活得更久。", "不死的木乃伊王(支配)", ["curse", {"c": 10, "p": 10}], ["lastStand", {"cd": 180, "p": 20}], ["bomb", {"name": "詛咒", "c": 10, "p": 40}]],
    ["fill_b61", "dagger", "殘忍艾莉絲的蛇牙", "殘忍艾莉絲的蛇牙，咬住就不會鬆口。", "殘忍的艾莉絲", ["poison", {"c": 15, "p": 2, "k": 3}], ["vsMarked", {"p": 15}], ["focus", {"p": 3, "k": 5}]],
    ["fill_b62", "shield", "黑暗范德的黑騎士盾", "黑暗范德的黑騎士盾，重擊打上去就被原樣送回去。", "黑暗的騎士范德", ["block", {"c": 6}], ["reflect", {"c": 15, "p": 30}], ["bigHitCut", {"th": 20, "p": 25}]],
    ["fill_b63", "boots", "風龍守護者的風靴", "風龍守護者的風靴，乘風而行，風就不會傷它。", "風龍的守護者", ["absorb", {"e": "wind", "p": 20}], ["atk", {"p": 6}], ["weak", {"e": "wind", "c": 20, "p": 20}]],
    ["fill_b64", "ear", "支配巫妖的魂火", "支配者巫妖的魂火，連鎖的冥火會燒遍敵陣。", "不滅的巫妖(支配)", ["magicDmg", {"p": 8}], ["invuln", {"th": 30, "d": 2, "cd": 120}], ["chain", {"c": 15, "p": 50}]],
    ["fill_b65", "gloves", "奧馬爾的傲慢之拳", "奧馬爾的傲慢之拳，挨的每一拳都會連本帶利還回去。", "傲慢的奧馬爾", ["melee", {"p": 8}], ["berserk", {"p": 15}], ["block", {"c": 6}], ["revenge", {"p": 50}]],
    ["fill_b66", "sword2", "烏格奴斯的傲慢大劍", "烏格奴斯的傲慢大劍，倒下一個，力道就壓向下一個。", "傲慢的烏格奴斯", ["pulse", {"name": "重擊", "t": 8, "p": 60}], ["lastStand", {"cd": 180, "p": 20}], ["guard", {"p": 3}], ["overkill", {"p": 50}]],
    ["fill_b67", "shin", "風泥龍的鱗脛甲", "風泥龍的鱗片，在風裡反而更堅韌。", "泥龍(風)", ["absorb", {"e": "wind", "p": 20}], ["physCut", {"p": 5}]],
    ["fill_b68", "belt", "地泥龍的泥鱗帶", "地泥龍的泥鱗，大地會慢慢把它的傷口填平。", "泥龍(地)", ["absorb", {"e": "earth", "p": 20}], ["regen", {"p": 1}]],
    ["fill_b69", "bow", "風荒龍的翼骨弓", "風荒龍的翼骨弓，射出去的箭帶著龍息。", "荒龍(風)", ["ranged", {"p": 8}], ["pulse", {"name": "龍息", "t": 8, "p": 60}], ["weak", {"e": "wind", "c": 20, "p": 20}]],
    ["fill_b70", "shield", "地荒龍的鱗盾", "地荒龍的鱗盾，連大地本身都撞不開。", "荒龍(地)", ["block", {"c": 6}], ["absorb", {"e": "earth", "p": 20}], ["weak", {"e": "earth", "c": 20, "p": 20}]],
    ["fill_b71", "dual", "支配死神的雙鐮", "支配者死神的雙鐮，一左一右，收割得更快。", "邪惡的鐮刀死神(支配)", ["hunt", {"p": 12}], ["double", {"c": 10}], ["execute", {"c": 5, "p": 10}]],
    ["fill_b72", "armor", "恐怖安塔瑞斯的龍鱗甲", "恐怖安塔瑞斯的龍鱗，被它擋下的攻擊都會付出代價。", "恐怖的安塔瑞斯", ["physCut", {"p": 5}], ["absorb", {"e": "earth", "p": 20}], ["thorn", {"c": 20, "p": 5}], ["bigHitCut", {"th": 20, "p": 25}]],
    ["fill_b73", "blunt2", "安塔瑞斯的地龍牙鎚", "地龍安塔瑞斯的獠牙，每一次落地都讓大地崩裂。", "安塔瑞斯", ["pulse", {"name": "地震", "t": 8, "p": 60}], ["berserk", {"p": 15}], ["weakAura", {"e": "earth", "t": 12, "p": 20}], ["overkill", {"p": 50}]],
    ["fill_b74", "wand", "法利昂的水龍珠杖", "水龍法利昂的龍珠，潮水會淹沒整片戰場。", "法利昂", ["splash", {"c": 15, "p": 40}], ["magicDmg", {"p": 8}], ["weakAura", {"e": "water", "t": 12, "p": 20}], ["vsWeak", {"p": 15}]],
    ["fill_b75", "sword2", "巴拉卡斯的火龍牙劍", "火龍巴拉卡斯的獠牙，龍息一次比一次猛烈。", "巴拉卡斯", ["pulse", {"name": "龍息", "t": 8, "p": 60}], ["melee", {"p": 8}], ["weakAura", {"e": "fire", "t": 12, "p": 20}], ["killRush", {"p": 5, "k": 3}]],
    ["fill_b76", "bow", "林德拜爾的風龍弓", "風龍林德拜爾的翼骨，箭會隨著風在敵陣裡跳躍。", "恐怖的林德拜爾", ["ranged", {"p": 8}], ["double", {"c": 10}], ["weakAura", {"e": "wind", "t": 12, "p": 20}], ["chain", {"c": 15, "p": 50}]],
    ["fill_b77", "katana", "丹特斯的冥皇刀", "冥皇丹特斯的佩刀，一刀斬斷生死的界線。", "冥皇丹特斯", ["iai", {"t": 6, "p": 250}], ["revive", {"cd": 240, "h": 20}], ["teamDmg", {"p": 4}], ["execute", {"c": 5, "p": 10}]],
    ["fill_b78", "spear", "謀叛肯恩的叛旗槍", "謀叛者肯恩的叛旗，旗下的人越多，叛亂就越兇。", "反王肯恩(謀叛)", ["perAlly", {"p": 2}], ["allyDmg", {"p": 10}], ["killRush", {"p": 5, "k": 3}]],
    ["fill_b79", "amulet", "謀叛賽尼斯的魔女心", "謀叛魔女賽尼斯的心臟，還在跳著詛咒的節拍。", "魔女賽尼斯(謀叛)", ["curse", {"c": 10, "p": 10}], ["magicDmg", {"p": 8}], ["mpSteal", {"c": 15, "n": 5}], ["mirror", {"c": 10, "p": 50}]]
  ];

  // ── 分階 ──
  var tier = function (n, a) { return a != null ? (a >= 5 ? 4 : 3) : n >= 10 ? 2 : n >= 5 ? 1 : 0; };
  var STAGE_N = ['本體', '+5', '+10', '昇華支配', '昇華支配 +5'];
  var MP = [1, 1.25, 1.5, 2.4, 3.5], MC = [1, 1.2, 1.4, 1.8, 2.2], MT = [1, 1.1, 1.2, 1.4, 1.6], MK = [0, 0, 1, 2, 3], MD = [1, 1.15, 1.3, 1.6, 2];
  var r1 = function (x) { return Math.round(x * 10) / 10; };
  var val = function (o, s) {
    var v = {};
    Object.keys(o).forEach(function (k) {
      var x = o[k];
      if (Array.isArray(x)) { v[k] = x[s]; return; }   // 進階特效（afk-relicevo）：每階直接寫數字
      if (typeof x !== 'number') { v[k] = x; return; }
      if (k === 'p' || k === 'n' || k === 'h') v[k] = r1(x * MP[s]);
      else if (k === 'c') v[k] = Math.min(100, Math.round(x * MC[s]));
      else if (k === 't' || k === 'cd') v[k] = r1(x / MT[s]);
      else if (k === 'k') v[k] = x + MK[s];
      else if (k === 'd') v[k] = r1(x * MD[s]);
      else v[k] = x;
    });
    return v;
  };
  var SAVES = { invuln: 1, lastStand: 1, revive: 1, husk: 1 };
  var TXT = {
    acid: function (v) { return '攻擊命中時讓目標 AC +' + v.p + '（最多 ' + v.k + ' 層）'; },
    husk: function (v) { return '倒下時留下空殼：保住 1 HP 並 ' + v.d + ' 秒不受傷害（冷卻 ' + v.cd + ' 秒）'; },
    shadow: function (v) { return '影分身斬：每 ' + v.t + ' 秒影子追加一次攻擊（你近 5 秒每秒傷害 ' + v.p + '%）'; },
    scarab: function (v) { return '聖甲蟲群：每 ' + v.t + ' 秒咬全體敵人（你近 5 秒每秒傷害 ' + v.p + '%）並上一層弱點'; },
    forkRush: function (v) { return '火叉連刺：對新目標的前 3 下傷害 +' + v.p + '%'; },
    thirst: function (v) { return '血之渴望：HP 低於 30% 時吸血 +' + v.p + '%'; },
    teamRegen: function (v) { return '清流：全隊每 ' + v.t + ' 秒恢復最大 HP ' + v.p + '%'; },
    windBlade: function (v) { return '攻擊命中時 ' + v.c + '% 追加風刃（' + v.p + '% 傷害）'; },
    burnHit: function (v) { return '攻擊命中時 ' + v.c + '% 讓目標燃燒 5 秒，每秒造成你近 5 秒每秒傷害 ' + v.p + '%'; },
    vow: function (v) { return '黑騎士之誓：隊友 HP 低於 30% 時你替他吃下一擊（冷卻 ' + v.cd + ' 秒）'; },
    regen: function (v) { return '每 10 秒恢復最大 HP ' + v.p + '%'; },
    summon: function (v) { return '召喚「' + v.name + '」協戰：戰鬥中每 3 秒攻擊目標一次，造成你近 5 秒每秒傷害 ' + v.p + '%（算召喚物：寵物・召喚物・守衛的傷害加成都有效）'; },
    share: function (v) { return '受到的傷害 −' + v.p + '%（召喚物分擔）'; },
    entangle: function (v) { return '攻擊命中時 ' + v.c + '% 纏繞目標 5 秒：目標造成的傷害 −' + v.p + '%'; },
    web: function (v) { return '受到攻擊時 ' + v.c + '% 用絲網纏住攻擊者 5 秒：它造成的傷害 −' + v.p + '%'; },
    vsMarked: function (v) { return '對被纏繞、詛咒、中毒的目標傷害 +' + v.p + '%'; },
    curse: function (v) { return '攻擊命中時 ' + v.c + '% ' + (v.name || '詛咒') + '目標 8 秒：目標受到的傷害 +' + v.p + '%'; },
    thorn: function (v) { return '受到近距離攻擊時 ' + v.c + '% 讓攻擊者中毒 5 秒，每秒受到你近 5 秒每秒傷害 ' + v.p + '%'; },
    poison: function (v) { return '攻擊命中時 ' + v.c + '% 讓目標中毒一層（最多 ' + v.k + ' 層，8 秒），每層每秒造成你近 5 秒每秒傷害 ' + v.p + '%'; },
    block: function (v) { return '受到物理攻擊時 ' + v.c + '% 格擋（這一下不受傷害）'; },
    blockNext: function (v) { return '格擋之後，下一次攻擊傷害 +' + v.p + '%'; },
    stealth: function (v) { return '每 ' + v.t + ' 秒隱身一次，下一次攻擊傷害 +' + v.p + '%'; },
    gold: function (v) { return '打倒怪物得到的金幣 +' + v.p + '%'; },
    exp: function (v) { return '得到的經驗值 +' + v.p + '%'; },
    allyDmg: function (v) { return '傭兵、寵物、召喚物造成的傷害 +' + v.p + '%'; },
    petDmg: function (v) { return '寵物、召喚物造成的傷害 +' + v.p + '%'; },
    lowHpTeam: function (v) { return '你的 HP 每少 25%，全隊受到的傷害 −' + v.p + '%（最多 3 段）'; },
    mpSteal: function (v) { return '攻擊命中時 ' + v.c + '% 吸取 ' + Math.round(v.n) + ' 點 MP'; },
    double: function (v) { return '近距離、遠距離攻擊命中時 ' + v.c + '% 再追加一次同樣的傷害'; },
    splash: function (v) { return '魔法命中時 ' + v.c + '% 捲起水柱，其他敵人各受到這次傷害 ' + v.p + '%'; },
    magicCut: function (v) { return '受到的魔法傷害 −' + v.p + '%'; },
    physCut: function (v) { return '受到的物理傷害 −' + v.p + '%'; },
    guard: function (v) { return '受到的物理、魔法傷害各 −' + v.p + '%'; },
    ranged: function (v) { return '遠距離攻擊傷害 +' + v.p + '%'; },
    melee: function (v) { return '近距離攻擊傷害 +' + v.p + '%'; },
    atk: function (v) { return '近距離、遠距離攻擊傷害 +' + v.p + '%'; },
    magicDmg: function (v) { return '魔法傷害 +' + v.p + '%'; },
    berserk: function (v) { return '狂暴：HP 低於 50% 時造成的傷害 +' + v.p + '%'; },
    hunt: function (v) { return '對 HP 低於 50% 的目標傷害 +' + v.p + '%'; },
    lifesteal: function (v) { return '造成傷害的 ' + v.p + '% 轉為自己的 HP'; },
    pulse: function (v) { return '戰鬥中每 ' + v.t + ' 秒' + v.name + '一次，對全部敵人造成你近 5 秒每秒傷害 ' + v.p + '%'; },
    reflect: function (v) { return '受到攻擊時 ' + v.c + '% 把這次傷害的 ' + v.p + '% 反彈給攻擊者'; },
    iai: function (v) { return '居合：每 ' + v.t + ' 秒，下一次近距離攻擊傷害 +' + v.p + '%'; },
    control: function (v) { return '攻擊命中時 ' + v.c + '% 讓目標' + v.name + ' ' + v.d + ' 秒（期間它造成的傷害歸零；頭目無效）'; },
    blind: function (v) { return '攻擊命中時 ' + v.c + '% 致盲目標 5 秒：它的攻擊 ' + v.p + '% 落空'; },
    ink: function (v) { return '受到攻擊時 ' + v.c + '% 噴墨，攻擊者 5 秒內的攻擊 ' + v.p + '% 落空'; },
    shield: function (v) { return '戰鬥中每 ' + v.t + ' 秒得到最大 HP ' + v.p + '% 的護盾（不疊加；只有你自己）'; },
    killHp: function (v) { return '打倒怪物時恢復最大 HP ' + v.p + '%'; },
    killMp: function (v) { return '打倒怪物時恢復最大 MP ' + v.p + '%'; },
    teamDmg: function (v) { return '全隊造成的傷害 +' + v.p + '%'; },
    ambush: function (v) { return '伏擊：對每個目標的第一次攻擊傷害 +' + v.p + '%'; },
    perAlly: function (v) { return '隊伍裡每有一名傭兵，造成的傷害 +' + v.p + '%'; },
    bossCut: function (v) { return '受到頭目的傷害 −' + v.p + '%'; },
    res: function (v) { return ({ resWater: '水', resFire: '火', resWind: '風', resEarth: '地' })[v.k] + '屬性抗性 +' + Math.round(v.n); },
    res4: function (v) { return '火、水、風、地屬性抗性各 +' + Math.round(v.n); },
    invuln: function (v) { return '保命：HP 低於 ' + v.th + '% 時無敵 ' + v.d + ' 秒（冷卻 ' + Math.round(v.cd) + ' 秒）'; },
    lastStand: function (v) { return '保命：受到致命傷害時保住 1 HP（冷卻 ' + Math.round(v.cd) + ' 秒），之後 10 秒造成的傷害 +' + v.p + '%（傭兵穿戴時沒有效果）'; },
    revive: function (v) { return '保命：倒下時以最大 HP ' + v.h + '% 站起來（冷卻 ' + Math.round(v.cd) + ' 秒；傭兵穿戴時沒有效果）'; },
    // ── 進階特效（afk-relicevo）用 ──
    petOnly: function (v) { return '寵物造成的傷害 +' + v.p + '%'; },
    summonDmg: function (v) { return '召喚物造成的傷害 +' + v.p + '%'; },
    petPanel: function (v) { return '寵物吃你的面板：寵物每次攻擊追加你近距離、遠距離、魔法傷害裡最高那一項的 ' + v.p + '%'; },
    petTaken: function (v) { return '寵物受到的傷害 −' + v.p + '%'; },
    petHp: function (v) { return '寵物最大 HP +' + v.p + '%'; },
    petHeal: function (v) { return '寵物幫忙回血：寵物在場時，每 ' + v.t + ' 秒全隊恢復最大 HP ' + v.p + '%'; },
    petBreak: function (v) { return '寵物攻擊命中時 ' + v.c + '% 破甲破魔：目標受到的傷害 +' + v.p + '%（8 秒）'; },
    petPoison: function (v) { return '寵物攻擊命中時 ' + v.c + '% 讓目標中毒 8 秒，每秒造成你近 5 秒每秒傷害 ' + v.p + '%'; },
    petCast: function (v) { return '寵物額外施法：每 ' + v.t + ' 秒對目標施放一次，造成你近 5 秒每秒傷害 ' + v.p + '%'; },
    petAura: function (v) { return '寵物在場時，全隊造成的傷害 +' + v.p + '%'; },
    petRevive: function (v) { return '寵物倒下 ' + v.t + ' 秒後自動站起來（每隻冷卻 ' + Math.round(v.cd) + ' 秒）'; },
    healRecv: function (v) { return '受到的治療 +' + v.p + '%'; },
    regenLow: function () { return 'HP 低於 50% 時，每 10 秒恢復的量 ×2'; },
    overShield: function (v) { return '每 10 秒恢復超過最大 HP 的部分轉成護盾（最多最大 HP ' + v.p + '%；只有你自己）'; },
    mpRegen: function (v) { return '每 10 秒恢復最大 MP ' + v.p + '%'; },
    mpRescue: function (v) { return 'MP 低於 ' + v.th + '% 時立刻恢復最大 MP ' + v.p + '%（冷卻 ' + Math.round(v.cd) + ' 秒）'; },
    bigHitCut: function (v) { return '單次受到超過最大 HP ' + v.th + '% 的傷害時，那一下 −' + v.p + '%'; },
    lowHpCut: function (v) { return 'HP 低於 ' + v.th + '% 時，受到的傷害再 −' + v.p + '%'; },
    eleCut: function (v) { return '受到' + v.en + '屬性怪物的傷害 −' + v.p + '%'; },
    eleAbsorb: function (v) { return '受到' + v.en + '屬性怪物攻擊時 ' + v.c + '% 把那一下傷害的 ' + v.p + '% 轉成 HP'; },
    stat: function (v) { return v.label + ' +' + v.n; },
    // ── 補齊遺物 11-19 新機制 ──
    weak: function (v) { return '攻擊命中時 ' + v.c + '% 讓目標陷入' + EN[v.e] + '屬性弱點 5 秒（受到' + EN[v.e] + '屬性傷害 +' + v.p + '%）'; },
    weakAura: function (v) { return '戰鬥中每 ' + v.t + ' 秒讓全部敵人陷入' + (v.e === 'rand' ? '隨機一種' : EN[v.e]) + '屬性弱點 5 秒（受到該屬性傷害 +' + v.p + '%）'; },
    vsWeak: function (v) { return '對屬性弱點中的目標傷害 +' + v.p + '%'; },
    absorb: function (v) { return '受到' + EN[v.e] + '屬性傷害時，把那一下傷害的 ' + v.p + '% 轉成 HP'; },
    chain: function (v) { return '攻擊命中時 ' + v.c + '% 連鎖：再跳到 2 個敵人，各受到這次傷害 ' + v.p + '%'; },
    execute: function (v) { return '攻擊命中時 ' + v.c + '% 斬首：直接打倒 HP 低於 ' + v.p + '% 的目標（頭目無效）'; },
    bomb: function (v) { return '攻擊命中時 ' + v.c + '% 埋下' + (v.name || '印記') + '，5 秒後引爆，造成這 5 秒內你對它傷害的 ' + v.p + '%'; },
    focus: function (v) { return '專注：連續攻擊同一個目標，每下傷害 +' + v.p + '%（最多 ' + v.k + ' 層，換目標歸零）'; },
    killRush: function (v) { return '殺意：打倒怪物後 8 秒內傷害 +' + v.p + '%（最多疊 ' + v.k + ' 層）'; },
    revenge: function (v) { return '復仇：受到的傷害會存起來（最多最大 HP 50%），下一次攻擊追加存量的 ' + v.p + '%'; },
    echo: function (v) { return '迴響：每第 5 次攻擊，再追加一次這下傷害的 ' + v.p + '%'; },
    dmgShield: function (v) { return '血盾：造成傷害的 ' + v.p + '% 轉成護盾（最多最大 HP 10%；只有你自己）'; },
    mirror: function (v) { return '魔鏡：受到魔法時 ' + v.c + '% 把那一下傷害的 ' + v.p + '% 反彈給施法者'; },
    phase: function (v) { return '相位：受到攻擊時 ' + v.c + '% 完全閃開（魔法也算）'; },
    overkill: function (v) { return '溢殺：打倒怪物時多出來的傷害，' + v.p + '% 轉給下一個敵人'; },
    starfall: function (v) { return '戰鬥中每 ' + v.t + ' 秒' + v.name + '落下，打隨機 3 個敵人，各受到你近 5 秒每秒傷害 ' + v.p + '%'; }
  };
  var EN = { fire: '火', water: '水', wind: '風', earth: '地', rand: '隨機' };
  // 武器另有「王者之威」：造成的傷害 +N%（各部位不同，11-13 木人場〔冥皇丹特斯〕對齊現有同部位遺物；×1／1.1／1.2／1.4／1.6）
  var MIGHT_BASE = { sword1: 0, dagger: 0, katana: 12, sword2: 12, spear: 10, blunt2: 30, bow: 15, wand: 15, claw: 15, dual: 15, chainsword: 15 };
  var MIGHT_K = [1, 1.1, 1.2, 1.4, 1.6];
  var might = function (row, s) { var b = MIGHT_BASE[row[1]]; return b ? Math.round(b * MIGHT_K[s]) : 0; };
  var isWpnRow = function (row) { return BASE[row[1]].type === 'wpn'; };
  var FILL = {}, MOBN = {};
  var tag = function (key) { return FILL[key] ? '' : '王者遺物・'; };
  var VSF = [1, 1.2, 1.4, 1.8, 2.2];
  var varLines = function (row, s) { var vn = VARN[row[2]], l = []; if (!vn) return l; row.slice(4).forEach(function (e) { var f = e[0] === 'weakAura' || e[0] === 'vsWeak' ? 'weak' : e[0]; if (VFAM[f] && vn[f] && l.indexOf(VTXT[f][vn[f]]) < 0) l.push(VTXT[f][vn[f]] + (s > 0 ? '（強度 ×' + VSF[s] + '）' : '')); }); return l; };
  var fxText = function (row, s) { return (might(row, s) ? (FILL['relic_boss_' + row[0]] || FILL['relic_' + row[0]] ? '遺物之威' : '王者之威') + '：造成的傷害 +' + might(row, s) + '%；' : '') + row.slice(4).map(function (e) { return TXT[e[0]](val(e[1], s)); }).concat(varLines(row, s)).join('；'); };

  // ── 物品 ──
  var BY = {}, KEYS = [];
  var boss = function (id) { try { return W.__afkMapBoss && W.__afkMapBoss.BY[id]; } catch (e) { return null; } };
  var imgOf = function (k) { try { return getIconUrl(DB.items[k]); } catch (e) { return ''; } };
  LIST2.forEach(function (row) { var key = 'relic_' + row[0]; FILL[key] = 1; MOBN[key] = row[4]; row.splice(4, 1); });
  // ── 11-20 Ping：效果組合完全相同的改掉一項；四大家族拆變化（設計稿 claude/relic-redesign-bossfill.md）──
  var REPL = {
    '工兵長的蟻酸瓶': ['summon', ['acid', { k: 5, p: 2 }]], '空殼騎士的鎧甲': ['revive', ['husk', { cd: 240, d: 3 }]], '火焰之影的魔劍': ['pulse', ['shadow', { t: 10, p: 100 }]],
    '木乃伊王的聖甲蟲': ['curse', ['scarab', { t: 15, p: 50 }]], '小惡魔的火叉耳環': ['ambush', ['forkRush', { p: 30 }]], '吸血鬼的獠牙': ['dmgShield', ['thirst', { p: 100 }]],
    '水精靈王的水滴戒': ['weakAura', ['teamRegen', { t: 5, p: 1 }]], '風精靈王的疾風靴': ['weakAura', ['teamDmg', { p: 3 }]], '火精靈王的焰杖': ['weakAura', ['teamDmg', { p: 3 }]],
    '深淵風靈的風環': ['vsWeak', ['windBlade', { c: 8, p: 40 }]], '深淵火靈的焰環': ['vsWeak', ['burnHit', { c: 8, p: 10 }]], '岩石戰士的石鎚': ['weakAura', ['acid', { k: 10, p: 1 }]],
    '黑暗范德的黑騎士盾': ['reflect', ['vow', { cd: 20 }]]
  };
  LIST.concat(LIST2).forEach(function (row) { var r = REPL[row[2]]; if (!r) return; for (var i = 4; i < row.length; i++) if (Array.isArray(row[i]) && row[i][0] === r[0]) { row[i] = r[1]; break; } });
  var VARL = {
    weak: { spread: '盜賊王的沙暗匕首、羽蛇祭司的羽冠、格利芬王的翼羽弓、潘恩的污染笛、千眼的凝視之眼、鷹獅的翼爪靴、特提斯的觸鬚環、深淵水靈的潮珠、炎魔分身的火影戒、巴列斯的獄炎戟、須曼的湖底鱗帶、巴洛斯的長老戒',
      boom: '潮汐女巫的珠杖、黑鱗幼龍的逆鱗、大王烏賊的墨囊、掘地將軍的礦工腰帶、守墓神官的權杖、盜賊團的咒杖、翼龍的皮靴、深淵風靈的風環、炎魔惡魔的焦爪、火焰之影的魔劍、支配眼魔的眼冠、風龍守護者的風靴',
      focus: '冰狼王的毛皮斗篷、白虎王的牙飾、法老的黃金面具、巨人首領的戰錘、翼魔教官的蝠翼靴、實驗體的火核耳環、小眼魔的眼珠、深淵火靈的焰環、幻象眼魔的幻眼、不死鳥的羽衣、琪娜的長老聖印、風荒龍的翼骨弓',
      drain: '蠍王的尾鉤、狼群首領的頭骨盔、鋼心巨像的水晶心、蛇女祭司的蛇杖、仙人掌狗的尖刺耳飾、沙鰭的雙鰭刃、木乃伊王的聖甲蟲、惡魔司祭的角冠、沙人的砂礫拳套、冰魔的冰核、艾迪爾的長老杖、地荒龍的鱗盾',
      brk: '黑鬍子的燧發短銃、獅身人面的謎之耳環、白蟻的酸囊、閃電球的雷核、小惡魔的火叉耳環、親衛槍兵的焰矛、賀洛斯的鷹眼弓、巴塔斯的長老耳環' },
    block: { thorn: '叛騎士的斷誓劍、監獄長的鎖鍊、守門巨像的石臂甲、甲蟲的硬殼盾、哈蒙將軍的怨劍、佩特拉魔像的岩拳、奧馬爾的傲慢之拳',
      charge: '落武者的居合刀、鋼心巨像的水晶心、空殼騎士的鎧甲、范德的騎士劍、岩石野獸的岩盾、佩特拉守護者的古盾、地荒龍的鱗盾',
      guard: '骨兵長的骨盾、屍骨將的骨刃、教頭的雙刃戟、巴風特親衛的山羊盾、巨大守護者的墓門盾、闇黑范德的黑騎士劍',
      heal: '鐵壁將軍的塔盾、骷髏劍聖的古劍、試作兵器的機械臂、支配范德的斷罪劍、黑暗范德的黑騎士盾' },
    curse: { spread: '大長者的骨杖、食人妖精祭司的骨鈴、白蟻的酸囊、巴風特司祭的骨杖、蕾雅的法令權杖、史塔伯洛的厄運戒',
      deep: '監獄長的鎖鍊、工兵長的蟻酸瓶、混沌司祭的長戟、支配木乃伊王的裹屍布、不死木乃伊王的黃金腰帶、巴洛斯的長老戒',
      back: '法老的黃金面具、蛇女祭司的蛇杖、木乃伊王的聖甲蟲、墮落的黑翼、海露拜的冥法杖、支配木乃伊王的黃金面具',
      drain: '老長老的智慧耳環、守墓神官的權杖、扭曲女王的權杖、混沌的面甲、謀叛賽尼斯的魔女心' },
    absorb: { shield: '深海守護者的鱗甲、土精靈王的岩護腿、惡魔親衛的焦甲、大地魔像的岩甲、須曼的湖底鱗帶、地泥龍的泥鱗帶',
      mp: '果凍王的黏液、水精靈王的水滴戒、狄高的水之心、不死鳥的羽衣、炎魔的獄火鞭、地荒龍的鱗盾',
      charge: '沙漠蜥蜴的鱗片護腿、風精靈王的疾風靴、安加斯的火之心、冰魔的冰核、風龍守護者的風靴',
      share: '實驗體的火核耳環、火精靈王的焰杖、巴薩斯的風之心、風泥龍的鱗脛甲、恐怖安塔瑞斯的龍鱗甲' }
  };
  var VARN = {};   // 名稱 → { weak: 'spread', ... }
  Object.keys(VARL).forEach(function (fam) { Object.keys(VARL[fam]).forEach(function (vn) { VARL[fam][vn].split('、').forEach(function (n) { (VARN[n] = VARN[n] || {})[fam] = vn; }); }); });
  var VTXT = {
    weak: { spread: '弱點傳染：目標倒下時，弱點傳給最近一隻怪', boom: '弱點引爆：同一目標被你上弱點 5 次時引爆（你近 5 秒每秒傷害 100%）', focus: '弱點集火：全隊打有弱點的目標傷害 +3%', drain: '弱點汲取：打有弱點的目標回 MP 0.3%（每秒一次）', brk: '弱點破甲：每次上弱點讓目標 AC +2（最多 10）' },
    block: { thorn: '格擋反刺：格擋時反擊一次（你近 5 秒每秒傷害 60%）', charge: '格擋蓄力：每次格擋 +1 層，滿 5 層下一擊傷害 +50%', guard: '格擋護衛：隊友被物理攻擊時 5% 由你擋下', heal: '格擋回復：格擋時回 HP 0.5%' },
    curse: { spread: '詛咒擴散：被詛咒的怪倒下時，詛咒跳到一隻怪', deep: '詛咒加深：詛咒每 3 秒效果 +5%（最多 +25%）', back: '詛咒反噬：被詛咒的怪攻擊時 5% 打到自己', drain: '詛咒汲取：詛咒中的怪受到你的傷害 1% 回你 HP' },
    absorb: { shield: '吸收護盾：吸收量 30% 變成護盾', mp: '吸收回魔：吸收量 20% 變成 MP', charge: '吸收蓄能：吸收量累積到最大 HP 30% 時放一次元素爆發（全體、累積量 100%）', share: '吸收分享：吸收量一半分給 HP 最低的隊友' }
  };
  var VFAM = { weak: 1, block: 1, curse: 1, absorb: 1 };
  var ALL = LIST.map(function (r) { return ['relic_boss_' + r[0], r]; }).concat(LIST2.map(function (r) { return ['relic_' + r[0], r]; }));
  ALL.forEach(function (pair) {
    var key = pair[0], row = pair[1], B = BASE[row[1]];
    var d = { n: row[2], type: B.type, relic: true, noEnhance: true, req: B.req, p: 10000, gachaWeight: 0, bossRelicKey: key, bossRelic: 0 };
    if (FILL[key]) d.relicFill = 1;   // 補齊遺物：名稱就叫遺物、進時空裂痕結算池、不進黑市自選
    if (B.slot) d.slot = B.slot;
    ['isBow', 'ranged', 'w2h', 'chainsword', 'isWand', 'eff', 'ignHardSkin', 'weakExpose', 'pierceChance'].forEach(function (f) { if (B[f]) d[f] = B[f]; });
    Object.keys(B.s).forEach(function (f) { d[f] = B.s[f]; });
    row.slice(4).forEach(function (e) { if (e[0] === 'res') d[e[1].k] = (d[e[1].k] || 0) + e[1].n; if (e[0] === 'res4') ['resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (f) { d[f] = (d[f] || 0) + e[1].n; }); });
    d.d = '【遺物】' + row[3] + ' 〔' + tag(key) + STAGE_N[0] + '〕' + fxText(row, 0) + '。';
    d.img = FILL[key] ? 'assets/icons/relic-fill/' + key + '.webp' : 'assets/icons/relic-boss/' + key + '.webp';   // GPT 圖：王者遺物 79 張（11-13）、補齊遺物 150 張（11-19 19:49）
    if (!DB.items[key]) DB.items[key] = d;
    try { if (B.tags && typeof WEAPON_TAGS !== 'undefined' && !WEAPON_TAGS[key]) WEAPON_TAGS[key] = B.tags.slice(); } catch (e) {}
    BY[key] = row; KEYS.push(key);
  });
  // 圖示：GPT 圖到之前借同部位遺物的圖
  try {
    if (typeof getIconUrl === 'function' && !getIconUrl.__afkBossRelic) {
      var oIcon = getIconUrl;
      var nIcon = function (d) { if (d && d.bossRelicKey && !d.img && BASE[BY[d.bossRelicKey][1]]) { var k = BASE[BY[d.bossRelicKey][1]].img; if (DB.items[k]) return oIcon.call(this, DB.items[k]); } return oIcon.apply(this, arguments); };
      nIcon.__afkBossRelic = true; W.getIconUrl = nIcon; try { (0, eval)('getIconUrl = window.getIconUrl'); } catch (e) {}
    }
  } catch (e) {}
  // 遺物收集冊：它的索引在載入時就建好了，這裡把 79 件補進去
  try {
    if (typeof RELIC_CAT_ITEMS !== 'undefined' && typeof equipCatKey === 'function') KEYS.forEach(function (k) {
      var ck = equipCatKey(k, DB.items[k]); if (!ck || !RELIC_CAT_ITEMS[ck] || RELIC_CAT_ITEMS[ck].indexOf(k) >= 0) return;
      RELIC_CAT_ITEMS[ck].push(k); RELIC_ITEM_CAT[k] = ck;
    });
  } catch (e) {}
  // 掉落：跟一般遺物同一條路（MOB_DROPS[王的名字]）
  var addDrops = function () {
    if (typeof MOB_DROPS === 'undefined' || !W.__afkMapBoss) return false;
    LIST.forEach(function (row) {
      var b = boss(row[0]); if (!b) return; var key = 'relic_boss_' + row[0], l = MOB_DROPS[b.n] = MOB_DROPS[b.n] || [];
      if (!l.some(function (x) { return x[0] === key; })) l.push([key, RATE]);
    });
    Object.keys(MOBN).forEach(function (key) { var l = MOBN[key] && (MOB_DROPS[MOBN[key]] = MOB_DROPS[MOBN[key]] || []); if (l && !l.some(function (x) { return x[0] === key; })) l.push([key, RATE]); });
    return true;
  };
  addDrops(); W.addEventListener('load', function () { addDrops(); setTimeout(addDrops, 0); });   // 11-19：afk-newzones 會在之後重設佩特拉一帶的掉落表，載入完再補一次

  // ── 物品說明（11-19 Ping「說明與介面」）：來歷一行、特效一行一條、再附下一階預覽；合成、詞綴等附加說明照原樣接在後面 ──
  var fxLines = function (key, row, s) {
    var l = []; if (might(row, s)) l.push((FILL[key] ? '遺物之威' : '王者之威') + '：造成的傷害 +' + might(row, s) + '%');
    row.slice(4).forEach(function (e) { if (e[0] === 'res' || e[0] === 'res4') return; l.push(TXT[e[0]](val(e[1], s))); });
    return l.concat(varLines(row, s));
  };
  var tipHtml = function (d) {
    var key = d.bossRelicKey, row = BY[key], s = Math.max(0, Math.min(4, N(d.bossRelic)));
    var head = '【遺物】' + row[3] + ' 〔' + tag(key) + STAGE_N[s] + '〕' + fxText(row, s) + '。', raw = String(d.d || ''), tail = raw.indexOf(head) === 0 ? raw.slice(head.length).trim() : '';
    var h = '<span class="text-slate-300">' + esc(row[3]) + '</span><br><span class="text-amber-300 font-bold">' + (FILL[key] ? '遺物特效' : '王者遺物特效') + '・' + STAGE_N[s] + '</span><br>'
      + fxLines(key, row, s).map(function (x) { return '<span class="text-amber-200">・' + esc(x) + '</span>'; }).join('<br>');
    if (s < 4) h += '<br><span class="text-slate-400" style="font-size:11px">下一階（' + STAGE_N[s + 1] + '）：' + esc(fxLines(key, row, s + 1).join('；')) + '</span>';
    if (tail) h += '<br><span class="text-slate-400">' + esc(tail) + '</span>';
    return h;
  };
  // 原本的 250 件：「【遺物】來歷。特效；特效…〔遺物合成 +10〕」→ 來歷一行、特效一行一條
  var plainRelicTip = function (r) {
    var body = r.slice(4), tail = '', m = body.match(/(\s*〔[^〕]*〕)+\s*$/); if (m) { tail = m[0].trim(); body = body.slice(0, m.index); }
    var cut = body.indexOf('。'); if (cut < 0 || cut > 80) return r;
    var lore = body.slice(0, cut + 1).trim(), fx = body.slice(cut + 1).trim().replace(/。$/, '');
    if (!fx) return r;
    var parts = []; var depth = 0, cur = '';
    for (var i = 0; i < fx.length; i++) { var c = fx[i]; if (c === '（') depth++; else if (c === '）') depth = Math.max(0, depth - 1); if ((c === '；' || c === '／' && fx[i - 1] === ' ') && !depth) { if (cur.trim()) parts.push(cur.trim().replace(/\s*\/$/, '')); cur = ''; continue; } cur += c; }
    if (cur.trim()) parts.push(cur.trim().replace(/^\/\s*/, ''));
    parts = parts.map(function (x) { return x.replace(/^\/\s*/, '').replace(/\s*\/$/, ''); }).filter(Boolean);
    return '<span class="text-slate-300">' + esc(lore) + '</span><br>' + parts.map(function (x) { return '<span class="text-amber-200">・' + esc(x) + '</span>'; }).join('<br>') + (tail ? '<br><span class="text-slate-400">' + esc(tail) + '</span>' : '');
  };
  var hookTip = function () {
    var o = W.tooltipItemDescription; if (typeof o !== 'function' || o.__afkBR) return;
    var f = function (d, id) {
      try { if (d && d.bossRelicKey && BY[d.bossRelicKey] && !(d.relicBase && d.relicBase !== d.bossRelicKey)) return tipHtml(d); } catch (e) {}
      var r = o.apply(this, arguments);
      // 別件遺物的詞綴抽到王者／補齊遺物（11-21）：說明照本體自己的寫，詞綴特效另列一段（本體階，不會隨強化升階）
      try {
        if (d && d.bossRelicKey && BY[d.bossRelicKey] && d.relicBase && d.relicBase !== d.bossRelicKey) {
          if (typeof r === 'string' && r.indexOf('【遺物】') === 0 && r.indexOf('<') < 0) r = plainRelicTip(r);
          var dk = d.bossRelicKey;
          r += '<br><span class="text-amber-300 font-bold">詞綴特效・' + esc(BY[dk][2]) + '</span><br>' + fxLines(dk, BY[dk], 0).map(function (x) { return '<span class="text-amber-200">・' + esc(x) + '</span>'; }).join('<br>');
          return r;
        }
      } catch (e) {}
      try { if (d && d.relic && typeof r === 'string' && r.indexOf('【遺物】') === 0 && r.indexOf('<') < 0) r = plainRelicTip(r); } catch (e) {}
      // 詞綴抽到涅默西斯的符石劍（11-21）：效果跟著這件的強化階段，說明另列一段
      try {
        var NM = W.__afkNemesis, hb = d && d.relicBase && DB.items[d.relicBase];
        if (NM && d && d.nemesisSword && hb && !hb.nemesisSword && typeof r === 'string') {
          var ns = tier(N(d.relicPlus), d.relicAsc != null ? N(d.relicAsc) : null);
          r += '<br><span class="text-amber-300 font-bold">詞綴特效・' + esc((DB.items[NM.KEY] || {}).n || '涅默西斯的符石劍') + '（' + STAGE_N[ns] + '）</span><br><span class="text-amber-200">' + esc(NM.fxText(ns)) + '</span>';
        }
      } catch (e) {}
      return r;
    };
    f.__afkBR = true; W.tooltipItemDescription = f; try { (0, eval)('tooltipItemDescription = window.tooltipItemDescription'); } catch (e) {}
  };
  hookTip(); W.addEventListener('load', hookTip);

  // ── 遺物合成／昇華：寫入階段與該階的說明 ──
  var hookTier = function () {
    var o = W.__afkRelicTier; if (typeof o !== 'function' || o.__afkBossRelic) return false;
    var f = function (d, b, n, asc) {
      var r = o.apply(this, arguments);
      try {
        if (d && b && b.bossRelicKey && BY[b.bossRelicKey]) {
          var s = tier(n, asc), row = BY[b.bossRelicKey];
          d.bossRelicKey = b.bossRelicKey; d.bossRelic = s;
          row.slice(4).forEach(function (e) {
            if (e[0] === 'res') d[e[1].k] = N(d[e[1].k]) - e[1].n + Math.round(val(e[1], s).n);
            if (e[0] === 'res4') ['resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (k) { d[k] = N(d[k]) - e[1].n + Math.round(val(e[1], s).n); });
          });
          d.d = '【遺物】' + row[3] + ' 〔' + tag(b.bossRelicKey) + STAGE_N[s] + '〕' + fxText(row, s) + '。';
        } else if (d && d.relicBase && EVO[d.relicBase]) {
          var s2 = tier(n, asc); d.relicEvoKey = d.relicBase; d.relicEvoStage = s2;
          if (s2 > 0) {
            EVO[d.relicBase].fx.forEach(function (e) { if (e[0] !== 'stat') return; var o = val(e[1], s2); if (N(o.n)) (o.k === 'res4' ? ['resFire', 'resWater', 'resWind', 'resEarth'] : [o.k]).forEach(function (k) { d[k] = N(d[k]) + N(o.n); }); });
            d.d = (d.d || '') + '〔進階特效・' + STAGE_N[s2] + '〕' + evoText(d.relicBase, s2) + '。';
          }
        }
      } catch (e) {}
      return r;
    };
    f.__afkBossRelic = true; W.__afkRelicTier = f; return true;
  };
  if (!hookTier()) W.addEventListener('load', hookTier);

  // ════════ 效果 ════════
  var on = function () { var p = P(); return !!(p && !p.classicMode); };
  var party = function () { var p = P(); if (!p) return []; return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed && !a.dead; })); };
  var isPlayer = function (x) { return x && x === P(); };
  var isAlly = function (x) { var p = P(); return !!(x && p && x !== p && (p.allies || []).indexOf(x) >= 0); };
  var hpOf = function (x) { return isPlayer(x) ? N(x.hp) : N(x.curHp); };
  var mhpOf = function (x) { return Math.max(1, N(x.mhp)); };
  var heal = function (x, n) { n = Math.floor(n); if (!(n > 0)) return; if (isPlayer(x)) x.hp = Math.min(x.mhp, N(x.hp) + n); else if (N(x.curHp) > 0) x.curHp = Math.min(mhpOf(x), N(x.curHp) + n); };
  // 近 5 秒每秒傷害（自己直接造成的傷害，不含王者遺物自己的追加傷害）：召喚、砲擊、中毒、反刺都用它算
  var DPS = new WeakMap();
  var dpsAdd = function (x, v) { var t = Math.floor(tk() / 10), o = DPS.get(x); if (!o) { o = { b: [0, 0, 0, 0, 0, 0], t: t }; DPS.set(x, o); } if (t !== o.t) { for (var i = o.t + 1; i <= t && i - o.t <= 6; i++) o.b[i % 6] = 0; o.t = t; } o.b[t % 6] += v; };
  var panel = function (x) { var o = DPS.get(x); if (!o) return 0; var t = Math.floor(tk() / 10); if (t - o.t >= 6) return 0; var sum = 0; for (var i = 1; i <= 5; i++) { if (t - i < o.t - 5 || t - i > o.t) continue; sum += o.b[(t - i + 6) % 6]; } return sum / 5; };
  var alive = function (m) { return m && !m._dead && N(m.curHp) > 0; };
  var mobs = function () { try { return (mapState.mobs || []).filter(alive); } catch (e) { return []; } };
  var target = function () { try { var t = typeof getTarget === 'function' ? getTarget() : null; return alive(t) ? t : mobs()[0] || null; } catch (e) { return null; } };
  var hit = function (m, n) { var x = X(); return x && n > 0 && alive(m) ? x.hitMob(m, n) : 0; };
  // 遺物召喚出來的協戰者（奇古獸的影子、冰狼、骷髏兵…）算召喚物：吃寵物・召喚物・守衛的加成（Ping 11-15）
  //   巔峰「寵物・召喚物・守衛 造成的傷害／追擊」、遺物的召喚物增傷都走 AFK_RELIC_RUNTIME.companionDamage；王者遺物自己的召喚物增傷、全隊增傷照 dealt 的算法
  var SUMENT = new WeakMap();
  var sumEnt = function (a, name) { var m = SUMENT.get(a); if (!m) { m = {}; SUMENT.set(a, m); } return m[name] || (m[name] = { skId: 'relic_summon', n: name, form: name, _relicSummon: 1 }); };
  var sumHit = function (a, m, n, name) {
    if (!(n > 0) || !alive(m)) return 0;
    var R = W.AFK_RELIC_RUNTIME, f = fx(a), mult = 1;
    try {
      if (f) { if (f.allyDmg) mult += f.allyDmg.p / 100; if (f.petDmg) mult += f.petDmg.p / 100; if (f.summonDmg) mult += f.summonDmg.p / 100; }
      mult += (Math.min(20, teamSum('teamDmg')) + Math.min(15, petAuraOn() ? teamSum('petAura') : 0)) / 100;
      n = n * mult;
      if (R && typeof R.companionDamage === 'function') n = R.companionDamage(a, sumEnt(a, name), m, n, { source: 'relic-summon' });
    } catch (e) {}
    var r = hit(m, n);
    try { if (R && typeof R.flushCompanionHits === 'function') R.flushCompanionHits(a); } catch (e) {}
    return r;
  };

  // 身上的王者遺物 → 各種效果（同一種相加；保命只取階段最高的一件）
  var CACHE = new WeakMap(), GEN = 0;
  // 換裝、重算能力時清掉快取（同一刻內換裝也立刻生效）
  var hookGen = function () {
    ['calcStats', 'recomputeStats'].forEach(function (fn) {
      var o = W[fn]; if (typeof o !== 'function' || o.__afkBossRelicGen) return;
      var f = function () { GEN++; return o.apply(this, arguments); }; f.__afkBossRelicGen = true; W[fn] = f;
      try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
    });
  };
  hookGen(); W.addEventListener('load', hookGen);
  // 同一種效果相加（間隔取短、層數取多）
  var merge = function (v, k, o) {
    v.has = true;
    if (LISTK[k]) { (v[k] = v[k] || []).push(o); return; }
    var cur = v[k];
    if (!cur) { v[k] = Object.assign({}, o); return; }
    if (o.p != null) cur.p = r1(N(cur.p) + o.p);
    if (o.c != null) cur.c = Math.min(100, r1(N(cur.c) + o.c));
    if (o.n != null && k === 'mpSteal') cur.n += o.n;
    if (o.k != null) cur.k = Math.max(cur.k, o.k);
    if (o.t != null) cur.t = Math.min(cur.t, o.t);
    if (o.d != null) cur.d = Math.max(cur.d, o.d);
    if (o.cd != null) cur.cd = Math.min(cur.cd, o.cd);
    if (o.th != null) cur.th = Math.max(cur.th, o.th);
  };
  var LISTK = { summon: 1, pulse: 1, weak: 1, weakAura: 1, absorb: 1, starfall: 1 };   // 這幾種每件各算各的
  var EVO = {};
  var evoInto = function (v, key, s) {
    EVO[key].fx.forEach(function (e) {
      var k = e[0]; if (k === 'stat') return; var o = val(e[1], s);
      if (!Object.keys(o).some(function (k2) { return k2 !== 'th' && typeof o[k2] === 'number' && o[k2] > 0; })) return;   // 這一階還沒有
      if (k === 'eleCut' || k === 'eleAbsorb') { var l = v[k] = v[k] || []; l.push(o); v.has = true; return; }
      merge(v, k, o);
    });
  };
  var evoText = function (key, s) {
    return EVO[key].fx.map(function (e) { var o = val(e[1], s); if (!Object.keys(o).some(function (k2) { return k2 !== 'th' && typeof o[k2] === 'number' && o[k2] > 0; })) return ''; return TXT[e[0]] ? TXT[e[0]](o) : ''; }).filter(Boolean).join('；');
  };
  // 已經建好的合成物品定義（存檔載入時就建了）重建一次，才帶得到進階特效
  var rebuildEvo = function () {
    var D = W.__afkRelicData; if (!D || !D.parseId || !D.ensure) return;
    Object.getOwnPropertyNames(DB.items).forEach(function (id) { var q = D.parseId(id); if (!q || !EVO[q.base]) return; var d = DB.items[id]; if (d && d.relicEvoKey) return; try { delete DB.items[id]; D.ensure(id); } catch (e) {} });
    GEN++;
  };
  var addEvo = function (map) { Object.keys(map).forEach(function (k) { if (DB.items[k]) EVO[k] = map[k]; }); rebuildEvo(); };
  W.addEventListener('load', function () { setTimeout(rebuildEvo, 0); });
  // 同一種效果疊很多件時的上限
  var CAPS = { vsWeak: 80, focus: 10, killRush: 15, revenge: 150, echo: 300, dmgShield: 15, overkill: 100, execute: 50, petOnly: 150, petPanel: 100, petHp: 200, petHeal: 8, petCast: 120, petPoison: 6, summonDmg: 150, healRecv: 100, mpRegen: 15, regen: 10, guard: 30, magicCut: 40, physCut: 40, lowHpCut: 40, double: 60, atk: 80, magicDmg: 80, hunt: 80, ambush: 300, gold: 50 };
  var CCAPS = { phase: 25, execute: 30, chain: 60, mirror: 60 };   // 機率上限
  var paC = { t: -1, v: false };
  var petAuraOn = function () { var t = tk(); if (paC.t === t) return paC.v; paC.t = t; try { paC.v = (typeof petsOutList === 'function' ? petsOutList() : []).some(function (pt) { return pt && !pt._downed && N(pt.hp) > 0; }); } catch (e) { paC.v = false; } return paC.v; };
  // 寵物受到的傷害、寵物最大 HP（核心函式包一層）
  var hookPet = function () {
    var o1 = W.petArmorDmgReduceMult;
    if (typeof o1 === 'function' && !o1.__afkEvo) { var f1 = function (pt) { var m = o1.apply(this, arguments); try { if (on()) { var f = fx(P()); if (f && f.petTaken) m *= 1 - Math.min(60, f.petTaken.p) / 100; } } catch (e) {} return m; }; f1.__afkEvo = true; W.petArmorDmgReduceMult = f1; try { (0, eval)('petArmorDmgReduceMult = window.petArmorDmgReduceMult'); } catch (e) {} }
    var o2 = W.petMhpEff;
    if (typeof o2 === 'function' && !o2.__afkEvo) { var f2 = function (pt) { var m = o2.apply(this, arguments); try { if (on()) { var f = fx(P()); if (f && f.petHp) m = Math.floor(m * (1 + f.petHp.p / 100)); } } catch (e) {} return m; }; f2.__afkEvo = true; W.petMhpEff = f2; try { (0, eval)('petMhpEff = window.petMhpEff'); } catch (e) {} }
    var o3 = W.foulWaterHealMult;   // 受到的治療
    if (typeof o3 === 'function' && !o3.__afkEvo) { var f3 = function (tg) { var m = o3.apply(this, arguments); try { if (on() && tg && (isPlayer(tg) || isAlly(tg))) { var f = fx(tg); if (f && f.healRecv) m *= 1 + f.healRecv.p / 100; } } catch (e) {} return m; }; f3.__afkEvo = true; W.foulWaterHealMult = f3; try { (0, eval)('foulWaterHealMult = window.foulWaterHealMult'); } catch (e) {} }
  };
  hookPet(); W.addEventListener('load', hookPet);
  var fx = function (x) {
    if (!x || !x.eq) return null;
    var t = tk() + ':' + GEN, c = CACHE.get(x); if (c && c.t === t) return c.v;
    var v = { has: false }, save = null;
    Object.keys(x.eq).forEach(function (slot) {
      var it = x.eq[slot], d = it && DB.items[it.id]; if (!d) return;
      if (slot === 'wpn2' || /^rem_|^doll|^mio/.test(slot)) return;
      if (d.relicEvoKey && EVO[d.relicEvoKey] && N(d.relicEvoStage) > 0) { evoInto(v, d.relicEvoKey, N(d.relicEvoStage)); return; }
      if (!d.bossRelicKey || !BY[d.bossRelicKey]) return;
      var s = Math.max(0, Math.min(4, N(d.bossRelic))), row = BY[d.bossRelicKey];
      if (slot === 'wpn' && might(row, s)) { v.has = true; v.might = N(v.might) + might(row, s); }
      var vn = VARN[row[2]]; if (vn) row.slice(4).forEach(function (e) { var f0 = e[0] === 'weakAura' || e[0] === 'vsWeak' ? 'weak' : e[0]; if (VFAM[f0] && vn[f0]) { var kk = 'vr_' + f0 + '_' + vn[f0]; v[kk] = Math.max(N(v[kk]), VSF[s]); v.has = true; } });
      row.slice(4).forEach(function (e) {
        var k = e[0], o = val(e[1], s); v.has = true;
        if (SAVES[k]) { if (!save || s > save.s) save = { k: k, s: s, o: o, key: d.bossRelicKey }; return; }
        if (LISTK[k]) { (v[k] = v[k] || []).push(o); return; }
        var cur = v[k];
        if (!cur) { v[k] = Object.assign({}, o); return; }
        if (o.p != null) cur.p = r1(N(cur.p) + o.p);
        if (o.c != null) cur.c = Math.min(100, r1(N(cur.c) + o.c));
        if (o.n != null && k === 'mpSteal') cur.n += o.n;
        if (o.k != null) cur.k = Math.max(cur.k, o.k);
        if (o.t != null) cur.t = Math.min(cur.t, o.t);
        if (o.d != null) cur.d = Math.max(cur.d, o.d);
      });
    });
    // 寵物身上的寵物裝備（寵物專用遺物）算在你身上
    if (x === P()) { try { (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (pt) { if (!pt || !pt.eq) return; Object.keys(pt.eq).forEach(function (k) { var e = pt.eq[k], d = e && DB.items[e.id]; if (d && d.relicEvoKey && EVO[d.relicEvoKey] && N(d.relicEvoStage) > 0) evoInto(v, d.relicEvoKey, N(d.relicEvoStage)); }); }); } catch (e) {} }
    if (save) v.save = save;
    Object.keys(CAPS).forEach(function (k) { if (v[k] && v[k].p > CAPS[k]) v[k].p = CAPS[k]; if (v[k] && k === 'double' && v[k].c > CAPS[k]) v[k].c = CAPS[k]; });
    Object.keys(CCAPS).forEach(function (k) { if (v[k] && v[k].c > CCAPS[k]) v[k].c = CCAPS[k]; });
    CACHE.set(x, { t: t, v: v.has ? v : null }); return v.has ? v : null;
  };
  // 每人的計時器、冷卻
  var ST = new WeakMap();
  var st = function (x) { var s = ST.get(x); if (!s) { s = { icd: {}, stealthAt: -1e9, iaiAt: -1e9, saveCd: -1e9, invUntil: 0, lsUntil: 0, blockReady: false, shieldAt: -1e9, regenAt: 0, sumAt: 0, pulseAt: {} }; ST.set(x, s); } return s; };
  var proc = function (x, key, c) { var s = st(x), t = tk(); if ((s.icd[key] || -1e9) > t - 5) return false; if (Math.random() * 100 >= c) return false; s.icd[key] = t; return true; };
  // 怪物身上的標記
  var MK_ = new WeakMap();
  var mk = function (m) { var o = MK_.get(m); if (!o) { o = { dots: [] }; MK_.set(m, o); } return o; };
  var marked = function (m) { var o = MK_.get(m), t = tk(); return !!(o && ((o.ent || 0) > t || (o.curse || 0) > t || o.dots.some(function (d) { return d.until > t; }))); };
  var note = function (key, h) { try { var x = X(); if (x) x.note('br_' + key, h); } catch (e) {} };
  var popFx = function (key, txt) { try { var x = X(); if (x) x.pop('br_' + key, '', txt, '#fcd34d'); } catch (e) {} };

  // 全隊加總（寵物光環、全隊增傷…）：每次傷害都會問，改成同一拍只算一次（11-15 效能）
  var TS = { t: -1, g: -1, v: {} };
  var teamSum = function (k) { var t = tk(); if (TS.t !== t || TS.g !== GEN) { TS.t = t; TS.g = GEN; TS.v = {}; } var c = TS.v[k]; if (c !== undefined) return c; var n = 0; party().forEach(function (a) { var f = fx(a); if (f && f[k]) n += N(f[k].p); }); TS.v[k] = n; return n; };

  var TV = { t: -1, g: -1, v: {} };
  var teamVar = function (k) { var t = tk(); if (TV.t !== t || TV.g !== GEN) { TV.t = t; TV.g = GEN; TV.v = {}; } if (TV.v[k] !== undefined) return TV.v[k]; var n = 0; party().forEach(function (a) { var f = fx(a); if (f && f[k]) n = Math.max(n, N(f[k])); }); TV.v[k] = n; return n; };
  // ── 屬性弱點（遺物執行層的狀態：fireVulnerability…，跟覺醒技、血脈同一套）──
  var RAPI = function () { var R = W.AFK_RELIC_RUNTIME; return R && R.api; };
  var ELES = ['fire', 'water', 'wind', 'earth'];
  var setWeak = function (m, e, p) { try { var a = RAPI(); if (a && a.status && alive(m)) a.status(m, (e === 'rand' ? ELES[Math.floor(Math.random() * 4)] : e) + 'Vulnerability', 5, p / 100); } catch (e2) {} };
  var hasWeak = function (m) { try { var a = RAPI(); return !!(a && a.hasStatus && m && ELES.some(function (e) { return a.hasStatus(m, e + 'Vulnerability'); })); } catch (e) { return false; } };
  var others = function (m, n) { var l = mobs().filter(function (x) { return x !== m; }); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), q = l[i]; l[i] = l[j]; l[j] = q; } return l.slice(0, n); };

  // ── 造成傷害 ──
  var dealt = function (actor, tgt, v, opt) {
    if (!on() || !(v > 0) || !tgt || !actor || typeof actor !== 'object') return v;
    var p = P(), kind = opt && opt.kind, main = kind === 'melee' || kind === 'ranged' || kind === 'magic', t = tk();
    var src = null; try { src = typeof _combatSrc !== 'undefined' ? _combatSrc : null; } catch (e) {}
    var comp = src === 'pet' || src === 'summon';   // 寵物、召喚物的傷害在核心是記在你身上（actor＝你）
    var mine = !comp && (isPlayer(actor) || isAlly(actor));
    if (mine) dpsAdd(actor, v);
    var pf = fx(p), mult = 1, om0 = MK_.get(tgt);
    if (om0 && (om0.curse || 0) > t) { mult += Math.min(60, N(om0.curseP)) / 100; var dpf = teamVar('vr_curse_deep'); if (dpf && om0.curseAt) mult += Math.min(25, Math.floor((t - om0.curseAt) / 30) * 5) * dpf / 100; }   // 詛咒、破甲破魔：目標受到的傷害增加；11-20 詛咒加深
    var fcf = teamVar('vr_weak_focus'); if (fcf && hasWeak(tgt)) mult += 0.03 * fcf;   // 11-20 弱點集火
    var aura = Math.min(15, petAuraOn() ? teamSum('petAura') : 0), team = Math.min(20, teamSum('teamDmg'));
    if (!mine) {   // 寵物、召喚物
      if (pf) {
        if (pf.allyDmg) mult += pf.allyDmg.p / 100; if (pf.petDmg) mult += pf.petDmg.p / 100;
        if (src === 'pet' && pf.petOnly) mult += pf.petOnly.p / 100;
        if (src === 'summon' && pf.summonDmg) mult += pf.summonDmg.p / 100;
      }
      mult += (team + aura) / 100;
      v = v * mult;
      if (src === 'pet' && pf) {
        if (pf.petPanel) { var dd = p.d || {}; v += Math.max(N(dd.meleeDmg), N(dd.rangedDmg), N(dd.magicDmg)) * pf.petPanel.p / 100; }
        var o3 = mk(tgt);
        if (pf.petBreak && proc(p, 'pbk', pf.petBreak.c)) { o3.curse = t + 80; o3.curseP = Math.max(N(o3.curseP), pf.petBreak.p); }
        if (pf.petPoison && proc(p, 'ppo', pf.petPoison.c)) {   // 寵物的毒最多 3 層，滿了只刷新時間
          var pl = o3.dots.filter(function (d) { return d.k === 'ppo' && d.until > t; });
          if (pl.length < 3) o3.dots.push({ src: p, k: 'ppo', until: t + 80, per: panel(p) * pf.petPoison.p / 100 }); else { pl.sort(function (a, b) { return a.until - b.until; }); pl[0].until = t + 80; pl[0].per = panel(p) * pf.petPoison.p / 100; }
        }
      }
      return v;
    }
    mult += aura / 100;
    if (isAlly(actor) && pf && pf.allyDmg) mult += pf.allyDmg.p / 100;
    if (team) mult += team / 100;
    var f = fx(actor);
    if (!f) return mult !== 1 ? v * mult : v;
    var s = st(actor), add = N(f.might);
    if (f.ranged && kind === 'ranged') add += f.ranged.p;
    if (f.melee && kind === 'melee') add += f.melee.p;
    if (f.atk && (kind === 'melee' || kind === 'ranged')) add += f.atk.p;
    if (f.magicDmg && kind === 'magic') add += f.magicDmg.p;
    if (f.berserk && hpOf(actor) < mhpOf(actor) * 0.5) add += f.berserk.p;
    if (f.hunt && N(tgt.curHp) < N(tgt.hp) * 0.5) add += f.hunt.p;
    if (f.vsMarked && marked(tgt)) add += f.vsMarked.p;
    if (f.perAlly && p) add += f.perAlly.p * Math.min(15, GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; }).length);
    if (s.lsUntil > t && s.lsP) add += s.lsP;
    if (f.vsWeak && hasWeak(tgt)) add += f.vsWeak.p;
    if (f.killRush && s.krUntil > t) add += f.killRush.p * N(s.krN);
    if (f.focus && main) { if (s.fT === tgt) s.fN = Math.min(f.focus.k, N(s.fN) + 1); else { s.fT = tgt; s.fN = 0; } add += f.focus.p * N(s.fN); }
    if (main) {
      if (f.stealth && t - s.stealthAt >= f.stealth.t * 10) { add += f.stealth.p; s.stealthAt = t; popFx('st', '隱身'); }
      if (f.iai && kind === 'melee' && t - s.iaiAt >= f.iai.t * 10) { add += f.iai.p; s.iaiAt = t; popFx('iai', '居合'); }
      if (f.blockNext && s.blockReady) { add += f.blockNext.p; s.blockReady = false; }
      if (f.ambush) { var o = mk(tgt); o.amb = o.amb || []; if (o.amb.indexOf(actor) < 0) { o.amb.push(actor); add += f.ambush.p; } }
      if (f.forkRush) { var ofr = mk(tgt); ofr.fr = ofr.fr || new Map(); var nfr = ofr.fr.get(actor) || 0; if (nfr < 3) { ofr.fr.set(actor, nfr + 1); add += f.forkRush.p; } }
      if (f.vr_block_charge && N(s.bc) >= 5) { s.bc = 0; add += 50 * f.vr_block_charge; popFx('bc', '蓄力一擊'); }
      if (f.thirst && hpOf(actor) < mhpOf(actor) * 0.3) s.thirstOn = true; else s.thirstOn = false;
    }
    mult += add / 100; v = v * mult;
    if (!main) return v;
    // 命中時的觸發
    var o2 = mk(tgt);
    if (f.entangle && proc(actor, 'ent', f.entangle.c)) { o2.ent = t + 50; o2.entP = Math.max(o2.ent > t ? N(o2.entP) : 0, f.entangle.p); }
    if (f.curse && proc(actor, 'cur', f.curse.c)) { if (!((o2.curse || 0) > t)) o2.curseAt = t; o2.curse = t + 80; o2.curseP = Math.max(N(o2.curseP), f.curse.p); }
    if (f.vr_curse_drain && (o2.curse || 0) > t) heal(actor, v * 0.01 * f.vr_curse_drain);
    if (f.blind && proc(actor, 'bli', f.blind.c)) { o2.blind = t + 50; o2.blindP = Math.max(N(o2.blindP), f.blind.p); }
    if (f.control && !tgt.boss && proc(actor, 'ctl', f.control.c)) { o2.ctl = t + Math.round(f.control.d * 10); }
    if (f.poison && proc(actor, 'poi', f.poison.c)) {
      var mine2 = o2.dots.filter(function (d) { return d.src === actor && d.k === 'poi' && d.until > t; });
      if (mine2.length < f.poison.k) o2.dots.push({ src: actor, k: 'poi', until: t + 80, per: panel(actor) * f.poison.p / 100 });
      else { mine2.sort(function (a, b) { return a.until - b.until; }); mine2[0].until = t + 80; }
    }
    if (f.mpSteal && isPlayer(actor) && proc(actor, 'mps', f.mpSteal.c)) actor.mp = Math.min(N(actor.mmp), N(actor.mp) + Math.round(f.mpSteal.n));
    if (f.lifesteal) heal(actor, v * f.lifesteal.p / 100 * (s.thirstOn ? 1 + f.thirst.p / 100 : 1));
    if (f.acid) { o2.acid = N(o2.acid); if (o2.acid < f.acid.k) { o2.acid++; tgt.ac = N(tgt.ac) + f.acid.p; } }
    if (f.windBlade && proc(actor, 'wbl', f.windBlade.c)) { var wbv = v * f.windBlade.p / 100; setTimeout(function () { hit(tgt, wbv); }, 0); }
    if (f.burnHit && proc(actor, 'brn', f.burnHit.c)) o2.dots.push({ src: actor, k: 'brn', until: t + 50, per: panel(actor) * f.burnHit.p / 100 });
    if (f.vr_weak_drain && hasWeak(tgt) && isPlayer(actor) && t - N(s.wdAt) >= 10) { s.wdAt = t; actor.mp = Math.min(N(actor.mmp), N(actor.mp) + Math.floor(N(actor.mmp) * 0.003 * f.vr_weak_drain)); }
    if (f.double && (kind === 'melee' || kind === 'ranged') && proc(actor, 'dbl', f.double.c)) { var dv = Math.floor(v); setTimeout(function () { hit(tgt, dv); }, 0); }
    if (f.splash && kind === 'magic' && proc(actor, 'spl', f.splash.c)) { var sv = v * f.splash.p / 100; setTimeout(function () { mobs().forEach(function (m) { if (m !== tgt) hit(m, sv); }); }, 0); }
    // ── 補齊遺物 11-19 新機制 ──
    if (f.revenge && s.rev > 0) { v += s.rev * f.revenge.p / 100; s.rev = 0; popFx('rev', '復仇'); }
    if (f.weak) f.weak.forEach(function (o) { if (proc(actor, 'wk' + o.e, o.c)) { setWeak(tgt, o.e, o.p);
      if (f.vr_weak_boom) { o2.wkN = N(o2.wkN) + 1; if (o2.wkN >= 5) { o2.wkN = 0; var bv = panel(actor) * f.vr_weak_boom; setTimeout(function () { hit(tgt, bv); }, 0); popFx('wkb', '弱點引爆'); } }
      if (f.vr_weak_brk) { var cap = Math.round(10 * f.vr_weak_brk), cur = N(o2.wkAc); if (cur < cap) { var addAc = Math.min(cap - cur, Math.round(2 * f.vr_weak_brk)); o2.wkAc = cur + addAc; tgt.ac = N(tgt.ac) + addAc; } } } });
    if (f.execute && !tgt.boss && N(tgt.curHp) - v <= N(tgt.hp) * f.execute.p / 100 && N(tgt.curHp) > v && proc(actor, 'exe', f.execute.c)) { v = N(tgt.curHp); popFx('exe', '斬首'); }
    var bl = o2.bomb; if (bl) for (var bi = 0; bi < bl.length; bi++) if (bl[bi].src === actor) bl[bi].acc += v;
    if (f.bomb && proc(actor, 'bmb', f.bomb.c) && !(bl && bl.some(function (b) { return b.src === actor; }))) { (o2.bomb = o2.bomb || []).push({ src: actor, until: t + 50, acc: 0, p: f.bomb.p, name: f.bomb.name }); BOMB_MOBS.add(tgt); }
    if (f.chain && proc(actor, 'chn', f.chain.c)) { var cv = v * f.chain.p / 100; setTimeout(function () { others(tgt, 2).forEach(function (m) { hit(m, cv); }); }, 0); }
    if (f.echo) { s.echoN = N(s.echoN) + 1; if (s.echoN >= 5) { s.echoN = 0; var ev = v * f.echo.p / 100; setTimeout(function () { hit(tgt, ev); }, 0); } }
    if (f.dmgShield && isPlayer(actor)) { try { X().shield.add(v * f.dmgShield.p / 100, Math.floor(mhpOf(actor) * 0.1)); } catch (e) {} }
    if (f.overkill && v > N(tgt.curHp)) { var ov = (v - N(tgt.curHp)) * f.overkill.p / 100; setTimeout(function () { var nx = others(tgt, 1)[0]; if (nx) hit(nx, ov); }, 0); }
    return v;
  };

  // ── 受到傷害 ──
  var taken = function (ent, dmg, mob, kind) {
    if (!on() || !(dmg > 0) || !ent) return dmg;
    if (!isPlayer(ent) && !isAlly(ent)) return dmg;
    var t = tk(), s = st(ent), p = P();
    if (s.invUntil > t) return 0;
    var raw = dmg;
    if (mob) {
      var o = MK_.get(mob);
      if (o) {
        if ((o.ctl || 0) > t) return 0;
        if ((o.blind || 0) > t && Math.random() * 100 < o.blindP) return 0;
        if ((o.ink || 0) > t && Math.random() * 100 < o.inkP) return 0;
        if ((o.ent || 0) > t) dmg *= 1 - Math.min(60, N(o.entP)) / 100;
        if ((o.web || 0) > t) dmg *= 1 - Math.min(60, N(o.webP)) / 100;
      }
    }
    var pf = fx(p);
    if (isAlly(ent) && pf) {
      if (pf.vr_block_guard && kind === 'phys' && Math.random() * 100 < 5 * pf.vr_block_guard) { popFx('bgd', '護衛格擋'); return 0; }
      if (pf.vow && hpOf(ent) < mhpOf(ent) * 0.3 && t - N(st(p).vowAt) >= pf.vow.cd * 10) { st(p).vowAt = t; p.hp = Math.max(1, N(p.hp) - dmg); popFx('vow', '黑騎士之誓'); return 0; }
    }
    if (mob) { var omc = MK_.get(mob), cbf = teamVar('vr_curse_back'); if (cbf && omc && (omc.curse || 0) > t && Math.random() * 100 < 5 * cbf) { var cbv = dmg; setTimeout(function () { hit(mob, cbv); }, 0); popFx('cbk', '詛咒反噬'); return 0; } }
    // 全隊：你的 HP 每少 25%
    if (pf && pf.lowHpTeam) { var steps = Math.min(3, Math.floor((1 - hpOf(p) / mhpOf(p)) * 4 + 1e-9)); if (steps > 0) dmg *= 1 - pf.lowHpTeam.p * steps / 100; }
    var f = fx(ent);
    if (!f) return dmg;
    if (f.phase && proc(ent, 'pha', f.phase.c)) { popFx('pha', '相位'); return 0; }
    if (f.block && kind === 'phys' && proc(ent, 'blk', f.block.c)) {
      s.blockReady = true; popFx('blk', '格擋');
      if (f.vr_block_thorn && mob && alive(mob)) { var btv = panel(ent) * 0.6 * f.vr_block_thorn; setTimeout(function () { hit(mob, btv); }, 0); }
      if (f.vr_block_charge) s.bc = Math.min(5, N(s.bc) + 1);
      if (f.vr_block_heal) heal(ent, mhpOf(ent) * 0.005 * f.vr_block_heal);
      return 0;
    }
    var cut = 0;
    if (f.share) cut += f.share.p;
    if (f.guard) cut += f.guard.p;
    if (f.physCut && kind === 'phys') cut += f.physCut.p;
    if (f.magicCut && kind === 'magic') cut += f.magicCut.p;
    if (f.bossCut && mob && mob.boss) cut += f.bossCut.p;
    var me = mob && (mob.ele || mob.e);
    if (f.eleCut && me) f.eleCut.forEach(function (o) { if (o.e === me || o.e === 'all') cut += o.p; });
    if (f.lowHpCut && hpOf(ent) < mhpOf(ent) * f.lowHpCut.th / 100) cut += f.lowHpCut.p;
    if (cut) dmg *= 1 - Math.min(50, cut) / 100;
    if (f.bigHitCut && dmg > mhpOf(ent) * f.bigHitCut.th / 100) dmg *= 1 - Math.min(60, f.bigHitCut.p) / 100;
    if (f.eleAbsorb && me) f.eleAbsorb.forEach(function (o) { if ((o.e === me || o.e === 'all') && proc(ent, 'eab' + o.e, o.c)) { var hv = dmg * o.p / 100; setTimeout(function () { heal(ent, hv); }, 0); } });
    if (f.absorb) { var ae = kind === 'magic' ? (W.__afkTakenEle && W.__afkTakenEle !== 'none' ? W.__afkTakenEle : me) : me; if (ae) f.absorb.forEach(function (o) { if (o.e === ae) { var av = dmg * o.p / 100; setTimeout(function () { heal(ent, av); }, 0);
      if (f.vr_absorb_shield && isPlayer(ent)) { try { X().shield.add(av * 0.3 * f.vr_absorb_shield, Math.floor(mhpOf(ent) * 0.2)); } catch (e) {} }
      if (f.vr_absorb_mp && isPlayer(ent)) ent.mp = Math.min(N(ent.mmp), N(ent.mp) + Math.floor(av * 0.2 * f.vr_absorb_mp));
      if (f.vr_absorb_charge) { s.absAcc = N(s.absAcc) + av * f.vr_absorb_charge; if (s.absAcc >= mhpOf(ent) * 0.3) { var aav = s.absAcc; s.absAcc = 0; setTimeout(function () { mobs().forEach(function (m) { hit(m, aav); }); }, 0); popFx('abc', '元素爆發'); } }
      if (f.vr_absorb_share) { var lw = party().filter(function (x) { return x !== ent; }).sort(function (x, y) { return hpOf(x) / mhpOf(x) - hpOf(y) / mhpOf(y); })[0]; if (lw) { var shv = av * 0.5 * f.vr_absorb_share; setTimeout(function () { heal(lw, shv); }, 0); } } } }); }
    if (f.revenge) s.rev = Math.min(mhpOf(ent) * 0.5, N(s.rev) + dmg);
    if (mob && alive(mob)) {
      var om = mk(mob);
      if (f.mirror && kind === 'magic' && proc(ent, 'mir', f.mirror.c)) { var mv = raw * f.mirror.p / 100; setTimeout(function () { hit(mob, mv); }, 0); popFx('mir', '魔鏡'); }
      if (f.thorn && kind === 'phys' && proc(ent, 'thn', f.thorn.c)) om.dots.push({ src: ent, k: 'thn', until: t + 50, per: panel(ent) * f.thorn.p / 100 });
      if (f.reflect && proc(ent, 'ref', f.reflect.c)) { var rv = raw * f.reflect.p / 100; setTimeout(function () { hit(mob, rv); }, 0); }
      if (f.ink && proc(ent, 'ink', f.ink.c)) { om.ink = t + 50; om.inkP = Math.max(N(om.inkP), f.ink.p); }
      if (f.web && proc(ent, 'web', f.web.c)) { om.web = t + 50; om.webP = Math.max(N(om.webP), f.web.p); }
    }
    return dmg;
  };

  // ── 每一刻 ──
  var DOT_MOBS = new Set(), BOMB_MOBS = new Set();
  var tick = function () {
    if (!on()) return;
    var t = tk(), fight = false; try { fight = X().inCombat(); } catch (e) {}
    party().forEach(function (a) {
      var f = fx(a); if (!f) return; var s = st(a);
      if ((f.regen || f.mpRegen) && t - s.regenAt >= 100) {
        s.regenAt = t;
        if (f.regen && hpOf(a) > 0) {
          var amt = mhpOf(a) * f.regen.p / 100 * (f.regenLow && hpOf(a) < mhpOf(a) * 0.5 ? 2 : 1), over = hpOf(a) + amt - mhpOf(a);
          heal(a, amt);
          if (f.overShield && isPlayer(a) && over > 0) { try { var cap0 = Math.floor(mhpOf(a) * f.overShield.p / 100); X().shield.add(over, cap0); } catch (e) {} }
        }
        if (f.mpRegen && isPlayer(a) && N(a.mmp) > 0) a.mp = Math.min(N(a.mmp), N(a.mp) + Math.floor(N(a.mmp) * f.mpRegen.p / 100));
      }
      if (f.mpRescue && isPlayer(a) && N(a.mmp) > 0 && N(a.mp) < N(a.mmp) * f.mpRescue.th / 100 && t - (s.mpResAt || -1e9) >= f.mpRescue.cd * 10) { s.mpResAt = t; a.mp = Math.min(N(a.mmp), N(a.mp) + Math.floor(N(a.mmp) * f.mpRescue.p / 100)); popFx('mpr', '魔力湧泉'); }
      if (f.save && f.save.k === 'invuln' && hpOf(a) > 0 && hpOf(a) < mhpOf(a) * f.save.o.th / 100 && t - s.saveCd >= f.save.o.cd * 10) {
        s.saveCd = t; s.invUntil = t + Math.round(f.save.o.d * 10); popFx('inv' + (isPlayer(a) ? 'p' : 'a'), '無敵');
        note('inv', '<span class="text-amber-300 font-bold">【王者遺物】' + esc(isPlayer(a) ? '你' : (a._allyName || '隊友')) + '短暫無敵 ' + f.save.o.d + ' 秒。</span>');
      }
      if (!fight) return;
      if (f.summon && t - s.sumAt >= 30) {
        s.sumAt = t; var tg = target(), pv = panel(a);
        if (tg && pv > 0) f.summon.forEach(function (o) { sumHit(a, tg, pv * o.p / 100, o.name); });
      }
      if (f.pulse) f.pulse.forEach(function (o, i) {
        var at = s.pulseAt[i] || 0; if (t - at < o.t * 10) return; s.pulseAt[i] = t;
        var pv = panel(a); if (pv > 0) { mobs().forEach(function (m) { hit(m, pv * o.p / 100); }); popFx('pl' + i, o.name); }
      });
      if (f.weakAura) f.weakAura.forEach(function (o, i) {
        s.waAt = s.waAt || {}; if (t - (s.waAt[i] || 0) < o.t * 10) return; s.waAt[i] = t;
        mobs().forEach(function (m) { setWeak(m, o.e, o.p); }); popFx('wa' + i, '弱點領域');
      });
      if (f.starfall) f.starfall.forEach(function (o, i) {
        s.sfAt = s.sfAt || {}; if (t - (s.sfAt[i] || 0) < o.t * 10) return; s.sfAt[i] = t;
        var pv = panel(a); if (pv > 0) { var l = mobs(); for (var j = l.length - 1; j > 0; j--) { var q = Math.floor(Math.random() * (j + 1)), w = l[j]; l[j] = l[q]; l[q] = w; } l.slice(0, 3).forEach(function (m) { hit(m, pv * o.p / 100); }); popFx('sf' + i, o.name); }
      });
      if (f.shadow && t - N(s.shdAt) >= f.shadow.t * 10) { s.shdAt = t; var tgS = target(), pvS = panel(a); if (tgS && pvS > 0) { hit(tgS, pvS * f.shadow.p / 100); popFx('shd', '影分身斬'); } }
      if (f.scarab && t - N(s.scrAt) >= f.scarab.t * 10) { s.scrAt = t; var pvC = panel(a); if (pvC > 0) { mobs().forEach(function (m) { hit(m, pvC * f.scarab.p / 100); setWeak(m, 'rand', 10); }); popFx('scr', '聖甲蟲群'); } }
      if (f.shield && isPlayer(a) && t - s.shieldAt >= f.shield.t * 10) {
        s.shieldAt = t; try { var cap = Math.floor(mhpOf(a) * f.shield.p / 100); X().shield.add(cap, cap); } catch (e) {}
      }
    });
    party().forEach(function (a) { var f = fx(a); if (!f || !f.teamRegen) return; var s = st(a); if (t - N(s.trAt) < f.teamRegen.t * 10) return; s.trAt = t; party().forEach(function (b) { heal(b, mhpOf(b) * f.teamRegen.p / 100); }); });
    // 寵物：幫忙回血、額外施法、自動站起來
    var pf2 = fx(P());
    if (pf2 && (pf2.petHeal || pf2.petCast || pf2.petRevive)) {
      var pets = []; try { pets = typeof petsOutList === 'function' ? petsOutList() : []; } catch (e) {}
      var up = pets.filter(function (pt) { return pt && !pt._downed && N(pt.hp) > 0; }), sP = st(P());
      if (pf2.petHeal && up.length && t - (sP.petHealAt || 0) >= pf2.petHeal.t * 10) { sP.petHealAt = t; party().forEach(function (a) { heal(a, mhpOf(a) * pf2.petHeal.p / 100); }); }
      if (pf2.petCast && up.length && fight && t - (sP.petCastAt || 0) >= pf2.petCast.t * 10) { sP.petCastAt = t; var tg2 = target(), pv2 = panel(P()); if (tg2 && pv2 > 0) { hit(tg2, pv2 * pf2.petCast.p / 100); popFx('pcast', '寵物施法'); } }
      if (pf2.petRevive) pets.forEach(function (pt) {
        if (!pt || !pt._downed) return; var ps = st(pt);
        if (!ps.downAt) ps.downAt = t;
        if (t - ps.downAt >= pf2.petRevive.t * 10 && t - (ps.revAt || -1e9) >= pf2.petRevive.cd * 10) { ps.revAt = t; ps.downAt = 0; try { _petReviveDone(pt, '遺物的力量'); } catch (e) {} }
      });
      pets.forEach(function (pt) { if (pt && !pt._downed) { var ps2 = ST.get(pt); if (ps2) ps2.downAt = 0; } });
    }
    // 印記引爆（5 秒後）
    if (BOMB_MOBS.size && t % 2 === 0) BOMB_MOBS.forEach(function (m) {
      var o = MK_.get(m); if (!o || !o.bomb || !o.bomb.length || !alive(m)) { BOMB_MOBS.delete(m); return; }
      o.bomb = o.bomb.filter(function (b) { if (b.until > t) return true; if (b.acc > 0) { hit(m, b.acc * b.p / 100); popFx('bomb', (b.name || '印記') + '引爆'); } return false; });
      if (!o.bomb.length) BOMB_MOBS.delete(m);
    });
    // 中毒每秒
    if (t % 10 === 0) mobs().forEach(function (m) {
      var o = MK_.get(m); if (!o || !o.dots.length) return;
      o.dots = o.dots.filter(function (d) { return d.until > t; });
      var sum = 0; o.dots.forEach(function (d) { sum += d.per; });
      if (sum > 0) hit(m, sum);
    });
  };

  // ── 打倒怪物、保命 ──
  var kill = function (m0) {
    if (!on()) return; var p = P();
    try { if (m0) { var sp = teamVar('vr_weak_spread'); if (sp && hasWeak(m0)) { var nx = others(m0, 1)[0]; if (nx) setWeak(nx, 'rand', 20 * sp); } var csp = teamVar('vr_curse_spread'), oc = MK_.get(m0), t0 = tk(); if (csp && oc && (oc.curse || 0) > t0) { var nc = others(m0, 1)[0]; if (nc) { var ocn = mk(nc); ocn.curse = t0 + 80; ocn.curseP = Math.max(N(ocn.curseP), N(oc.curseP)); ocn.curseAt = t0; } } } } catch (e) {}
    var f = fx(p); if (!f) return;
    if (f.killHp) heal(p, mhpOf(p) * f.killHp.p / 100);
    if (f.killRush) { var s = st(p), t = tk(); s.krN = s.krUntil > t ? Math.min(f.killRush.k, N(s.krN) + 1) : 1; s.krUntil = t + 80; }
    if (f.killMp && N(p.mmp) > 0) p.mp = Math.min(N(p.mmp), N(p.mp) + Math.floor(N(p.mmp) * f.killMp.p / 100));
  };
  var death = function () {
    if (!on()) return false; var p = P(), f = fx(p); if (!f || !f.save) return false;
    var s = st(p), t = tk(), sv = f.save;
    if (sv.k === 'invuln' || t - s.saveCd < sv.o.cd * 10) return false;
    s.saveCd = t;
    if (sv.k === 'lastStand') { p.hp = 1; s.lsUntil = t + 100; s.lsP = sv.o.p; s.invUntil = t + 5; popFx('ls', '不滅'); note('ls', '<span class="text-amber-300 font-bold">【王者遺物】你撐住了最後一口氣！</span>'); return true; }
    if (sv.k === 'husk') { p.hp = 1; s.invUntil = t + Math.round(N(sv.o.d) * 10); popFx('hk', '空殼替身'); note('hk', '<span class="text-amber-300 font-bold">【王者遺物】空殼替你擋住了這一下！</span>'); return true; }
    if (sv.k === 'revive') { p.hp = Math.max(1, Math.floor(mhpOf(p) * sv.o.h / 100)); s.invUntil = t + 5; popFx('rv', '再起'); note('rv', '<span class="text-amber-300 font-bold">【王者遺物】你重新站了起來！</span>'); return true; }
    return false;
  };
  var bind = function () {
    var x = X(); if (!x || bind.done) return; bind.done = true;
    x.on('dealt', dealt); x.on('taken', taken); x.on('tick', tick); x.on('kill', kill); x.on('death', death);
  };
  bind(); W.addEventListener('load', bind);

  // ── 金幣、經驗 ──
  var hookEco = function () {
    if (typeof W.dollFieldVal === 'function' && !W.dollFieldVal.__afkBossRelic) {
      var oD = W.dollFieldVal;
      var nD = function (field) { var r = oD.apply(this, arguments); try { if (field === 'goldBonus' && on()) { var f = fx(P()); if (f && f.gold) r = N(r) + f.gold.p; } } catch (e) {} return r; };
      nD.__afkBossRelic = true; W.dollFieldVal = nD; try { (0, eval)('dollFieldVal = window.dollFieldVal'); } catch (e) {}
    }
    var oE = W.__afkTtmiExpMult;
    if (!(oE && oE.__afkBossRelic)) {
      var nE = function (a) { var r = typeof oE === 'function' ? N(oE.apply(this, arguments)) || 1 : 1; try { if (on()) { var f = fx(P()); if (f && f.exp) r *= 1 + f.exp.p / 100; } } catch (e) {} return r; };
      nE.__afkBossRelic = true; W.__afkTtmiExpMult = nE;
    }
  };
  hookEco(); W.addEventListener('load', hookEco);

  W.__afkBossRelic = { LIST2: LIST2, MOBN: MOBN, FILL: FILL, _tick: tick, _kill: kill, _panel: panel, addEvo: addEvo, EVO: EVO, evoText: evoText, _death: death, _taken: taken, _dealt: dealt, LIST: LIST, BASE: BASE, BY: BY, KEYS: KEYS, tier: tier, val: val, fx: fx, text: fxText, STAGE_N: STAGE_N, TXT: TXT, RATE: RATE };
})();

}catch(e){try{console.error("[pack] afk-bossrelic.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-echorelic.js */
/* ============================================================================
 * afk-echorelic.js — 原作者 v3.9（2026-11-11）新增的 100 件遺物，融合進本版（Ping 11-20 20:03）
 *
 *   ‧物品代號、名稱、能力、特效完全照原作者（relic_echo_<怪物 id>，「怪物名＋的＋原型裝備名」），
 *     原作者版的存檔可以直接搬進來，同一件數值一致。
 *   ‧掉落：該怪物 0.0001%（跟本版遺物同一條路 MOB_DROPS，吃一樣的遺物掉落加成）；本來就掉本版遺物的怪＝兩種遺物各自判定。
 *   ‧可以在哈瑪大師合成 +1～+15（飾品 +10）、昇華支配 +1～+5、進化至高的支配——規則跟本版遺物完全相同（afk-relicplus 只看 relic 旗標）。
 *   ‧列入遺物收集冊；黑市遺物自選買得到；時空裂痕結算池不放（noRiftRelic）。
 *   能力公式（原作者）：怪物強度 power＝等級＋頭目 12＋HP、攻擊壓力、AC、MR、DR 的對數加權；
 *     武器 大小傷 +power/20、命中 +power/12、額外傷害 +power/8（魔杖類再加 MP、魔攻）；
 *     防具 AC +power/15、DR +power/35、MR +power/10、HP +5×power/10；飾品 AC、DR、MR、HP、額外傷害／命中；
 *     專屬特效依 effectKey（攻擊施法、異常、中毒、受傷回血、反彈、物理減傷、火焰無效…）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof DB === 'undefined' || !DB.items || !DB.mobs) return;
  // 原作者 RELIC_EQUIPMENT_VARIANTS（[怪物 id, 原型裝備 id, 特效]）
  var ROWS = [
    ["skel_spear","wpn_4","slow"], // 骷髏槍兵 → 矛
    ["ant_giant_white","arm_108","mend"], // 巨大白螞蟻 → 塔盾
    ["tomb_guardian","arm_108","spines"], // 墳墓守護者 → 塔盾
    ["sanct_cursed_fighter","wpn_dual_spike","disease"], // 受詛咒的黑暗妖精鬥士 → 尖刺雙刀
    ["sanct_cursed_mage","amr_darkmage_robe","spirit"], // 受詛咒的黑暗妖精法師 → 黑法師長袍
    ["sanct_cursed_knight","wpn_sword_rasta","silence"], // 受詛咒的黑暗妖精騎士 → 拉斯塔巴德長劍
    ["sanct_scavenger","wpn_claw_steel","poison"], // 食腐獸 → 鋼鐵鋼爪
    ["sanct_tethys","arm_stone_glove","bastion"], // 特提斯 → 石製手套
    ["iv_armor","amr_plate","spines"], // 象牙塔活鎧甲 → 金屬盔甲
    ["demon_assassin","wpn_dagger_rasta","poison"], // 魔族暗殺團 → 拉斯塔巴德短劍
    ["ant_kama_nan","glv_fire_spirit","emberguard"], // 喀瑪南 → 火靈手套
    ["flame_baless","wpn_powerless_baless","flame"], // 炎魔的巴列斯 → 失去魔力的巴列斯魔杖
    ["ant_kama_flame","glv_water_spirit","coldguard"], // 喀瑪焰 → 水靈手套
    ["thebes_anus","blt_thebes_osiris","rebirth"], // 底比斯 阿努斯 → 底比斯歐西里斯腰帶
    ["pride_small_phantom","shd_illu_book","mirror"], // 小幻象眼魔 → 幻術士法書
    ["sanct_wyvern","clk_pride_wind","stormguard"], // 翼龍 → 風屬性斗篷
    ["de_elder_captain","wpn_dual_spike","stun"], // 拉斯塔巴德近衛隊隊長 → 尖刺雙刀
    ["death_priest_baphomet","amr_priest","rebirth"], // 死亡的司祭(巴風特) → 神官法袍
    ["chaos_priest_beast","wpn_hate_claw","disease"], // 混沌的司祭(野獸) → 恨之鋼爪
    ["iv_deathsword","wpn_dark_sword","vampire"], // 象牙塔死亡之劍 → 黑暗之劍
    ["iv_chimera","amr_centipede","purify"], // 象牙塔奇美拉 → 金屬蜈蚣皮盔甲
    ["iv_elder","acc_125","spirit"], // 象牙塔長者 → 長老項鍊
    ["iv_lightball","rng_wind","mirror"], // 象牙塔閃電球 → 風靈戒指
    ["abyss_water","glv_water_spirit","coldguard"], // 深淵水靈 → 水靈手套
    ["abyss_fire","glv_fire_spirit","emberguard"], // 深淵火靈 → 火靈手套
    ["abyss_wind","glv_wind_spirit","stormguard"], // 深淵風靈 → 風靈手套
    ["pride_iris_mob","arm_99","mirror"], // 艾莉絲 → 力量手套
    ["pride_terror_zombie_king","arm_99","purify"], // 恐怖的殭屍王 → 力量手套
    ["iv_lamia","acc_131","purify"], // 象牙塔蛇女 → 靈魂腰帶
    ["thebes_anus_b","blt_thebes_osiris","rebirth"], // 底比斯 阿努斯(黑) → 底比斯歐西里斯腰帶
    ["pride_marcus_vampire","wpn_chain_bloodthirst","vampire"], // 馬昆斯吸血鬼 → 嗜血者鎖鏈劍
    ["tomb_guardian_giant","arm_108","spines"], // 巨大墳墓守護者 → 塔盾
    ["iv_blackelder","wpn_witchwand","thunder"], // 象牙塔黑長者 → 巫術魔法杖
    ["flame_avatar","wpn_demon_axe","fireball"], // 炎魔的分身 → 惡魔斧頭
    ["iv_reaper","glv_reaper","spirit"], // 象牙塔死神 → 死神之手
    ["iv_blackmage","acc_demonbane","spirit"], // 象牙塔黑魔法師 → 滅魔戒指
    ["iv_shadow","clk_dark","mirror"], // 象牙塔影魔 → 黑暗斗篷
    ["thebes_bas","blt_thebes_osiris","mirror"], // 底比斯 巴斯 → 底比斯歐西里斯腰帶
    ["pride_mummy_king_mob","rng_earth","rebirth"], // 木乃伊王 → 地靈戒指
    ["iv_flameslave","shd_priest_book","flameguard"], // 象牙塔炎魔的奴隸 → 神官魔法書
    ["iv_spirit","amr_robe","spirit"], // 象牙塔惡靈 → 綿質長袍
    ["iv_imp","wpn_demon_axe","flame"], // 象牙塔小惡魔 → 惡魔斧頭
    ["iv_baless","wpn_powerless_baless","fireball"], // 象牙塔巴列斯之影 → 失去魔力的巴列斯魔杖
    ["thebes_bas_r","blt_thebes_osiris","mirror"], // 底比斯 巴斯(紅) → 底比斯歐西里斯腰帶
    ["pride_earth_king","rng_earth","bastion"], // 土精靈王 → 地靈戒指
    ["pride_water_king","rng_water","coldguard"], // 水精靈王 → 水靈戒指
    ["pride_fire_king","rng_fire","emberguard"], // 火精靈王 → 火靈戒指
    ["pride_wind_king","rng_wind","stormguard"], // 風精靈王 → 風靈戒指
    ["iv_hatin","wpn_demon_sword","thunder"], // 哈汀之影 → 惡魔之劍
    ["pride_vander_mob","wpn_siruge","stun"], // 騎士范德 → 瑟魯基之劍
    ["pride_phantom_boss","wpn_crystal_dagger","stone"], // 不幸的幻象眼魔 → 水晶短劍
    ["pride_jenis","acc_138","purify"], // 扭曲的潔尼斯女王 → 守護皮帶
    ["pride_vampire_boss","arm_87","rebirth"], // 恐怖的吸血鬼 → 保護者斗篷
    ["iv_wing","clk_pride_wind","stormguard"], // 象牙塔翼魔 → 風屬性斗篷
    ["flame_demon","wpn_hate_claw","fireball"], // 炎魔的惡魔 → 恨之鋼爪
    ["de_king_slayer","wpn_assassin_mark","poison"], // 暗殺軍王史雷佛 → 暗殺軍王之痕
    ["iv_baphomet","wpn_powerless_baphomet","earthquake"], // 象牙塔巴風特之影 → 失去魔力的巴風特魔杖
    ["ant_earth_wild_dragon","armguard_dragonscale","bastion"], // 大地荒龍 → 龍鱗臂甲
    ["ant_kama_nan_king","glv_fire_spirit","emberguard"], // 喀瑪南王 → 火靈手套
    ["ant_kama_flame_king","glv_water_spirit","coldguard"], // 喀瑪焰王 → 水靈手套
    ["pride_zombie_king","blt_mr","rebirth"], // 死亡的殭屍王 → 抗魔皮帶
    ["iv_flameshadow","clk_pride_fire","emberguard"], // 象牙塔炎魔之影 → 火屬性斗篷
    ["iv_demonshadow","wpn_demon_dual","fireball"], // 象牙塔惡魔之影 → 惡魔雙刀
    ["de_king_baranka","wpn_baranka_claw","broken"], // 魔獸軍王巴蘭卡 → 魔獸軍王之爪
    ["flameshadow_guard_baphomet","shd_priest_book","mend"], // 火焰之影親衛隊(巴風特) → 神官魔法書
    ["pride_mummy_king","rng_earth","rebirth"], // 不死的木乃伊王 → 地靈戒指
    ["pride_panther_boss","wpn_claw_abyss","stun"], // 地獄的黑豹 → 暗黑鋼爪
    ["pride_iris_boss","arm_99","mirror"], // 冷酷的艾莉絲 → 力量手套
    ["de_king_laia","amr_laia_robe","coldguard"], // 法令軍王蕾雅 → 蕾雅長袍
    ["abyss_lord","acc_abyss_ring","spirit"], // 深淵之主 → 深淵戒指
    ["fallen_boss","blt_mr","rebirth"], // 墮落 → 抗魔皮帶
    ["phoenix","wpn_redflame_bow","fireball"], // 不死鳥 → 赤焰之弓
    ["ant_kama_king","wpn_qigu_obsidian","earthquake"], // 喀瑪王 → 黑曜石奇古獸
    ["giant_ancient","wpn_greatsword","stun"], // 古代巨人 → 巨劍
    ["ant_queen","wpn_ancient_elf_xbow","poison"], // 巨蟻女皇 → 古代妖精弩槍
    ["ice_demon","wpn_crystal_dagger","freeze"], // 冰魔 → 水晶短劍
    ["death_boss","wpn_iron_axehead","vampire"], // 死亡 → 鐵斧頭
    ["thebes_anubis","blt_thebes_osiris","rebirth"], // 底比斯 阿努比斯 → 底比斯歐西里斯腰帶
    ["thebes_horus","amu_int","stormguard"], // 底比斯 賀洛斯 → 智力項鍊
    ["de_king_heruby","shd_priest_book","mend"], // 冥法軍王海露拜 → 神官魔法書
    ["chaos_boss","wpn_chaos_thorn","disease"], // 混沌 → 混沌之刺
    ["nm_034","wpn_2hsword","flame"], // 惡魔 → 雙手劍
    ["ice_queen","glv_crystal","coldguard"], // 冰之女王 → 水晶手套
    ["pride_vander_boss","wpn_siruge","stun"], // 闇黑的騎士范德 → 瑟魯基之劍
    ["de_elder_kina","amr_laia_robe","mirror"], // 長老．琪娜 → 蕾雅長袍
    ["pride_lich_boss","clk_silver_light","spirit"], // 不滅的巫妖 → 銀光斗篷
    ["pride_reaper_boss","wpn_dual_abyss","vampire"], // 邪惡的鐮刀死神 → 暗黑雙刀
    ["de_elder_adiel","glv_dark","purify"], // 長老．艾迪爾 → 黑暗手套
    ["de_elder_batas","wpn_dual_spike","broken"], // 長老．巴塔斯 → 尖刺雙刀
    ["de_elder_balos","wpn_red_crystalwand","thunder"], // 長老．巴洛斯 → 紅水晶魔杖
    ["de_elder_taimas","wpn_blood_2hsword","vampire"], // 長老．泰瑪斯 → 血色巨劍
    ["lindvior","clk_pride_wind","stormguard"], // 林德拜爾 → 風屬性斗篷
    ["de_elder_andis","wpn_official_blade","silence"], // 長老．安迪斯 → 武官之刃
    ["de_elder_ramas","wpn_claw_dark","poison"], // 長老．拉曼斯 → 黑暗鋼爪
    ["fafurion","acc_131","coldguard"], // 法利昂 → 靈魂腰帶
    ["antaras","amr_plate","bastion"], // 安塔瑞斯 → 金屬盔甲
    ["valakas","wpn_qigu_resonance","firestorm"], // 巴拉卡斯 → 共鳴奇古獸
    ["ant_antharas_mad","wpn_claw_abyss","collapse"], // 被侵蝕的瘋狂安塔瑞斯 → 暗黑鋼爪
    ["de_elder_balud","wpn_red_crystalwand","firestorm"], // 長老．巴陸德 → 紅水晶魔杖
    ["sanct_giltas","wpn_official_blade","collapse"], // 吉爾塔斯 → 武官之刃
  ];
  var KEYS = [];
  (function () {
    const positive = value => Number.isFinite(value) ? Math.max(0, value) : 0;
    const meanRoll = dice => Array.isArray(dice) ? positive(dice[0]) * (positive(dice[1]) + 1) / 2 : 0;
    function powerOf(mob) {
        const lv = Math.max(1, positive(mob.lv));
        let pressure = (meanRoll(mob.dmg) + positive(mob.db)) / Math.max(0.5, positive(mob.atkSpd));
        for (const key of ['mag', 'mag2', 'mag3']) {
            const skill = mob[key];
            if (!skill) continue;
            const hit = (meanRoll(skill.dmg) + positive(skill.db)) * Math.max(1, positive(skill.times));
            const dot = positive(skill.d) * Math.max(1, positive(skill.dur) / Math.max(1, positive(skill.tick)));
            pressure += (hit + dot) / Math.max(1, positive(skill.cd) / 10);
        }
        // 等級與頭目分帶為主，血量、攻擊壓力與防禦補足同級差異。
        // 僅轉成固定能力預算；不修改怪物、觸發機率、冷卻或職業限制。
        return Math.round(lv + (mob.boss ? 12 : 0)
            + 2 * Math.log2(1 + positive(mob.hp) / (50 + lv * 10))
            + 3 * Math.log2(1 + pressure / 10)
            + positive(-mob.ac) / 40 + positive(mob.mr) / 75 + positive(mob.dr) / 10);
    }
    // 每件新增遺物都有獨立特殊效果；沿用既有觸發通道，不增加戰鬥輪詢或遞迴施法。
    // 原裝備的 eff／共鳴／雙擊等保留；procSkill2 是既有第二施法槽，適用一般武器與奇古獸。
    const spellEffects = {
        fireball: 'sk_fireball', flame: 'sk_blaze', thunder: 'sk_thunder',
        earthquake: 'sk_earthquake', vampire: 'sk_vampire',
        firestorm: 'sk_fire_storm', collapse: 'sk_earth_collapse'
    };
    const statusEffects = {
        stun: 'sk_relic_stun', freeze: 'sk_relic_freeze', slow: 'sk_relic_slow',
        silence: 'sk_relic_silence', stone: 'sk_relic_stone', broken: 'sk_relic_broken', disease: 'sk_disease'
    };
    function specialEffect(key, power) {
        const tier = Math.min(5, Math.max(1, Math.floor(power / 30)));
        if (spellEffects[key]) return { procSkill2: { skId: spellEffects[key],
            rate: key === 'firestorm' || key === 'collapse' ? 3 + Math.floor(tier / 2) : 4 + tier } };
        if (statusEffects[key]) return { procStatusSkill: { skId: statusEffects[key],
            rate: key === 'disease' ? 4 + tier : 1 + Math.floor(power / 55) } };
        switch (key) {
            case 'poison': return { procPoison: { rate: 8 + tier * 2, dmg: [6 + tier * 4, 1], dur: 6, tick: 1 } };
            case 'mend': return { onDmgHeal: power < 80 ? 'sk_heal1' : 'sk_heal_mid', onDmgHealCd: Math.max(5, 9 - tier) };
            case 'spines': return { thorns: 4 + tier * 3, physDrGated: 8 + tier * 2 };
            case 'bastion': return { physDrGated: 10 + tier * 3, thorns: tier * 2 };
            case 'mirror': return { dmgReflect: 2 + tier };
            case 'purify': return { statusHealHp: 10 + tier * 8 };
            case 'spirit': return { dotMpRefund: 10 + tier * 3 };
            case 'flameguard': return { fireNullify: true };
            case 'emberguard': return { fireNullify: true, thorns: tier * 2 };
            case 'coldguard': return { statusHealHp: 10 + tier * 6, dmgReflect: 2 + tier };
            case 'stormguard': return { dmgReflect: 2 + tier, dotMpRefund: 10 + tier * 2 };
            case 'rebirth': return { statusHealHp: 15 + tier * 10, dotMpRefund: 10 + tier * 2 };
            default: throw new Error('Unknown relic special effect: ' + key);
        }
    }

    ROWS.forEach(function (row) {
      var mobId = row[0], baseId = row[1], effectKey = row[2];
      var mob = DB.mobs[mobId], base = DB.items[baseId], id = 'relic_echo_' + mobId;
      if (!mob || !base || base.relic || base.legend || ['wpn', 'arm', 'acc'].indexOf(base.type) < 0 || base.isArrow || base.slot === 'petwpn' || base.slot === 'petarm') return;
      if (DB.items[id]) { KEYS.push(id); return; }
      var power = powerOf(mob), item = JSON.parse(JSON.stringify(base));
      Object.assign(item, {
        n: mob.n + '的' + base.n, img: getIconUrl(base),
        relic: true, noEnhance: true, gachaWeight: 0, p: 10000, noRiftRelic: true,
        relicBaseId: baseId, relicSourceId: mobId, relicPower: power, relicEffectKey: effectKey, relicEcho: 1,
        d: '【遺物】' + mob.n + '遺留的' + base.n + '，在戰鬥中凝聚了超越原型的力量。'
      });
      delete item._spdFam;
      var add = function (key, amount) { var v = Number(item[key]) || 0; if (amount > 0 && v >= 0) item[key] = v + amount; };
      if (base.type === 'wpn') {
        add('dmgS', Math.ceil(power / 20)); add('dmgL', Math.ceil(power / 20));
        add('hit', Math.ceil(power / 12)); add('dmgBonus', Math.ceil(power / 8));
        if (base.qigu || base.isWand || base.extraMp || /杖|水晶球/.test(base.n)) { add('extraMp', Math.ceil(power / 20)); add('mdmg', Math.floor(power / 40)); }
      } else if (base.type === 'arm') {
        add('ac', Math.ceil(power / 15)); add('dr', Math.floor(power / 35));
        add('mr', Math.ceil(power / 10)); add('mhp', 5 * Math.ceil(power / 10));
      } else {
        add('ac', Math.floor(power / 30)); add('dr', Math.floor(power / 40));
        add('mr', Math.ceil(power / 10)); add('mhp', 5 * Math.ceil(power / 10));
        add('extraDmg', Math.floor(power / 25)); add('extraHit', Math.floor(power / 25));
      }
      var fx; try { fx = specialEffect(effectKey, power); } catch (e) { return; }
      Object.keys(fx).forEach(function (k) { if (base[k] === undefined) item[k] = fx[k]; });
      DB.items[id] = item; KEYS.push(id);
      try { if (typeof ITEM_WEIGHTS !== 'undefined') ITEM_WEIGHTS[item.n] = ITEM_WEIGHTS[base.n] || 0; } catch (e) {}
      try { if (typeof WEAPON_TAGS !== 'undefined' && WEAPON_TAGS[baseId] && !WEAPON_TAGS[id]) WEAPON_TAGS[id] = WEAPON_TAGS[baseId].slice(); } catch (e) {}
    });
  })();
  // 遺物收集冊（索引在載入時就建好了，補進去）
  var addBook = function () {
    try {
      if (typeof RELIC_CAT_ITEMS === 'undefined' || typeof equipCatKey !== 'function') return;
      KEYS.forEach(function (k) { var ck = equipCatKey(k, DB.items[k]); if (!ck || !RELIC_CAT_ITEMS[ck] || RELIC_CAT_ITEMS[ck].indexOf(k) >= 0) return; RELIC_CAT_ITEMS[ck].push(k); RELIC_ITEM_CAT[k] = ck; });
    } catch (e) {}
  };
  // 掉落：MOB_DROPS[怪物名稱]，0.0001%
  var addDrops = function () {
    if (typeof MOB_DROPS === 'undefined') return;
    KEYS.forEach(function (id) { var mob = DB.mobs[DB.items[id].relicSourceId]; if (!mob) return; var l = MOB_DROPS[mob.n] = MOB_DROPS[mob.n] || []; if (!l.some(function (x) { return x[0] === id; })) l.push([id, 0.0001]); });
  };
  addBook(); addDrops();
  W.addEventListener('load', function () { addBook(); addDrops(); setTimeout(addDrops, 0); setTimeout(addDrops, 700); });
  W.__afkEchoRelic = { KEYS: KEYS };
})();

}catch(e){try{console.error("[pack] afk-echorelic.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relicevo.js */
/* ============================================================================
 * afk-relicevo.js — 沒有進階特效的遺物：補上 +5／+10／昇華支配／昇華支配 +5 的效果（Ping 11-13 21:36：全部做、數字稍微調強、寵物加強）
 *   設計稿：Projects claude/relic-noevo-plan.md（第二版）。效果引擎、文字、掛點都在 afk-bossrelic.js（addEvo）。
 *   主題：寵物、召喚、治療、減傷、屬性；其餘的武器走「增傷組合」、防具飾品走「補助組合」。本體（+0）不變。
 *   每項效果的數字是 [本體, +5, +10, 昇華支配, 昇華支配 +5]；0＝那一階還沒有。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'relicevo', name: '遺物進階特效（補齊）', group: '遊戲內容', desc: '原本沒有進階特效的遺物，+5／+10／昇華支配／昇華支配 +5 各加一層效果' });
  if (T && !T.enabled('relicevo')) return;
  var B = W.__afkBossRelic; if (!B || !B.addEvo || typeof DB === 'undefined') return;
  var K = {"pet":["relic_tamer_petarm","relic_imp_fang","relic_hellhound_chain","relic_shepherd_boots","relic_collie_fur","relic_doberman_fang","relic_cat_paw","relic_fox_scarf"],"sum":["relic_croc_soul","relic_dream_mushroom_soul","relic_dream_flamesoul","relic_mini_darkelf","relic_zombie_shin","relic_beholder_gaze","relic_giantant_antenna"],"heal":["relic_doro_vitality","relic_troll_regen_ring","relic_crescent_earring","relic_kasta_hump","relic_black_gale","relic_bear_vitality","relic_bandit_token","relic_mermaid_tear","relic_mana_spring_boots","relic_evilchest_relic","relic_paper_cloak","relic_wither_amulet","relic_dark_manaball","relic_orin_ring","relic_lizard_scale","relic_cyclops_dollsuit"],"dr":["relic_troll_belly","relic_slave_shirt","relic_arrowfur_cloak","relic_ohm_heavyarmor","relic_dragonturtle_shell","relic_giant_clubfrag","relic_ogre_mawashi","relic_panda_eyes","relic_dullahan_ember","relic_yeti_foot","relic_bear_fur","relic_darkspirit_shroud","relic_red_wraith","relic_bat_wing","relic_bara_wing","relic_frost_stone_shield","relic_dwarf_chainmail","relic_metalshell_shin","relic_gatekeeper_boots","relic_soldierant_carapace","relic_heavy_belt","relic_ska_armguard","relic_teo_footprint","relic_remnant_barrier","relic_wisp_thought","relic_ohm_hidepants","relic_sr_aooni_shirt","relic_blackmane_coat"],"ele":["relic_earth_barrier","relic_water_barrier","relic_fire_barrier","relic_wind_barrier","relic_azt_prism","relic_soldier_medal","relic_sr_kappa_plate","relic_sr_kettle_lid","relic_sr_old_umbrella","relic_maid_gift","relic_fireegg_orb","relic_burning_love","relic_deepfish_skin","relic_caveman_webbing","relic_thunder_crown","relic_scarab_shin","relic_seawater_shirt","relic_pirate_bandana"],"wpn":["relic_goblin_blade","relic_gladiator_scimitar","relic_orc_nail","relic_orc_cleaver","relic_hobgoblin_grinder","relic_orc_butcher","relic_venom_fang","relic_parrot_beak","relic_pirate_scimitar","relic_whirlwind_xbow","relic_modded_crossbow","relic_handy_quiver","relic_yuka_quiver","relic_bk_lance","relic_powder_arrow","relic_elmore_greatsword"],"arm":["relic_mushroom_cap","relic_gnomeearth_tshirt","relic_wolf_shawl","relic_dwarf_sheet","relic_bear_fishbone","relic_eye_crystal","relic_monsterhand_skin","relic_croc_tshirt","relic_orcmage_cloth","relic_roach_shell","relic_ungoliant_plate","relic_darkremnant_boots","relic_wornout_underwear","relic_blackmage_pants","relic_shapeshifter_underwear","relic_charm_heart","relic_lycan_swiftlegs","relic_redscorpion_ring","relic_griffin_feather","relic_rabbit_foot","relic_drake_pawprint","relic_sr_neck_scarf","relic_sr_akaoni_pants"],"info":{"relic_doro_vitality":"hp","relic_troll_regen_ring":"hp","relic_crescent_earring":"hp","relic_kasta_hump":"hp","relic_black_gale":"hp","relic_bear_vitality":"hp","relic_bandit_token":"hp","relic_mermaid_tear":"mp","relic_mana_spring_boots":"mp","relic_evilchest_relic":"mp","relic_paper_cloak":"mp","relic_wither_amulet":"mp","relic_dark_manaball":"mp","relic_orin_ring":"mp","relic_lizard_scale":"mp","relic_cyclops_dollsuit":"mp","relic_troll_belly":"phys","relic_slave_shirt":"phys","relic_arrowfur_cloak":"phys","relic_ohm_heavyarmor":"phys","relic_dragonturtle_shell":"phys","relic_giant_clubfrag":"phys","relic_ogre_mawashi":"phys","relic_panda_eyes":"phys","relic_dullahan_ember":"magic","relic_yeti_foot":"phys","relic_bear_fur":"magic","relic_darkspirit_shroud":"magic","relic_red_wraith":"magic","relic_bat_wing":"magic","relic_bara_wing":"magic","relic_frost_stone_shield":"magic","relic_dwarf_chainmail":"phys","relic_metalshell_shin":"phys","relic_gatekeeper_boots":"phys","relic_soldierant_carapace":"phys","relic_heavy_belt":"phys","relic_ska_armguard":"phys","relic_teo_footprint":"phys","relic_remnant_barrier":"magic","relic_wisp_thought":"magic","relic_ohm_hidepants":"magic","relic_sr_aooni_shirt":"phys","relic_blackmane_coat":"phys","relic_earth_barrier":"earth","relic_water_barrier":"water","relic_fire_barrier":"fire","relic_wind_barrier":"wind","relic_azt_prism":"all","relic_soldier_medal":"all","relic_sr_kappa_plate":"all","relic_sr_kettle_lid":"fire,water","relic_sr_old_umbrella":"water","relic_maid_gift":"water","relic_fireegg_orb":"fire","relic_burning_love":"fire","relic_deepfish_skin":"water,wind","relic_caveman_webbing":"water","relic_thunder_crown":"wind","relic_scarab_shin":"earth","relic_seawater_shirt":"fire","relic_pirate_bandana":"water","relic_goblin_blade":"atk","relic_gladiator_scimitar":"atk","relic_orc_nail":"atk","relic_orc_cleaver":"atk","relic_hobgoblin_grinder":"atk","relic_orc_butcher":"atk","relic_venom_fang":"atk","relic_parrot_beak":"atk","relic_pirate_scimitar":"atk","relic_whirlwind_xbow":"atk","relic_modded_crossbow":"atk","relic_handy_quiver":"atk","relic_yuka_quiver":"atk","relic_bk_lance":"atk","relic_powder_arrow":"atk","relic_elmore_greatsword":"atk"}};
  var EN = { fire: '火', water: '水', wind: '風', earth: '地', all: '四種' };
  var RESK = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };
  var MAP = {};
  var put = function (k, fx) { MAP[k] = { fx: fx }; };

  // ── 一、寵物（馴養）──
  var PET = function (extra) {
    return [
      ['petOnly', { p: [0, 15, 20, 30, 40] }], ['petPanel', { p: [0, 10, 15, 20, 30] }],
      ['petTaken', { p: [0, 0, 20, 25, 30] }], ['petHp', { p: [0, 0, 30, 40, 50] }], ['petHeal', { t: [0, 0, 8, 8, 6], p: [0, 0, 2, 3, 4] }],
      ['petBreak', { c: [0, 0, 0, 15, 25], p: [0, 0, 0, 15, 20] }], ['petPoison', { c: [0, 0, 0, 20, 30], p: [0, 0, 0, 2, 3] }],
      ['petCast', { t: [0, 0, 0, 0, 6], p: [0, 0, 0, 0, 40] }], ['petAura', { p: [0, 0, 0, 0, 6] }], ['petRevive', { t: [0, 0, 0, 0, 15], cd: [0, 0, 0, 0, 60] }]
    ].concat(extra || []);
  };
  var PETX = {
    relic_tamer_petarm: [['petTaken', { p: [0, 10, 10, 10, 10] }], ['petHp', { p: [0, 20, 20, 20, 20] }]],
    relic_imp_fang: [['petPoison', { c: [0, 10, 10, 10, 10], p: [0, 1, 1, 1, 1] }]],
    relic_hellhound_chain: [['petBreak', { c: [0, 10, 10, 10, 10], p: [0, 10, 10, 10, 10] }]],
    relic_shepherd_boots: [['guard', { p: [0, 2, 3, 4, 6] }]],
    relic_collie_fur: [['petHeal', { t: [0, 8, 8, 8, 6], p: [0, 1, 1, 1, 1] }]],
    relic_doberman_fang: [['petOnly', { p: [0, 10, 10, 10, 10] }]],
    relic_cat_paw: [['petTaken', { p: [0, 10, 10, 10, 10] }]],
    relic_fox_scarf: [['gold', { p: [0, 5, 6, 8, 10] }]]
  };
  K.pet.forEach(function (k) { put(k, PET(PETX[k])); });

  // ── 二、召喚（喚靈）──
  var SNAME = { relic_croc_soul: '鱷魚之影', relic_dream_mushroom_soul: '蘑菇之影', relic_dream_flamesoul: '火炎之影', relic_mini_darkelf: '闇精靈之影', relic_zombie_shin: '殭屍', relic_beholder_gaze: '眼魔之影', relic_giantant_antenna: '兵蟻' };
  var SUMX = {
    relic_croc_soul: [['splash', { c: [0, 0, 10, 12, 15], p: [0, 0, 30, 40, 50] }]],
    relic_dream_mushroom_soul: [['poison', { c: [0, 0, 10, 10, 10], p: [0, 0, 3, 3, 3], k: [0, 0, 3, 3, 5] }]],
    relic_dream_flamesoul: [['pulse', { name: '火炎爆發', t: [0, 0, 8, 8, 6], p: [0, 0, 40, 60, 80] }]],
    relic_mini_darkelf: [['blind', { c: [0, 0, 10, 12, 15], p: [0, 0, 20, 25, 30] }]],
    relic_zombie_shin: [['summon', { name: '殭屍', p: [0, 0, 20, 30, 40] }]],
    relic_beholder_gaze: [['pulse', { name: '凝視', t: [0, 0, 6, 6, 5], p: [0, 0, 30, 40, 60] }]],
    relic_giantant_antenna: [['double', { c: [0, 0, 6, 8, 10] }]]
  };
  K.sum.forEach(function (k) {
    put(k, [['summonDmg', { p: [0, 15, 20, 30, 40] }], ['summon', { name: SNAME[k] || '影子', p: [0, 0, 30, 50, 80] }],
      ['poison', { c: [0, 0, 0, 15, 25], p: [0, 0, 0, 3, 4], k: [0, 0, 0, 3, 5] }], ['teamDmg', { p: [0, 0, 0, 0, 5] }]].concat(SUMX[k] || []));
  });

  // ── 三、治療（再生）──
  K.heal.forEach(function (k) {
    if (K.info[k] === 'mp') put(k, [['mpRegen', { p: [0, 1.5, 2.5, 3, 5] }], ['healRecv', { p: [0, 0, 0, 10, 15] }], ['mpRescue', { th: [0, 0, 0, 0, 30], p: [0, 0, 0, 0, 30], cd: [0, 0, 0, 0, 60] }]]);
    else put(k, [['healRecv', { p: [0, 10, 15, 20, 30] }], ['regen', { p: [0, 1, 2, 2.5, 4] }], ['regenLow', { on: [0, 0, 0, 1, 1] }], ['overShield', { p: [0, 0, 0, 0, 12] }]]);
  });

  // ── 四、減傷（堅守）──
  K.dr.forEach(function (k) {
    put(k, [['stat', { k: 'dr', label: '傷害減免', n: [0, 3, 5, 6, 8] }], [K.info[k] === 'magic' ? 'magicCut' : 'physCut', { p: [0, 0, 6, 8, 10] }],
      ['bigHitCut', { th: 20, p: [0, 0, 0, 35, 40] }], ['lowHpCut', { th: 30, p: [0, 0, 0, 0, 15] }]]);
  });

  // ── 五、屬性（元素）──
  K.ele.forEach(function (k) {
    var els = String(K.info[k]).split(','), fx = [];
    if (els[0] === 'all') fx.push(['stat', { k: 'res4', label: '火、水、風、地屬性抗性各', n: [0, 6, 12, 20, 35] }]);
    else els.forEach(function (e) { fx.push(['stat', { k: RESK[e], label: EN[e] + '屬性抗性', n: [0, 12, 25, 40, 70] }]); });
    els.forEach(function (e) {
      fx.push(['eleCut', { e: e, en: EN[e], p: [0, 0, 10, 15, 20] }]);
      fx.push(['eleAbsorb', { e: e, en: EN[e], c: [0, 0, 0, 15, 25], p: [0, 0, 0, 50, 60] }]);
    });
    put(k, fx);
  });

  // ── 六、其餘：武器＝增傷組合，防具飾品＝補助組合 ──
  K.wpn.forEach(function (k) {
    put(k, [[K.info[k] === 'magic' ? 'magicDmg' : 'atk', { p: [0, 8, 12, 18, 25] }], ['double', { c: [0, 0, 6, 10, 15] }], ['hunt', { p: [0, 0, 0, 15, 25] }], ['ambush', { p: [0, 0, 0, 0, 100] }]]);
  });
  K.arm.forEach(function (k) {
    put(k, [['teamDmg', { p: [0, 2, 3, 4, 6] }], ['guard', { p: [0, 0, 3, 4, 6] }], ['regen', { p: [0, 0, 0, 1, 2] }], ['lowHpTeam', { p: [0, 0, 0, 0, 3] }]]);
  });

  B.addEvo(MAP);
  W.__afkRelicEvo = { MAP: MAP, K: K };
})();

}catch(e){try{console.error("[pack] afk-relicevo.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relicmech.js */
/* ============================================================================
 * afk-relicmech.js — 遺物新機制（Ping 11-20 21:19 定案：完整製作，先內部測試，不上線）
 *   設計稿（Projects）：relic-redesign-index.md、relic-tier-framework.md、relic-redesign-numbers-1.md、
 *     relic-element-series.md、echo-relic-stages-design.md、echo-relic-assign.md、relic-redesign-weapons-1/2.md
 *   一、119 件重做（原 afk-relicevo 的模板效果拿掉，換成各自的招牌機制）
 *   二、回響遺物（原作者 v3.9 的 100 件）：四階招牌、五屬性機制（+10 解鎖、昇華 +5 強化）、原主之仇
 *   三、種族獵手：+10 第二詞綴 20% 是獵手詞綴；同系共鳴（來源同一系 2／4／6 件）
 *   四、原作者設計表 26 件：昇華支配 +5 的新行為
 *   規則：原本特效不動，只加；倍率依取得難度（T1～T6）只乘在新機制的機率、百分比上；說明只寫效果。
 *   階段：本體 0／+5 1／+10 2／昇華支配 3／昇華支配 +5 4。次元遺物（it.dimV）＝那件至高的支配本身，照常生效。
 *   掛點：afk-procfx 的 dealt／taken／tick／kill／death／evade；格擋 window.__afkOnBlock（核心補丁 patchBlockHook1120）。
 *   外掛開關 relicmech；經典模式沒有。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'relicmech', name: '遺物新機制', group: '遊戲內容', desc: '遺物強化、昇華後的新機制（回響遺物、種族獵手、屬性機制）' });
  if (T && !T.enabled('relicmech')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var X = function () { return W.__afkProc; };
  var RA = function () { var R = W.AFK_RELIC_RUNTIME; return R && R.api; };
  var tk = function () { try { return Number(state.ticks) || 0; } catch (e) { return 0; } };
  var on = function () { var p = P(); return !!(p && !p.classicMode); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var r1 = function (x) { return Math.round(x * 10) / 10; };
  var STAGE_N = ['本體', '+5', '+10', '昇華支配', '昇華支配 +5'];
  var tier = function (n, a) { return a != null ? (a >= 5 ? 4 : 3) : n >= 10 ? 2 : n >= 5 ? 1 : 0; };

  // ── 共用：隊伍、怪物、傷害、治療 ──
  var party = function () { var p = P(); if (!p) return []; return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed && !a.dead && N(a.curHp) > 0; })); };
  var isPlayer = function (x) { return !!x && x === P(); };
  var isAlly = function (x) { var p = P(); return !!(x && p && x !== p && (p.allies || []).indexOf(x) >= 0); };
  var hpOf = function (x) { return isPlayer(x) ? N(x.hp) : N(x.curHp); };
  var mhpOf = function (x) { return Math.max(1, N(x.mhp)); };
  var mpOf = function (x) { return isPlayer(x) ? N(x.mp) : N(x.curMp != null ? x.curMp : x.mp); };
  var setMp = function (x, v) { tr(); if (isPlayer(x)) x.mp = Math.max(0, Math.min(N(x.mmp), v)); else if (x.curMp != null) x.curMp = Math.max(0, Math.min(N(x.mmp), v)); };
  var heal = function (x, n) { n = Math.floor(HF(n)); if (!(n > 0) || !x) return 0; tr(); var b = hpOf(x); if (isPlayer(x)) { if (x.dead) return 0; x.hp = Math.min(x.mhp, N(x.hp) + n); return x.hp - b; } if (N(x.curHp) > 0) { x.curHp = Math.min(mhpOf(x), N(x.curHp) + n); return x.curHp - b; } return 0; };
  var shield = function (x, n, capPct) { n = HF(n); if (!(n > 0)) return; tr(); if (isPlayer(x)) { try { X().shield.add(n, Math.floor(mhpOf(x) * (capPct || 20) / 100)); } catch (e) {} } else heal(x, n * 0.5); };
  var alive = function (m) { return m && !m._dead && N(m.curHp) > 0; };
  var mobs = function () { try { return (mapState.mobs || []).filter(alive); } catch (e) { return []; } };
  var target = function () { try { var t = typeof getTarget === 'function' ? getTarget() : null; return alive(t) ? t : mobs()[0] || null; } catch (e) { return null; } };
  var others = function (m, n) { var l = mobs().filter(function (x) { return x !== m; }); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), q = l[i]; l[i] = l[j]; l[j] = q; } return l.slice(0, n); };
  var nearest = function (m) { return others(m, 1)[0] || null; };
  // 追加傷害；W.__afkRMHitCap（內部測試用，預設關）＝每隻怪每刻最多幾下，超過的累加到下一刻一次打出
  var PEND = new Set();
  var HF = function (n) { try { var T = W.TwistedSpace; return T && (T.here() || (T.gdHere && T.gdHere())) ? n * 0.5 : n; } catch (e) { return n; } };   // 11-30 Ping（隱藏規則）：扭亂時空、GD之子的期待裡詞綴效果減半
  var hit = function (m, n) { n = HF(n); var x = X(); if (!(x && n > 0 && alive(m))) return 0; tr(); var cap = W.__afkRMHitCap; if (cap > 0) { var t = tk(); if (m._rmHitT !== t) { m._rmHitT = t; m._rmHitN = 0; } if (++m._rmHitN > cap) { m._rmPend = N(m._rmPend) + n; PEND.add(m); return 0; } } return x.hitMob(m, n); };
  var flushPend = function () { if (!PEND.size) return; var x = X(); PEND.forEach(function (m) { var v = N(m._rmPend); m._rmPend = 0; if (x && v > 0 && alive(m)) x.hitMob(m, v); }); PEND.clear(); };
  var later = function (fn, ms) { var k = CURK; setTimeout(function () { var pk = CURK; CURK = k; try { fn(); } catch (e) { if (W.__afkRMErr) W.__afkRMErr.push((k || '?') + ' later ' + e.message); } CURK = pk; }, ms || 0); };
  var panel = function (a) { var v = 0; try { v = N(W.__afkPanelDmg(a)); } catch (e) {} if (!(v > 0)) { try { var d = a.d || {}; v = Math.max(N(d.meleeDmg), N(d.rangedDmg), N(d.magicDmg)) || 50; } catch (e2) { v = 50; } } return v; };
  // 12-02 巔峰 10000（afk-paragon10k，測試裝置）：遺物特效觸發機率、昇華支配、第二第三詞綴、保命冷卻
  var PGX = function (k, d) { try { var f = W.__afkRelicPg && W.__afkRelicPg[k]; return f ? N(f()) : d; } catch (e) { return d; } };
  var roll = function (c) { return Math.random() * 100 < c + PGX('proc', 0); };
  var pop = function (key, txt) { tr(); try { X().pop('rm_' + key, '', txt, '#a5f3fc'); } catch (e) {} };
  var note = function (key, h) { try { X().note('rm_' + key, '<span style="color:#a5f3fc">' + h + '</span>'); } catch (e) {} };
  // 內部測試用：W.__afkRMTrace = {} 時記錄每件遺物的機制實際做了幾次事
  var CURK = null; var tr = function () { var T0 = W.__afkRMTrace; if (T0 && CURK) T0[CURK] = (T0[CURK] || 0) + 1; };
  var HARD = { stun: 1, freeze: 1, stone: 1, sleep: 1, paralyze: 1 };
  var bossDelay = function (m) { var o = mk(m), t = tk(); if ((o.bdAt || -1e9) > t - 100) return false; o.bdAt = t; try { var a = RA(); if (a && a.status) a.status(m, 'attackDelay', 0.3, 1); else m._atkCd = N(m._atkCd) + 3; } catch (e) {} return true; };
  var stat = function (m, kind, sec) {
    if (!alive(m)) return false; tr();
    if (m.boss && HARD[kind]) return bossDelay(m);
    try { var a = RA(); if (a && a.status) return a.status(m, kind, sec, 1); } catch (e) {}
    m.st = m.st || {}; m.st[kind] = Math.max(N(m.st[kind]), Math.round(sec * 10)); return true;
  };
  var hasHard = function (m) { var s = m && m.st; return !!(s && (s.freeze > 0 || s.stun > 0 || s.stone > 0 || s.sleep > 0 || s.paralyze > 0)); };

  // ── 怪物身上的標記：易傷、AC、層數、持續傷害 ──
  var MK_ = new WeakMap();
  var mk = function (m) { var o = MK_.get(m); if (!o) { o = { vul: [], dots: [], st: {} }; MK_.set(m, o); } return o; };
  var DOTM = new Set();
  var vuln = function (m, src, p, sec) { if (!alive(m)) return; tr(); var o = mk(m), t = tk(), u = t + Math.round(sec * 10); var e = o.vul.find(function (x) { return x.src === src; }); if (e) { e.p = Math.max(e.until > t ? e.p : 0, p); e.until = Math.max(e.until, u); } else o.vul.push({ src: src, p: p, until: u }); };
  var vulnOf = function (m) { var o = MK_.get(m); if (!o || !o.vul.length) return 0; var t = tk(), s = 0; o.vul = o.vul.filter(function (x) { return x.until > t; }); o.vul.forEach(function (x) { s += x.p; }); return Math.min(60, s); };
  var acShred = function (m, n, cap) { if (!alive(m)) return; tr(); var o = mk(m); var cur = N(o.ac), nx = Math.min(cap, cur + n); if (nx > cur) { m.ac = N(m.ac) + (nx - cur); o.ac = nx; } return o.ac; };
  var dot = function (m, src, key, per, sec, maxLayers) {
    if (!alive(m) || !(per > 0)) return 0; tr(); var o = mk(m), t = tk(), u = t + Math.round(sec * 10);
    var mine = o.dots.filter(function (d) { return d.src === src && d.k === key && d.until > t; });
    if (mine.length < (maxLayers || 1)) o.dots.push({ src: src, k: key, per: per, until: u });
    else { mine.sort(function (a, b) { return a.until - b.until; }); mine[0].until = u; mine[0].per = Math.max(mine[0].per, per); }
    DOTM.add(m); return Math.min(maxLayers || 1, mine.length + 1);
  };
  var dotLayers = function (m, key, src) { var o = MK_.get(m); if (!o) return 0; var t = tk(); return o.dots.filter(function (d) { return d.k === key && d.until > t && (!src || d.src === src); }).length; };
  var dotLeft = function (m, key, src) { var o = MK_.get(m); if (!o) return 0; var t = tk(); return o.dots.filter(function (d) { return d.k === key && d.until > t && (!src || d.src === src); }).reduce(function (s, d) { return s + d.per * (d.until - t) / 10; }, 0); };
  var clearDots = function (m, key, src) { var o = MK_.get(m); if (o) o.dots = o.dots.filter(function (d) { return !(d.k === key && (!src || d.src === src)); }); };

  // ── 每人每件的狀態 ──
  var STS = new WeakMap();
  var S = function (a, key) { var m = STS.get(a); if (!m) { m = {}; STS.set(a, m); } return m[key] || (m[key] = {}); };
  var inDeath = false;
  var cd = function (o, k, sec) { if (inDeath) sec *= 1 - PGX('save', 0); var t = tk(); if ((o[k] || -1e9) > t - sec * 10) return false; o[k] = t; return true; };

  // ── 取得難度等級（倍率只乘在新機制的機率、百分比）──
  var RACEF = { '人形': ['人形', '亞人', '強盜', '黑暗妖精', '拉斯塔巴德', '黑騎士', '侏儒', '歐姆', '長老', '長者', '法師', '黑暗精靈'], '不死': ['不死', '殭屍', '巫妖', '死神', '吸血鬼'], '惡魔': ['惡魔', '思克巴'], '元素': ['元素', '不死鳥'], '野獸': ['動物', '野獸', '狼人', '蜥蜴人', '奇美拉', '邪惡蜥蜴'], '龍': ['龍', '飛龍'], '蟲蛛': ['昆蟲', '蜘蛛', '毒蠍', '螞蟻'], '魔造': ['魔法生物', '高崙', '變形怪', '眼魔', '墳墓守護者'], '巨人': ['巨人', '食人妖精', '牛人', '歐吉'], '妖怪': ['妖怪'], '異域': ['底比斯', '提卡爾', '喀瑪', '異界生物', '蛇女'], '妖魔': ['妖魔', '哥布林', '卡司特'] };
  var FAMS = Object.keys(RACEF), R2F = {}; FAMS.forEach(function (f) { RACEF[f].forEach(function (r) { R2F[r] = f; }); });
  var famOf = function (m) { return m ? (R2F[m.race] || null) : null; };
  var TMUL = {}, SRCF = {}, SRCMOB = {};
  var calcTier = function () {
    try {
      var byName = {}; Object.keys(DB.mobs).forEach(function (id) { var m = DB.mobs[id]; (byName[m.n] = byName[m.n] || []).push(m); });
      Object.keys(MOB_DROPS).forEach(function (mn) { (MOB_DROPS[mn] || []).forEach(function (e) {
        var id = e[0], d = DB.items[id]; if (!d || !d.relic || /~/.test(id)) return;
        (byName[mn] || []).forEach(function (m) {
          var cur = SRCMOB[id]; var easier = !cur || (N(cur.boss ? 1 : 0) > (m.boss ? 1 : 0)) || ((!!cur.boss === !!m.boss) && N(m.lv) < N(cur.lv));
          if (easier) SRCMOB[id] = m;
        });
      }); });
      Object.getOwnPropertyNames(DB.items).forEach(function (id) {
        var d = DB.items[id]; if (!d || !d.relic || /~/.test(id)) return;
        if (d.r126) { TMUL[id] = 1.15; return; }   /* 12-02 Ping：這批遺物強度不看來源怪等級 */
        var m = d.relicEcho && DB.mobs[d.relicSourceId] ? DB.mobs[d.relicSourceId] : SRCMOB[id], t = 1.15;
        if (d.bossRelicKey && !d.relicFill) t = 1.45;
        else if (m) t = m.boss ? (N(m.lv) >= 70 ? 1.7 : 1.55) : (N(m.lv) >= 65 ? 1.3 : N(m.lv) >= 40 ? 1.15 : 1.0);
        TMUL[id] = t; if (m) SRCF[id] = famOf(m);
      });
    } catch (e) { console.warn('[AFK-relicmech] tier', e); }
  };
  var SC = { c: 1, p: 1, h: 1, x: 1 };   // 只放大機率 c、百分比 p、治療 h、傷害倍率 x
  var scale = function (o, mul) { if (!o || mul === 1) return o; var r = {}; Object.keys(o).forEach(function (k) { var v = o[k]; r[k] = SC[k] && typeof v === 'number' ? (k === 'c' ? Math.min(100, r1(v * mul)) : k === 'x' && v <= 5 ? (v <= 1 ? v : Math.round((1 + (v - 1) * mul) * 100) / 100) : r1(v * mul)) : v;   /* 11-21：倍率型 x（×1.2、×2…）只縮放超出 1 的部分，避免縮成 ×1 */ }); return r; };

  // ════════ 一、119 件重做（數字＝T2 基準；s1～s4＝+5／+10／昇華支配／昇華支配 +5） ════════
  var M = {};
  var def = function (id, v, h) { h.v = v; M[id] = h; };
  // ---- 寵物 ----
  var petsUp = function () { try { return (typeof petsOutList === 'function' ? petsOutList() : []).filter(function (pt) { return pt && !pt._downed && N(pt.hp) > 0; }); } catch (e) { return []; } };
  var sums = function () { try { return (typeof summonV2List === 'function' ? summonV2List() : []).filter(function (s) { return s && !s._dead && N(s.hp != null ? s.hp : 1) > 0; }); } catch (e) { return []; } };
  def('relic_tamer_petarm', [{ p: 15 }, { p: 20, tn: 2 }, { p: 25, tn: 3, cut: 20 }, { p: 30, tn: 3, cut: 20, last: 50 }], {
    t: function (o) { return '寵物替隊友擋下的傷害 ' + o.p + '%' + (o.tn ? '；寵物每 20 秒嘲諷身邊 ' + o.tn + ' 隻怪' : '') + (o.cut ? '；寵物受到的傷害 −' + o.cut + '%' : '') + (o.last ? '；寵物倒下前把剩下 HP 的 ' + o.last + '% 變成全隊護盾' : ''); },
    taken: function (a, o, c) { if (!isPlayer(a) && !isAlly(a)) return c.dmg; var pt = petsUp()[0]; if (!pt) return c.dmg; var mv = c.dmg * (o.p - 10) / 100; if (mv <= 0) return c.dmg; pt.hp = Math.max(1, N(pt.hp) - mv * (1 - N(o.cut) / 100)); return c.dmg - mv; },
    tick: function (a, o, c) { if (!o.tn || !c.fight || !isPlayer(a)) return; var s = S(a, 'tamer'); if (!cd(s, 'tn', 20)) return; var pt = petsUp()[0]; if (!pt) return; mobs().slice(0, o.tn).forEach(function (m) { try { if (typeof ironGuardTaunt === 'function') ironGuardTaunt(m, pt); } catch (e) {} }); pop('tamer', '寵物嘲諷'); }
  });
  def('relic_imp_fang', [{ p: 5 }, { p: 8 }, { p: 12, mp: 1 }, { p: 15, mp: 1, ks: 1 }], {
    t: function (o) { return '寵物造成傷害的 ' + o.p + '% 回到你身上' + (o.mp ? '（HP 滿時改回 MP）' : '') + (o.ks ? '；寵物打倒怪物後 5 秒吸血 ×2' : ''); },
    comp: function (a, o, c) { if (c.src !== 'pet') return 0; var s = S(a, 'imp'), m = (s.ksUntil || 0) > tk() ? 2 : 1, v = c.v * o.p / 100 * m; if (o.mp && hpOf(a) >= mhpOf(a)) setMp(a, mpOf(a) + v * 0.2); else heal(a, v); return 0; },
    kill: function (a, o, c) { if (o.ks && c.bySrc === 'pet') S(a, 'imp').ksUntil = tk() + 50; }
  });
  def('relic_hellhound_chain', [{ c: 10, d: 0.5 }, { c: 15, d: 1 }, { c: 20, d: 1, p: 10 }, { c: 25, d: 1.5, p: 20 }], {
    t: function (o) { return '寵物命中時 ' + o.c + '% 鎖住目標 ' + o.d + ' 秒' + (o.p ? '；被鎖住的怪受到全隊傷害 +' + o.p + '%' : ''); },
    compHit: function (a, o, c) { if (c.src !== 'pet' || !roll(o.c)) return; if (stat(c.tgt, 'stun', o.d) && o.p) vuln(c.tgt, 'chain', o.p, o.d + 2); }
  });
  def('relic_shepherd_boots', [{ p: 1 }, { p: 2 }, { p: 3 }, { p: 3, rush: 200 }], {
    t: function (o) { return '場上每多一隻寵物或召喚物，全隊造成的傷害 +' + o.p + '%（最多 5 層）' + (o.rush ? '；滿 5 層時每 30 秒寵物、召喚物一起衝鋒，打全體一次' : ''); },
    team: function (a, o) { return o.p * Math.min(5, petsUp().length + sums().length); },
    tick: function (a, o, c) { if (!o.rush || !c.fight || !isPlayer(a) || petsUp().length + sums().length < 5) return; var s = S(a, 'shep'); if (!cd(s, 'r', 30)) return; var v = panel(a) * o.rush / 100; mobs().forEach(function (m) { hit(m, v); }); pop('shep', '牧群衝鋒'); }
  });
  def('relic_collie_fur', [{ c: 10, h: 50 }, { c: 15, h: 70 }, { c: 20, h: 100 }, { c: 25, h: 100, rez: 1 }], {
    t: function (o) { return '寵物攻擊時 ' + o.c + '% 治療 HP 最低的隊友（' + o.h + '% 寵物攻擊）' + (o.rez ? '；有人倒下時寵物 3 秒後把他拉起來（HP 20%，冷卻 90 秒）' : ''); },
    compHit: function (a, o, c) { if (c.src !== 'pet' || !roll(o.c)) return; var low = party().sort(function (x, y) { return hpOf(x) / mhpOf(x) - hpOf(y) / mhpOf(y); })[0]; if (low) heal(low, c.v * o.h / 100); },
    tick: function (a, o, c) { if (!o.rez || !isPlayer(a) || !petsUp().length) return; var s = S(a, 'collie'); var dn = GiranPartyView.combatAllies(a).find(function (x) { return x && x._downed; }); if (!dn) { s.downAt = 0; return; } if (!s.downAt) s.downAt = tk(); if (tk() - s.downAt >= 30 && cd(s, 'rz', 90)) { try { dn._downed = false; dn.curHp = Math.floor(mhpOf(dn) * 0.2); } catch (e) {} s.downAt = 0; pop('collie', '寵物救援'); } }
  });
  def('relic_doberman_fang', [{ p: 15 }, { p: 20 }, { p: 30 }, { p: 30, crit: 1 }], {
    t: function (o) { return '你和寵物打同一個目標時，寵物傷害 +' + o.p + '%' + (o.crit ? '；你爆擊後寵物下一擊傷害 ×1.5' : ''); },
    comp: function (a, o, c) { if (c.src !== 'pet') return 0; var s = S(a, 'dob'), add = 0; if (c.tgt === target()) add += o.p; if (s.crit) { s.crit = 0; add += 50; } return add; },
    hit: function (a, o, c) { if (o.crit && c.crit) S(a, 'dob').crit = 1; }
  });
  def('relic_cat_paw', [{ p: 20 }, { p: 30 }, { p: 40 }, { p: 50, inv: 1 }], {
    t: function (o) { return '寵物倒下時你得到護盾（寵物最大 HP ' + o.p + '%）' + (o.inv ? '；寵物站起來時 5 秒內不會倒下' : ''); },
    tick: function (a, o) { if (!isPlayer(a)) return; var s = S(a, 'paw'); s.seen = s.seen || new WeakSet(); (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (pt) { if (!pt) return; if (pt._downed && !s.seen.has(pt)) { s.seen.add(pt); shield(a, mhpOf(pt) * o.p / 100, 30); pop('paw', '肉球護符'); } if (!pt._downed && s.seen.has(pt)) { s.seen.delete(pt); if (o.inv) pt._rmInv = tk() + 50; } }); }
  });
  def('relic_fox_scarf', [{ p: 10 }, { p: 15 }, { p: 20 }, { p: 25, mat: 1 }], {
    t: function (o) { return '寵物在場時，打倒怪物的金幣 +' + o.p + '%' + (o.mat ? '；打倒怪物 1% 多拿一個那張地圖的素材' : ''); },
    gold: function (a, o) { return petsUp().length ? o.p : 0; },
    kill: function (a, o, c) { if (!o.mat || !petsUp().length || !roll(1)) return; try { var l = (MOB_DROPS[c.m.n] || []).filter(function (e) { var d = DB.items[e[0]]; return d && (d.type === 'material' || d.type === 'etc') && !d.relic; }); var e = l[Math.floor(Math.random() * l.length)]; if (e) gainItem(e[0], 1, true, true); } catch (e2) {} }
  });
  // ---- 召喚（召喚物＝核心的召喚術；臨時夥伴＝遺物自己的影子，算進召喚物傷害） ----
  var tempHit = function (a, m, n) { if (!(n > 0)) return; hit(m, n); };
  def('relic_croc_soul', [{ p: 30 }, { p: 40 }, { p: 50, wet: 1 }, { p: 70, wet: 1, x: 2 }], {
    t: function (o) { return '召喚物消失時化成水柱，周圍敵人受到它最大 HP ' + o.p + '% 的傷害' + (o.wet ? '並濕身 5 秒' : '') + (o.x ? '；每 30 秒第一次水柱 ×2' : ''); },
    tick: function (a, o) { if (!isPlayer(a)) return; var s = S(a, 'croc'); var now = sums(); s.prev = s.prev || []; s.prev.forEach(function (sm) { if (now.indexOf(sm) < 0) { var mul = o.x && cd(s, 'x', 30) ? 2 : 1, v = N(sm.mhp || sm.hp || 500) * o.p / 100 * mul; mobs().forEach(function (m) { hit(m, v); if (o.wet) wet(m, 5); }); pop('croc', '水柱'); } }); s.prev = now.slice(); }
  });
  def('relic_dream_mushroom_soul', [{ c: 10, p: 1 }, { c: 15, p: 1, jump: 1 }, { c: 20, p: 1.5, jump: 2 }, { c: 25, p: 2, jump: 2, sprout: 3 }], {
    t: function (o) { return '召喚物命中時 ' + o.c + '% 讓目標中孢子毒（每秒你傷害的 ' + o.p + '%，8 秒）' + (o.jump ? '，毒會跳到旁邊 ' + o.jump + ' 隻' : '') + (o.sprout ? '；中毒的怪倒下時長出蘑菇，20 秒內幫你打（最多 3 隻）' : ''); },
    compHit: function (a, o, c) { if (c.src !== 'summon' || !roll(o.c)) return; var per = panel(a) * o.p / 100; dot(c.tgt, a, 'spore', per, 8, 1); if (o.jump) others(c.tgt, o.jump).forEach(function (m) { dot(m, a, 'spore', per, 8, 1); }); },
    kill: function (a, o, c) { if (!o.sprout || !dotLayers(c.m, 'spore', a)) return; var s = S(a, 'mush'); s.l = (s.l || []).filter(function (x) { return x > tk(); }); if (s.l.length < o.sprout) { s.l.push(tk() + 200); pop('mush', '蘑菇長出來了'); } },
    tick: function (a, o, c) { if (!o.sprout || !c.fight) return; var s = S(a, 'mush'); var n = (s.l || []).filter(function (x) { return x > tk(); }).length; if (n && tk() % 20 === 0) { var tg = target(); if (tg) tempHit(a, tg, panel(a) * 0.2 * n); } }
  });
  def('relic_dream_flamesoul', [{ p: 2 }, { p: 3 }, { p: 4 }, { p: 5, giant: 1 }], {
    t: function (o) { return '場上每隻召喚物讓你的魔法傷害 +' + o.p + '%（最多 5 隻）' + (o.giant ? '；滿 5 隻時每 60 秒合體成火炎巨靈 10 秒（每 3 秒火風暴）' : ''); },
    dmg: function (a, o, c) { return c.kind === 'magic' ? o.p * Math.min(5, sums().length) : 0; },
    tick: function (a, o, c) { if (!o.giant || !c.fight || !isPlayer(a)) return; var s = S(a, 'flame'); if (sums().length >= 5 && cd(s, 'g', 60)) { s.until = tk() + 100; pop('flame', '火炎巨靈'); } if ((s.until || 0) > tk() && tk() % 30 === 0) mobs().forEach(function (m) { hit(m, panel(a) * 1.5); }); }
  });
  def('relic_mini_darkelf', [{ x: 1 }, { x: 1, bl: 2 }, { x: 1, bl: 3 }, { x: 1, bl: 3, hide: 1 }], {
    t: function (o) { return '召喚物對每個目標的第一擊傷害 ×2' + (o.bl ? '並致盲 ' + o.bl + ' 秒（攻擊 30% 落空）' : '') + (o.hide ? '；召喚物每 20 秒隱身 3 秒，期間傷害 ×2' : ''); },
    comp: function (a, o, c) { if (c.src !== 'summon') return 0; var m = mk(c.tgt), add = 0; if (!m.de) { m.de = 1; add += 100; if (o.bl) m.blind = tk() + o.bl * 10; } if (o.hide) { var s = S(a, 'de'); if (cd(s, 'h', 20)) s.until = tk() + 30; if ((s.until || 0) > tk()) add += 100; } return add; }
  });
  def('relic_zombie_shin', [{ c: 5, n: 2, d: 20 }, { c: 8, n: 3, d: 20 }, { c: 10, n: 4, d: 30 }, { c: 12, n: 5, d: 30, bite: 200 }], {
    t: function (o) { return '打倒的一般怪 ' + o.c + '% 復活成殭屍跟著打 ' + o.d + ' 秒（最多 ' + o.n + ' 隻）' + (o.bite ? '；殭屍倒下時咬周圍的怪' : ''); },
    kill: function (a, o, c) { if (c.m.boss || !roll(o.c)) return; var s = S(a, 'zom'); s.l = (s.l || []).filter(function (x) { return x > tk(); }); if (s.l.length < o.n) { s.l.push(tk() + o.d * 10); pop('zom', '殭屍爬起來了'); } },
    tick: function (a, o, c) { var s = S(a, 'zom'); if (!s.l || !s.l.length) return; var t = tk(), live = s.l.filter(function (x) { return x > t; }); if (o.bite && live.length < s.l.length) mobs().forEach(function (m) { hit(m, panel(a) * 0.4 * (s.l.length - live.length)); }); s.l = live; if (c.fight && live.length && t % 20 === 0) { var tg = target(); if (tg) tempHit(a, tg, panel(a) * 0.15 * live.length); } }
  });
  def('relic_beholder_gaze', [{ c: 20 }, { c: 30 }, { c: 40 }, { c: 50, gaze: 1 }], {
    t: function (o) { return '你的控制打中時，召喚物 ' + o.c + '% 在同一目標再補一次（時間延長 1 秒）' + (o.gaze ? '；每 15 秒凝視全體 1 秒石化（頭目改成短暫硬直）' : ''); },
    hit: function (a, o, c) { if (!sums().length || !hasHard(c.tgt) || !roll(o.c)) return; var s = c.tgt.st; ['stun', 'freeze', 'stone', 'paralyze'].forEach(function (k) { if (s[k] > 0) s[k] += 10; }); },
    tick: function (a, o, c) { if (!o.gaze || !c.fight || !sums().length) return; if (cd(S(a, 'gaze'), 'g', 15)) { mobs().forEach(function (m) { stat(m, 'stone', 1); }); pop('gaze', '凝視'); } }
  });
  def('relic_giantant_antenna', [{ n: 1, egg: 0 }, { n: 1, egg: 20 }, { n: 2, egg: 30 }, { n: 2, egg: 100, two: 1 }], {
    t: function (o) { return '小兵蟻：召喚物在場時每 3 秒對目標攻擊 ' + o.n + ' 次（你傷害的 15%）' + (o.egg ? '；召喚物消失時 ' + o.egg + '% 再生出 ' + (o.two ? 2 : 1) + ' 隻小兵蟻（10 秒）' : ''); },
    tick: function (a, o, c) { if (!isPlayer(a)) return; var s = S(a, 'ant'), now = sums(); s.prev = s.prev || []; if (o.egg) s.prev.forEach(function (sm) { if (now.indexOf(sm) < 0 && roll(o.egg)) { s.l = (s.l || []); s.l.push(tk() + 100); if (o.two) s.l.push(tk() + 100); } }); s.prev = now.slice(); if (!c.fight || tk() % 30) return; var tg = target(); if (!tg) return; var k = (now.length ? o.n : 0) + (s.l || []).filter(function (x) { return x > tk(); }).length; if (k) tempHit(a, tg, panel(a) * 0.15 * k); }
  });
  // ---- 治療者、魔力 ----
  var lowest = function () { return party().sort(function (x, y) { return hpOf(x) / mhpOf(x) - hpOf(y) / mhpOf(y); })[0]; };
  def('relic_doro_vitality', [{ p: 20 }, { p: 30 }, { p: 40, cap: 15 }, { p: 50, cap: 20, burst: 1 }], {
    t: function (o) { return '你的治療超過的部分 ' + o.p + '% 變成護盾' + (o.burst ? '；護盾被打破時對周圍敵人造成護盾量的傷害' : ''); },
    healOut: function (a, o, c) { if (c.over > 0) { shield(c.to, c.over * o.p / 100, o.cap || 10); if (o.burst) S(a, 'doro').sh = c.over * o.p / 100; } }
  });
  def('relic_troll_regen_ring', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 20, big: 1 }], {
    t: function (o) { return 'HP 每少 10%，每 5 秒回復最大 HP 的 ' + r1(o.p / 10) + '%' + (o.big ? '；HP 低於 20% 時 3 秒內回最大 HP 50%（冷卻 120 秒）' : ''); },
    tick: function (a, o) { var s = S(a, 'troll'), t = tk(); if (t % 50 === 0) { var miss = Math.floor((1 - hpOf(a) / mhpOf(a)) * 10); if (miss > 0) heal(a, mhpOf(a) * o.p / 1000 * miss); } if (o.big && hpOf(a) > 0 && hpOf(a) < mhpOf(a) * 0.2 && cd(s, 'b', 120)) { s.bu = t + 30; pop('troll', '再生'); } if ((s.bu || 0) > t) heal(a, mhpOf(a) * 0.5 / 30); }
  });
  def('relic_crescent_earring', [{ p: 10 }, { p: 15 }, { p: 20 }, { p: 30, cave: 30 }], {
    t: function (o) { return '你治療別人時，自己回那個量的 ' + o.p + '%' + (o.cave ? '；洞窟、地下城裡你的治療量 +30%' : ''); },
    healOut: function (a, o, c) { if (c.to !== a && c.amt > 0) heal(a, c.amt * o.p / 100); },
    healMul: function (a, o) { if (!o.cave) return 0; var k = String((typeof mapState !== 'undefined' && mapState.current) || ''); return /cave|dungeon|tower|tomb|lair|hell|abyss|洞|塔/.test(k) ? o.cave : 0; }
  });
  def('relic_kasta_hump', [{ p: 10 }, { p: 15 }, { p: 20, x: 1.2 }, { p: 20, x: 1.2, steal: 1 }], {
    t: function (o) { return '你受到的治療 ' + o.p + '% 分給 HP 最低的隊友' + (o.x ? '（分出去的量 ×' + o.x + '）' : '') + (o.steal ? '；隊友倒下時把他的增益吸到你身上' : ''); },
    healIn: function (a, o, c) { var l = party().filter(function (x) { return x !== a; }).sort(function (x, y) { return hpOf(x) / mhpOf(x) - hpOf(y) / mhpOf(y); })[0]; if (l && c.amt > 0) heal(l, c.amt * o.p / 100 * (o.x || 1)); }
  });
  def('relic_black_gale', [{ c: 10, p: 5 }, { c: 15, p: 8 }, { c: 20, p: 10 }, { c: 25, p: 10, all: 15 }], {
    t: function (o) { return '一般攻擊命中時 ' + o.c + '% 治療 HP 最低的隊友（你傷害的 ' + o.p + '%）' + (o.all ? '；每打 15 下全體治療（你傷害的 30%）' : ''); },
    hit: function (a, o, c) { if (c.kind === 'magic') return; if (roll(o.c)) { var l = lowest(); if (l) heal(l, c.v * o.p / 100); } if (o.all) { var s = S(a, 'gale'); s.n = N(s.n) + 1; if (s.n >= o.all) { s.n = 0; party().forEach(function (x) { heal(x, c.v * 0.3); }); pop('gale', '疾風治療'); } } }
  });
  def('relic_bear_vitality', [{ p: 1 }, { p: 1.5 }, { p: 2 }, { p: 3, full: 10 }], {
    t: function (o) { return '全隊每 10 秒回復你最大 HP 的 ' + o.p + '%' + (o.full ? '；你 HP 全滿時全隊受到的傷害 −10%' : ''); },
    tick: function (a, o) { if (tk() % 100 === 0) party().forEach(function (x) { heal(x, mhpOf(a) * o.p / 100); }); },
    teamCut: function (a, o) { return o.full && hpOf(a) >= mhpOf(a) ? o.full : 0; }
  });
  def('relic_bandit_token', [{ p: 1 }, { p: 1.5, c: 10 }, { p: 2, c: 15 }, { p: 2, c: 20, team: 1 }], {
    t: function (o) { return '打倒怪物回 HP ' + o.p + '%' + (o.c ? '；' + o.c + '% 搶到戰利品：' + (o.team ? '全隊' : '你') + ' 10 秒傷害 +10%' : ''); },
    kill: function (a, o) { heal(a, mhpOf(a) * o.p / 100); if (o.c && roll(o.c)) { var s = S(a, 'band'); s.until = tk() + 100; s.team = !!o.team; pop('band', '搶到了'); } },
    dmg: function (a, o) { var s = S(a, 'band'); return (s.until || 0) > tk() ? 10 : 0; },
    team: function (a, o) { var s = S(a, 'band'); return s.team && (s.until || 0) > tk() ? 10 : 0; }
  });
  def('relic_mermaid_tear', [{ p: 5 }, { p: 8 }, { p: 10 }, { p: 10, song: 15 }], {
    t: function (o) { return '你的治療也幫目標回 MP（治療量的 ' + o.p + '%）' + (o.song ? '；每 30 秒全隊回 MP 15%' : ''); },
    healOut: function (a, o, c) { if (c.amt > 0) setMp(c.to, mpOf(c.to) + c.amt * o.p / 100); },
    tick: function (a, o) { if (o.song && cd(S(a, 'mer'), 's', 30)) party().forEach(function (x) { setMp(x, mpOf(x) + N(x.mmp) * 0.15); }); }
  });
  def('relic_mana_spring_boots', [{ p: 5 }, { p: 8 }, { p: 10 }, { p: 12, free: 1 }], {
    t: function (o) { return 'MP 滿的時候每 5 秒得到護盾（最大 MP ' + o.p + '%）' + (o.free ? '；護盾被打破時回 MP 15%' : ''); },
    tick: function (a, o) { if (!isPlayer(a) || N(a.mmp) <= 0) return; if (mpOf(a) >= N(a.mmp) && tk() % 50 === 0) shield(a, N(a.mmp) * o.p / 100, 25); }
  });
  def('relic_evilchest_relic', [{ t: 30 }, { t: 20 }, { t: 15 }, { t: 15, jack: 10 }], {
    t: function (o) { return '每 ' + o.t + ' 秒開寶箱：隨機一個增益 10 秒（傷害 +10%、減傷 +10%、回 HP 5%、回 MP 5%）' + (o.jack ? '；10% 開出大獎，四種同時生效' : ''); },
    tick: function (a, o, c) { var s = S(a, 'chest'); if (!c.fight || !cd(s, 'o', o.t)) return; var all = o.jack && roll(o.jack), r = Math.floor(Math.random() * 4); s.until = tk() + 100; s.dmg = all || r === 0; s.cut = all || r === 1; if (all || r === 2) heal(a, mhpOf(a) * 0.05); if (all || r === 3) setMp(a, mpOf(a) + N(a.mmp) * 0.05); pop('chest', all ? '大獎！' : '開寶箱'); },
    dmg: function (a) { var s = S(a, 'chest'); return s.dmg && (s.until || 0) > tk() ? 10 : 0; },
    cut: function (a) { var s = S(a, 'chest'); return s.cut && (s.until || 0) > tk() ? 10 : 0; }
  });
  def('relic_paper_cloak', [{ x: 1, cd: 120 }, { x: 1.5, cd: 90 }, { x: 2, cd: 60 }, { x: 2, cd: 60, decoy: 1 }], {
    t: function (o) { return '受到致命傷時改扣 MP（每 1 MP 擋 ' + o.x + ' HP，冷卻 ' + o.cd + ' 秒）' + (o.decoy ? '；擋下後 3 秒紙人幫你吸引攻擊（受到的傷害 −50%）' : ''); },
    taken: function (a, o, c) { if (!isPlayer(a) || c.dmg < hpOf(a)) return c.dmg; var s = S(a, 'paper'); if (!cd(s, 'u', o.cd)) return c.dmg; var need = (c.dmg - hpOf(a) + 1) / o.x, mp = mpOf(a); if (mp <= 0) return c.dmg; var use = Math.min(mp, need); setMp(a, mp - use); if (o.decoy) s.decoy = tk() + 30; pop('paper', '紙替身'); return Math.max(0, c.dmg - use * o.x); },
    cut: function (a, o) { return o.decoy && (S(a, 'paper').decoy || 0) > tk() ? 50 : 0; }
  });
  def('relic_wither_amulet', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 15, low: 50 }], {
    t: function (o) { return 'MP 低於 20% 時，每 3 秒用 HP 2% 換 MP 4%；這時魔法傷害 +' + o.p + '%' + (o.low ? '；HP 低於 30% 時魔法傷害再 +50%' : ''); },
    tick: function (a, o) { if (!isPlayer(a) || N(a.mmp) <= 0 || tk() % 30) return; if (mpOf(a) < N(a.mmp) * 0.2 && hpOf(a) > mhpOf(a) * 0.1) { a.hp -= Math.floor(mhpOf(a) * 0.02); setMp(a, mpOf(a) + N(a.mmp) * 0.04); } },
    dmg: function (a, o, c) { if (c.kind !== 'magic') return 0; var add = mpOf(a) < N(a.mmp) * 0.2 ? o.p : 0; if (o.low && hpOf(a) < mhpOf(a) * 0.3) add += o.low; return add; }
  });
  def('relic_dark_manaball', [{ p: 10 }, { p: 15 }, { p: 20 }, { p: 30, blast: 1 }], {
    t: function (o) { return '被魔法打中時，那一下的 ' + o.p + '% 變成 MP' + (o.blast ? '；MP 滿時把吸收量轟回全體敵人（冷卻 20 秒）' : ''); },
    taken: function (a, o, c) { if (c.kind !== 'magic') return c.dmg; var v = c.dmg * o.p / 100, s = S(a, 'mball'); setMp(a, mpOf(a) + v); s.acc = N(s.acc) + v; if (o.blast && mpOf(a) >= N(a.mmp) && cd(s, 'b', 20)) { var bv = s.acc; s.acc = 0; mobs().forEach(function (m) { hit(m, bv); }); pop('mball', '魔力反轟'); } return c.dmg; }
  });
  def('relic_orin_ring', [{ p: 10 }, { p: 15 }, { p: 20 }, { p: 20, oath: 1 }], {
    t: function (o) { return '和第一位傭兵互相分享 ' + o.p + '% 的治療' + (o.oath ? '；其中一人倒下時另一人 10 秒傷害 ×2，並把他拉起來（HP 30%，每張地圖一次）' : ''); },
    healIn: function (a, o, c) { var p = P(), mate = isPlayer(a) ? (p.allies || [])[0] : p; if (mate && mate !== a && c.amt > 0) heal(mate, c.amt * o.p / 100); },
    tick: function (a, o) { if (!o.oath || !isPlayer(a)) return; var s = S(a, 'orin'), mate = (a.allies || [])[0], mp = String(mapState.current || ''); if (s.map !== mp) { s.map = mp; s.used = 0; } if (mate && mate._downed && !s.used) { s.used = 1; s.until = tk() + 100; try { mate._downed = false; mate.curHp = Math.floor(mhpOf(mate) * 0.3); } catch (e) {} pop('orin', '誓約'); } },
    dmg: function (a) { return (S(a, 'orin').until || 0) > tk() ? 100 : 0; }
  });
  def('relic_lizard_scale', [{ t: 60, p: 5 }, { t: 45, p: 8 }, { t: 30, p: 10 }, { t: 30, p: 10, husk: 1 }], {
    t: function (o) { return '每 ' + o.t + ' 秒蛻皮：解除異常狀態、回 MP ' + o.p + '%' + (o.husk ? '；蛻皮後 2 秒受到的傷害 −50%' : ''); },
    tick: function (a, o, c) { var s = S(a, 'liz'); if (!c.fight || !cd(s, 'm', o.t)) return; cleanse(a, 9); setMp(a, mpOf(a) + N(a.mmp) * o.p / 100); if (o.husk) s.husk = tk() + 20; pop('liz', '蛻皮'); },
    cut: function (a, o) { return o.husk && (S(a, 'liz').husk || 0) > tk() ? 50 : 0; }
  });
  def('relic_cyclops_dollsuit', [{ p: 20 }, { p: 30 }, { p: 40 }, { p: 50, skill: 1 }], {
    t: function (o) { return '魔法娃娃在身上時，你造成的傷害 +' + r1(o.p / 10) + '%、受到的傷害 −' + r1(o.p / 10) + '%' + (o.skill ? '；娃娃每 20 秒出手一次（攻擊型追擊、輔助型全隊回 HP 3%）' : ''); },
    dmg: function (a, o) { return dollOn(a) ? o.p / 10 : 0; }, cut: function (a, o) { return dollOn(a) ? o.p / 10 : 0; },
    tick: function (a, o, c) { if (!o.skill || !c.fight || !dollOn(a) || !cd(S(a, 'doll'), 's', 20)) return; var tg = target(); if (tg && roll(50)) hit(tg, panel(a) * 1.5); else party().forEach(function (x) { heal(x, mhpOf(x) * 0.03); }); pop('doll', '娃娃出手'); }
  });
  var dollOn = function (a) { try { return !!(a && a.eq && Object.keys(a.eq).some(function (k) { return /^doll/.test(k) && a.eq[k]; })); } catch (e) { return false; } };
  var cleanse = function (a, n) { var s = isPlayer(a) ? a.statuses : (a.st || a.statuses); if (!s) return 0; var k = 0; ['stun', 'freeze', 'stone', 'paralyze', 'sleep', 'slow', 'silence', 'magicseal', 'poison', 'blind', 'confuse', 'panic', 'curse'].forEach(function (x) { if (k < n && s[x] > 0) { s[x] = 0; k++; } }); return k; };

  // ---- 坦、減傷 ----
  def('relic_troll_belly', [{ th: 15, d: 2 }, { th: 15, d: 3 }, { th: 15, d: 3, hx: 1.5 }, { th: 15, d: 4, hx: 2 }], {
    t: function (o) { return '單次超過最大 HP ' + o.th + '% 的傷害，改成 ' + o.d + ' 秒內分次扣' + (o.hx ? '；分次扣的期間受到的治療 ×' + o.hx : ''); },
    taken: function (a, o, c) { if (c.dmg <= mhpOf(a) * o.th / 100) return c.dmg; var s = S(a, 'belly'); s.q = (s.q || []); s.q.push({ per: c.dmg / (o.d * 10), until: tk() + o.d * 10 }); return 0; },
    tick: function (a, o) { var s = S(a, 'belly'); if (!s.q || !s.q.length) return; var t = tk(), sum = 0; s.q = s.q.filter(function (x) { if (x.until <= t) return false; sum += x.per; return true; }); if (sum > 0) { if (isPlayer(a)) { a.hp -= Math.floor(sum); if (a.hp <= 0) { a.hp = 0; try { killPlayer(); } catch (e) {} } } else { a.curHp -= Math.floor(sum); } } },
    healMulIn: function (a, o) { var s = S(a, 'belly'); return o.hx && s.q && s.q.length ? (o.hx - 1) * 100 : 0; }
  });
  def('relic_slave_shirt', [{ k: 10, p: 20 }, { k: 10, p: 30 }, { k: 20, p: 40 }, { k: 20, p: 50, team: 15 }], {
    t: function (o) { return '每受到一次傷害 +1 層忍耐（最多 ' + o.k + ' 層），滿層下一擊追加累積受傷量的 ' + o.p + '%' + (o.team ? '；滿層時全隊 5 秒傷害 +15%' : ''); },
    taken: function (a, o, c) { var s = S(a, 'slave'); s.n = Math.min(o.k, N(s.n) + 1); s.acc = N(s.acc) + c.dmg; if (s.n >= o.k && o.team && !s.tm) { s.tm = 1; s.tu = tk() + 50; } return c.dmg; },
    hit: function (a, o, c) { var s = S(a, 'slave'); if (N(s.n) >= o.k) { var v = s.acc * o.p / 100; s.n = 0; s.acc = 0; s.tm = 0; later(function () { hit(c.tgt, v); }); pop('slave', '忍耐爆發'); } },
    team: function (a, o) { return (S(a, 'slave').tu || 0) > tk() ? N(o.team) : 0; }
  });
  def('relic_arrowfur_cloak', [{ c: 30, p: 10 }, { c: 50, p: 15 }, { c: 70, p: 20 }, { c: 100, p: 30, volley: 10 }], {
    t: function (o) { return '遠距離的怪 ' + o.c + '% 改打你；受到的遠距離傷害 −' + o.p + '%' + (o.volley ? '；每擋 10 支箭回射一輪（全體、你傷害的 100%）' : ''); },
    taken: function (a, o, c) { if (!c.mob || !c.mob.ranged) return c.dmg; var s = S(a, 'arrow'); if (o.volley) { s.n = N(s.n) + 1; if (s.n >= 10) { s.n = 0; var v = panel(a); mobs().forEach(function (m) { hit(m, v); }); pop('arrow', '回射'); } } return c.dmg * (1 - o.p / 100); },
    tick: function (a, o, c) { if (!c.fight || tk() % 20) return; mobs().forEach(function (m) { if (m.ranged && roll(o.c)) { try { ironGuardTaunt(m, a); } catch (e) {} } }); }
  });
  def('relic_ohm_heavyarmor', [{ p: 5 }, { p: 8, stun: 1 }, { p: 12, stun: 1 }, { p: 15, stun: 1, still: 20 }], {
    t: function (o) { return '受到的傷害 −' + o.p + '%' + (o.stun ? '；不會被暈眩' : '') + (o.still ? '；持續被打 5 秒以上進入不動：受到的傷害再 −20%' : ''); },
    cut: function (a, o) { var s = S(a, 'ohm'), add = o.p; if (o.still && s.since && tk() - s.since >= 50 && tk() - N(s.last) < 20) add += o.still; return add; },
    taken: function (a, o, c) { var s = S(a, 'ohm'), t = tk(); if (!s.last || t - s.last > 20) s.since = t; s.last = t; return c.dmg; },
    resist: function (a, o, k) { return !!(o.stun && k === 'stun'); }
  });
  def('relic_dragonturtle_shell', [{ d: 1, cd: 90 }, { d: 2, cd: 75 }, { d: 3, cd: 60 }, { d: 3, cd: 60, ram: 50 }], {
    t: function (o) { return 'HP 低於 30% 時縮殼：' + o.d + ' 秒不受傷害（冷卻 ' + o.cd + ' 秒）' + (o.ram ? '；縮殼結束把擋下的傷害 50% 撞回去' : ''); },
    taken: function (a, o, c) { var s = S(a, 'turtle'), t = tk(); if ((s.until || 0) > t) { s.acc = N(s.acc) + c.dmg; return 0; } if (hpOf(a) - c.dmg < mhpOf(a) * 0.3 && cd(s, 'u', o.cd)) { s.until = t + o.d * 10; s.acc = c.dmg; s.mob = c.mob; pop('turtle', '縮殼'); return 0; } return c.dmg; },
    tick: function (a, o) { var s = S(a, 'turtle'); if (o.ram && s.acc && (s.until || 0) <= tk()) { var v = s.acc * o.ram / 100; s.acc = 0; var m = alive(s.mob) ? s.mob : target(); if (m) hit(m, v); } }
  });
  def('relic_giant_clubfrag', [{ c: 10, d: 0.5 }, { c: 15, d: 1 }, { c: 20, d: 1 }, { c: 25, d: 1, wave: 10 }], {
    t: function (o) { return '格擋成功時 ' + o.c + '% 讓攻擊者暈 ' + o.d + ' 秒' + (o.wave ? '；每格擋 10 次，下一次盾擊打全體' : ''); },
    block: function (a, o, c) { var s = S(a, 'club'); s.n = N(s.n) + 1; var all = o.wave && s.n >= o.wave; if (all) s.n = 0; if (all) mobs().forEach(function (m) { stat(m, 'stun', o.d); }); else if (roll(o.c)) stat(c.mob, 'stun', o.d); }
  });
  def('relic_ogre_mawashi', [{ c: 5 }, { c: 8 }, { c: 10 }, { c: 12, p: 20 }], {
    t: function (o) { return '被近戰攻擊時 ' + o.c + '% 打斷那隻怪的下一招（延後 1.5 秒）' + (o.p ? '；被打斷的怪 3 秒受到傷害 +20%' : ''); },
    taken: function (a, o, c) { if (c.kind !== 'phys' || !c.mob || c.mob.ranged || !roll(o.c)) return c.dmg; c.mob._atkCd = N(c.mob._atkCd) + 15; if (o.p) vuln(c.mob, 'mawashi', o.p, 3); return c.dmg; }
  });
  def('relic_panda_eyes', [{ s: 5, p: 30 }, { s: 4, p: 40 }, { s: 3, p: 50 }, { s: 3, p: 50, nap: 2 }], {
    t: function (o) { return o.s + ' 秒沒被打，下一次受到的傷害 −' + o.p + '%' + (o.nap ? '；打瞌睡時每秒回 HP 2%' : ''); },
    taken: function (a, o, c) { var s = S(a, 'panda'), t = tk(), ready = t - N(s.last) >= o.s * 10; s.last = t; return ready ? c.dmg * (1 - o.p / 100) : c.dmg; },
    tick: function (a, o) { if (!o.nap || tk() % 10) return; var s = S(a, 'panda'); if (tk() - N(s.last) >= o.s * 10) heal(a, mhpOf(a) * o.nap / 100); }
  });
  def('relic_dullahan_ember', [{ s: 2 }, { s: 3 }, { s: 4 }, { s: 5, rise: 20 }], {
    t: function (o) { return '倒下後 ' + o.s + ' 秒內還能戰鬥（每張地圖一次）' + (o.rise ? '；這段時間打倒怪物就站起來（HP 20%）' : ''); },
    death: function (a, o) { var s = S(a, 'dull'), mp = String(mapState.current || ''); if (s.map === mp) return false; s.map = mp; s.until = tk() + o.s * 10; a.hp = 1; pop('dull', '餘火'); return true; },
    taken: function (a, o, c) { var s = S(a, 'dull'); if ((s.until || 0) > tk()) return 0; return c.dmg; },
    tick: function (a, o) { var s = S(a, 'dull'); if (s.until && s.until <= tk()) { s.until = 0; if (isPlayer(a) && !s.rose) { a.hp = 0; try { killPlayer(); } catch (e) {} } s.rose = 0; } },
    kill: function (a, o) { var s = S(a, 'dull'); if (o.rise && (s.until || 0) > tk()) { s.until = 0; s.rose = 1; a.hp = Math.floor(mhpOf(a) * 0.2); pop('dull', '重新站起'); } }
  });
  def('relic_yeti_foot', [{ k: 20, d: 0.5 }, { k: 15, d: 1 }, { k: 10, d: 1 }, { k: 10, d: 1.5, p: 25 }], {
    t: function (o) { return '被打一下累積 1 層寒氣，' + o.k + ' 層時凍住周圍敵人 ' + o.d + ' 秒' + (o.p ? '；凍住的怪受到傷害 +25%' : ''); },
    taken: function (a, o, c) { var s = S(a, 'yeti'); s.n = N(s.n) + 1; if (s.n >= o.k) { s.n = 0; mobs().forEach(function (m) { if (stat(m, 'freeze', o.d) && o.p) vuln(m, 'yeti', o.p, o.d + 1); }); pop('yeti', '寒氣爆發'); } return c.dmg; }
  });
  def('relic_bear_fur', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 20, share: 1 }], {
    t: function (o) { return '受到的魔法傷害 ' + o.p + '% 變成護盾' + (o.share ? '；同時給 HP 最低的隊友回復同樣的量' : ''); },
    taken: function (a, o, c) { if (c.kind !== 'magic') return c.dmg; var v = c.dmg * o.p / 100; shield(a, v, 10); if (o.share) { var l = lowest(); if (l && l !== a) heal(l, v); } return c.dmg; }
  });
  def('relic_darkspirit_shroud', [{ p: 30 }, { p: 100 }, { p: 100, er: 15 }, { p: 100, er: 30, d: 1.5 }], {
    t: function (o) { return '迴避成功後下一擊' + (o.p >= 100 ? '必定爆擊' : '爆擊率 +' + o.p + '%') + (o.er ? '；迴避後 ' + (o.d || 1) + ' 秒內受到的傷害 −' + o.er + '%' : ''); },
    evade: function (a, o) { var s = S(a, 'shroud'); s.ready = 1; s.until = tk() + (o.d || 1) * 10; },
    dmg: function (a, o, c) { var s = S(a, 'shroud'); if (s.ready && c.kind !== 'magic') { s.ready = 0; return o.p >= 100 ? 50 : o.p / 2; } return 0; },
    cut: function (a, o) { return o.er && (S(a, 'shroud').until || 0) > tk() ? o.er : 0; }
  });
  def('relic_red_wraith', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 15, back: 1 }], {
    t: function (o) { return '受到的傷害 ' + o.p + '% 由背後靈吃下，5 秒後在攻擊者身上爆開' + (o.back ? '，並回你同樣的 HP' : ''); },
    taken: function (a, o, c) { var v = c.dmg * o.p / 100, m = c.mob; if (v > 0) later(function () { if (alive(m)) hit(m, v); if (o.back) heal(a, v); }, 5000); return c.dmg - v; }
  });
  def('relic_bat_wing', [{ c: 5, p: 30 }, { c: 8, p: 40 }, { c: 10, p: 50 }, { c: 15, p: 60, team: 1 }], {
    t: function (o) { return '受擊時 ' + o.c + '% 放出蝙蝠吸攻擊者的血（你傷害的 ' + o.p + '%）' + (o.team ? '，吸的血分給全隊' : '') ; },
    taken: function (a, o, c) { if (!c.mob || !roll(o.c)) return c.dmg; var v = panel(a) * o.p / 100; hit(c.mob, v); if (o.team) party().forEach(function (x) { heal(x, v / party().length); }); else heal(a, v); return c.dmg; }
  });
  def('relic_bara_wing', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 15, ff: 10 }], {
    t: function (o) { return '攻擊你的怪 5 秒內攻擊有 ' + o.p + '% 落空' + (o.ff ? '；中鱗粉的怪 10% 打到自己人' : ''); },
    taken: function (a, o, c) { if (!c.mob) return c.dmg; var m = mk(c.mob), t = tk(); var had = (m.dust || 0) > t; m.dust = t + 50; m.dustP = o.p; if (had && o.ff && roll(o.ff)) { var nx = nearest(c.mob); if (nx) hit(nx, c.dmg); return 0; } return c.dmg; }
  });
  def('relic_frost_stone_shield', [{ p: 10 }, { p: 20 }, { p: 30 }, { p: 30, shatter: 10 }], {
    t: function (o) { return '格擋時凍住攻擊者的武器：攻擊速度 −' + o.p + '%（3 秒）' + (o.shatter ? '；被凍住的怪倒下時碎裂，周圍受到它最大 HP 10%' : ''); },
    block: function (a, o, c) { try { var r = RA(); if (r) r.status(c.mob, 'attackSlow', 3, o.p / 100); } catch (e) {} mk(c.mob).frost = tk() + 30; },
    kill: function (a, o, c) { if (!o.shatter || (mk(c.m).frost || 0) <= tk()) return; var v = N(c.m.hp) * o.shatter / 100; mobs().forEach(function (m) { hit(m, v); }); }
  });
  def('relic_dwarf_chainmail', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 20, all: 1 }], {
    t: function (o) { return '替 HP 最低的隊友承受 ' + o.p + '% 傷害' + (o.all ? '；他 HP 低於 20% 時你替他吃 100%（3 秒，冷卻 60 秒）' : ''); },
    guard: function (a, o, who, c) { if (who === a) return c.dmg; var l = lowest(); if (l !== who) return c.dmg; var s = S(a, 'dwarf'), p = o.p; if (o.all && hpOf(who) < mhpOf(who) * 0.2) { if ((s.until || 0) > tk() || cd(s, 'u', 60)) { if (!s.until || s.until < tk()) s.until = tk() + 30; p = 100; } } var mv = c.dmg * p / 100; if (isPlayer(a)) a.hp = Math.max(1, a.hp - mv); else a.curHp = Math.max(1, N(a.curHp) - mv); return c.dmg - mv; }
  });
  def('relic_metalshell_shin', [{ p: 5, k: 2 }, { p: 8, k: 3 }, { p: 10, k: 4 }, { p: 12, k: 5, x: 20 }], {
    t: function (o) { return '反彈物理傷害 ' + o.p + '%，攻擊者 AC +' + o.k + '（最多 5 層）' + (o.x ? '；疊滿的怪受到全隊物理傷害 +20%' : ''); },
    taken: function (a, o, c) { if (c.kind !== 'phys' || !c.mob) return c.dmg; hit(c.mob, c.dmg * o.p / 100); var n = acShred(c.mob, o.k, o.k * 5); if (o.x && n >= o.k * 5) vuln(c.mob, 'metal', o.x, 5); return c.dmg; }
  });
  def('relic_gatekeeper_boots', [{ s: 2, p: 10 }, { s: 3, p: 15 }, { s: 4, p: 20 }, { s: 5, p: 30, h: 0.5 }], {
    t: function (o) { return '每場戰鬥開始嘲諷全部敵人，' + o.s + ' 秒內受到的傷害 −' + o.p + '%' + (o.h ? '；這段時間每擋一下全隊回 HP 0.5%' : ''); },
    tick: function (a, o, c) { var s = S(a, 'gate'); if (!c.fight) { s.started = 0; return; } if (!s.started) { s.started = 1; s.until = tk() + o.s * 10; mobs().forEach(function (m) { try { ironGuardTaunt(m, a); } catch (e) {} }); pop('gate', '守門'); } },
    taken: function (a, o, c) { var s = S(a, 'gate'); if ((s.until || 0) > tk()) { if (o.h) party().forEach(function (x) { heal(x, mhpOf(x) * o.h / 100); }); return c.dmg * (1 - o.p / 100); } return c.dmg; }
  });
  def('relic_soldierant_carapace', [{ p: 0.5 }, { p: 1 }, { p: 1.5 }, { p: 2, half: 1 }], {
    t: function (o) { return '隊伍每多一人，你受到的傷害 −' + o.p + '%' + (o.half ? '；這部分減傷的一半分給全隊' : ''); },
    cut: function (a, o) { return o.p * Math.max(0, party().length - 1); },
    teamCut: function (a, o) { return o.half ? o.p * Math.max(0, party().length - 1) / 2 : 0; }
  });
  def('relic_heavy_belt', [{ s: 2 }, { s: 3 }, { s: 4 }, { s: 5, p: 15 }], {
    t: function (o) { return '攻擊你的頭目被鎖住，' + o.s + ' 秒內只能打你（冷卻 30 秒）' + (o.p ? '；鎖鏈期間頭目受到傷害 +15%' : ''); },
    taken: function (a, o, c) { if (!c.mob || !c.mob.boss) return c.dmg; var s = S(a, 'belt'); if (cd(s, 'l', 30)) { try { ironGuardTaunt(c.mob, a); } catch (e) {} if (o.p) vuln(c.mob, 'belt', o.p, o.s); pop('belt', '鎖鏈'); } return c.dmg; }
  });
  def('relic_ska_armguard', [{ t: 40, k: 1 }, { t: 30, k: 2 }, { t: 25, k: 3 }, { t: 20, k: 3, rock: 5 }], {
    t: function (o) { return '每 ' + o.t + ' 秒長出一層石膚，擋下一次攻擊（最多 ' + o.k + ' 層）' + (o.rock ? '；石膚破掉時碎石打全體（你最大 HP 5%）' : ''); },
    tick: function (a, o) { var s = S(a, 'ska'); if (cd(s, 'g', o.t)) s.n = Math.min(o.k, N(s.n) + 1); },
    taken: function (a, o, c) { var s = S(a, 'ska'); if (N(s.n) > 0) { s.n--; if (o.rock) mobs().forEach(function (m) { hit(m, mhpOf(a) * o.rock / 100); }); pop('ska', '石膚'); return 0; } return c.dmg; }
  });
  def('relic_teo_footprint', [{ k: 20, p: 5 }, { k: 15, p: 5 }, { k: 10, p: 8 }, { k: 10, p: 10, stun: 1 }], {
    t: function (o) { return '每被打 ' + o.k + ' 下踏地一次：全體敵人受到你最大 HP ' + o.p + '% 的傷害' + (o.stun ? '並暈 0.5 秒' : ''); },
    taken: function (a, o, c) { var s = S(a, 'teo'); s.n = N(s.n) + 1; if (s.n >= o.k) { s.n = 0; var v = mhpOf(a) * o.p / 100; mobs().forEach(function (m) { hit(m, v); if (o.stun) stat(m, 'stun', 0.5); }); pop('teo', '震地'); } return c.dmg; }
  });
  def('relic_remnant_barrier', [{ p: 10 }, { p: 20 }, { p: 30 }, { p: 40, refill: 1 }], {
    t: function (o) { return '受到傷害的 ' + o.p + '% 改扣 MP（1 MP 擋 1 HP）' + (o.refill ? '；MP 低於 20% 時回 30%（冷卻 60 秒）' : ''); },
    taken: function (a, o, c) { var mv = Math.min(mpOf(a), c.dmg * o.p / 100); if (mv > 0) setMp(a, mpOf(a) - mv); if (o.refill && N(a.mmp) > 0 && mpOf(a) < N(a.mmp) * 0.2 && cd(S(a, 'rem'), 'r', 60)) setMp(a, mpOf(a) + N(a.mmp) * 0.3); return c.dmg - mv; }
  });
  def('relic_wisp_thought', [{ p: 10 }, { p: 15 }, { p: 20 }, { p: 30, swap: 1 }], {
    t: function (o) { return '隊友倒下時，你 30 秒內造成的傷害 +' + o.p + '%' + (o.swap ? '；這段時間你倒下時改由那名隊友站起來（HP 30%）' : ''); },
    tick: function (a, o) { var s = S(a, 'wisp'), p = P(), dn = GiranPartyView.combatAllies(p).filter(function (x) { return x && x._downed; }).length; if (dn > N(s.dn)) { s.until = tk() + 300; s.who = GiranPartyView.combatAllies(p).find(function (x) { return x && x._downed; }); } s.dn = dn; },
    dmg: function (a, o) { return (S(a, 'wisp').until || 0) > tk() ? o.p : 0; },
    death: function (a, o) { var s = S(a, 'wisp'); if (!o.swap || (s.until || 0) <= tk() || !s.who || !s.who._downed) return false; s.who._downed = false; s.who.curHp = Math.floor(mhpOf(s.who) * 0.3); s.until = 0; return false; }
  });
  def('relic_ohm_hidepants', [{ p: 20 }, { p: 30 }, { p: 40 }, { p: 50, x: 2 }], {
    t: function (o) { return '中毒、流血、燃燒對你的傷害 −' + o.p + '%，減掉的量回流給來源' + (o.x ? '（×2）' : ''); },
    dotIn: function (a, o, c) { var cut = c.dmg * o.p / 100; var m = target(); if (m) hit(m, cut * (o.x || 1)); return c.dmg - cut; }
  });
  def('relic_sr_aooni_shirt', [{ p: 1 }, { p: 2 }, { p: 3 }, { p: 4, crit: 1 }], {
    t: function (o) { return 'HP 每少 10%，造成的傷害 +' + o.p + '%' + (o.crit ? '；HP 低於 20% 時傷害再 +50%' : ''); },
    dmg: function (a, o) { var miss = Math.floor((1 - hpOf(a) / mhpOf(a)) * 10), add = o.p * miss; if (o.crit && hpOf(a) < mhpOf(a) * 0.2) add += 50; return add; }
  });
  def('relic_blackmane_coat', [{ c: 5 }, { c: 8 }, { c: 12 }, { c: 15, sure: 1 }], {
    t: function (o) { return '攻擊你的怪 ' + o.c + '% 下一招落空' + (o.sure ? '；威嚇成功時全隊下一擊傷害 +30%' : ''); },
    taken: function (a, o, c) { if (!c.mob || !roll(o.c)) return c.dmg; mk(c.mob).miss = 1; if (o.sure) party().forEach(function (x) { S(x, 'mane').next = 1; }); return 0; },
    dmg: function (a, o) { var s = S(a, 'mane'); if (s.next) { s.next = 0; return 30; } return 0; }
  });
  // ---- 五屬性 ----
  var eleOfMob = function (m) { return m && (m.e || m.ele) || 'none'; };
  var wet = function (m, sec) { if (alive(m)) mk(m).wet = tk() + sec * 10; };
  var isWet = function (m) { return (mk(m).wet || 0) > tk(); };
  def('relic_earth_barrier', [{ c: 10 }, { c: 15 }, { c: 20 }, { c: 25, slow: 1 }], {
    t: function (o) { return '受到地屬性怪物攻擊時 ' + o.c + '% 生成石牆，擋下那一次' + (o.slow ? '；石牆碎掉時周圍敵人攻速變慢 3 秒' : ''); },
    taken: function (a, o, c) { if (eleOfMob(c.mob) !== 'earth' || !roll(o.c)) return c.dmg; if (o.slow) mobs().forEach(function (m) { try { RA().status(m, 'attackSlow', 3, 0.3); } catch (e) {} }); pop('eb', '石牆'); return 0; }
  });
  def('relic_water_barrier', [{ c: 10 }, { c: 20 }, { c: 30 }, { c: 30, team: 1 }], {
    t: function (o) { return '受到水屬性怪物攻擊時，那一下 ' + o.c + '% 轉成治療' + (o.team ? '；全隊受到的水屬性傷害一起轉' : ''); },
    taken: function (a, o, c) { if (eleOfMob(c.mob) !== 'water') return c.dmg; var v = c.dmg * o.c / 100; later(function () { heal(a, v); }); return c.dmg - v; },
    teamTaken: function (a, o, who, c) { if (!o.team || who === a || eleOfMob(c.mob) !== 'water') return c.dmg; var v = c.dmg * o.c / 100; later(function () { heal(who, v); }); return c.dmg - v; }
  });
  def('relic_fire_barrier', [{ c: 10 }, { c: 15 }, { c: 20 }, { c: 25, cut: 30 }], {
    t: function (o) { return '被火屬性怪物打到時 ' + o.c + '% 讓攻擊者燃燒 5 秒' + (o.cut ? '；燃燒中的怪對你的傷害 −30%' : ''); },
    taken: function (a, o, c) { if (!c.mob) return c.dmg; var m = mk(c.mob); if (o.cut && (m.burnA || 0) > tk()) c.dmg *= 0.7; if (eleOfMob(c.mob) === 'fire' && roll(o.c)) { dot(c.mob, a, 'burn', panel(a) * 0.1, 5, 1); m.burnA = tk() + 50; } return c.dmg; }
  });
  def('relic_wind_barrier', [{ c: 10 }, { c: 15 }, { c: 20 }, { c: 25, spd: 20 }], {
    t: function (o) { return '風屬性怪物的攻擊 ' + o.c + '% 被吹散（不受傷）' + (o.spd ? '；吹散時 5 秒傷害 +20%' : ''); },
    taken: function (a, o, c) { if (eleOfMob(c.mob) !== 'wind' || !roll(o.c)) return c.dmg; if (o.spd) S(a, 'wb').until = tk() + 50; pop('wb', '吹散'); return 0; },
    dmg: function (a, o) { return o.spd && (S(a, 'wb').until || 0) > tk() ? o.spd : 0; }
  });
  def('relic_azt_prism', [{ s: 4 }, { s: 6 }, { s: 8, p: 15 }, { s: 8, p: 30 }], {
    t: function (o) { return '受到某屬性怪物攻擊後 ' + o.s + ' 秒內，你對剋制那個屬性的怪傷害 +' + (o.p || 10) + '%'; },
    taken: function (a, o, c) { var e = eleOfMob(c.mob); if (e !== 'none') { var s = S(a, 'prism'); s.e = e; s.until = tk() + o.s * 10; } return c.dmg; },
    dmg: function (a, o, c) { var s = S(a, 'prism'); if ((s.until || 0) <= tk()) return 0; return eleOfMob(c.tgt) === s.e ? (o.p || 10) : 0; }
  });
  def('relic_soldier_medal', [{ p: 3 }, { p: 5 }, { p: 8 }, { p: 10, hard: 1 }], {
    t: function (o) { return '對無屬性怪造成的傷害 +' + o.p + '%、受到的傷害 −' + o.p + '%' + (o.hard ? '；打無屬性怪時無視硬皮' : ''); },
    dmg: function (a, o, c) { var add = eleOfMob(c.tgt) === 'none' ? o.p : 0; if (o.hard && add && N(c.tgt.hardSkin) > 0) add += 15; return add; },
    taken: function (a, o, c) { return eleOfMob(c.mob) === 'none' ? c.dmg * (1 - o.p / 100) : c.dmg; }
  });
  def('relic_sr_kappa_plate', [{ c: 10, p: 10 }, { c: 15, p: 15 }, { c: 20, p: 20 }, { c: 25, p: 20, arc: 1 }], {
    t: function (o) { return '命中時 ' + o.c + '% 讓目標濕身 5 秒：受到的魔法傷害 +' + o.p + '%' + (o.arc ? '；濕身的怪被魔法打中時導電給旁邊 1 隻（30%）' : ''); },
    hit: function (a, o, c) { if (roll(o.c)) wet(c.tgt, 5); if (o.arc && c.kind === 'magic' && isWet(c.tgt)) { var nx = nearest(c.tgt); if (nx) hit(nx, c.v * 0.3); } },
    dmg: function (a, o, c) { return c.kind === 'magic' && isWet(c.tgt) ? o.p : 0; }
  });
  def('relic_sr_kettle_lid', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 20, burn: 10 }], {
    t: function (o) { return '擋下火或水屬性攻擊時噴蒸氣：周圍敵人 5 秒攻擊 ' + o.p + '% 落空' + (o.burn ? '；蒸氣裡的怪每秒受到你傷害的 10%' : ''); },
    taken: function (a, o, c) { var e = eleOfMob(c.mob); if (e !== 'fire' && e !== 'water') return c.dmg; var s = S(a, 'kettle'); if (cd(s, 'st', 3)) mobs().forEach(function (m) { var k = mk(m); k.dust = tk() + 50; k.dustP = o.p; if (o.burn) dot(m, a, 'steam', panel(a) * o.burn / 100, 5, 1); }); return c.dmg; }
  });
  def('relic_sr_old_umbrella', [{ p: 5, m: 5 }, { p: 10, m: 8 }, { p: 15, m: 12 }, { p: 20, m: 15, arc: 1 }], {
    t: function (o) { return '全隊受到的火屬性傷害 −' + o.p + '%；你的魔法傷害 +' + o.m + '%' + (o.arc ? '；你的魔法打中濕身的怪會導電給旁邊 1 隻' : ''); },
    teamTaken: function (a, o, who, c) { return eleOfMob(c.mob) === 'fire' ? c.dmg * (1 - o.p / 100) : c.dmg; },
    dmg: function (a, o, c) { return c.kind === 'magic' ? o.m : 0; },
    hit: function (a, o, c) { if (o.arc && c.kind === 'magic' && isWet(c.tgt)) { var nx = nearest(c.tgt); if (nx) hit(nx, c.v * 0.3); } }
  });
  def('relic_maid_gift', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 20, shatter: 3 }], {
    t: function (o) { return '對冰凍中的怪傷害 +' + o.p + '%' + (o.shatter ? '；冰凍結束時碎裂（它最大 HP 3%，頭目 0.3%）' : ''); },
    dmg: function (a, o, c) { var f = c.tgt.st && c.tgt.st.freeze > 0; if (f && o.shatter) mk(c.tgt).iced = a; return f ? o.p : 0; },
    tick: function (a, o) { if (!o.shatter || tk() % 5) return; mobs().forEach(function (m) { var k = mk(m); if (k.iced === a && !(m.st && m.st.freeze > 0)) { k.iced = null; hit(m, N(m.hp) * (m.boss ? 0.003 : 0.03)); } }); }
  });
  def('relic_fireegg_orb', [{ t: 6, n: 1 }, { t: 4, n: 1 }, { t: 3, n: 1 }, { t: 3, n: 3 }], {
    t: function (o) { return '炎球環繞：每 ' + o.t + ' 秒燒附近 ' + o.n + ' 隻怪（你傷害的 50%）'; },
    tick: function (a, o, c) { if (!c.fight || !cd(S(a, 'orb'), 'o', o.t)) return; var tg = target(), l = [tg].concat(others(tg, o.n - 1)).filter(alive); l.forEach(function (m) { hit(m, panel(a) * 0.5); }); }
  });
  def('relic_burning_love', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 15, m: 30 }], {
    t: function (o) { return '被火屬性怪物打到時回 MP（那一下的 ' + o.p + '%）' + (o.m ? '；你的魔法傷害 +30%' : ''); },
    taken: function (a, o, c) { if (eleOfMob(c.mob) === 'fire') setMp(a, mpOf(a) + c.dmg * o.p / 100); return c.dmg; },
    dmg: function (a, o, c) { return o.m && c.kind === 'magic' ? o.m : 0; }
  });
  def('relic_deepfish_skin', [{ c: 5, d: 0.5 }, { c: 8, d: 1 }, { c: 12, d: 1 }, { c: 15, d: 1, arc: 1 }], {
    t: function (o) { return '被近戰攻擊時 ' + o.c + '% 麻痺攻擊者 ' + o.d + ' 秒' + (o.arc ? '，並導電給旁邊 1 隻' : ''); },
    taken: function (a, o, c) { if (c.kind !== 'phys' || !c.mob || c.mob.ranged || !roll(o.c)) return c.dmg; stat(c.mob, 'paralyze', o.d); if (o.arc) { var nx = nearest(c.mob); if (nx) stat(nx, 'paralyze', o.d); } return c.dmg; }
  });
  def('relic_caveman_webbing', [{ p: 5 }, { p: 8 }, { p: 12 }, { p: 15, ev: 20 }], {
    t: function (o) { return '水屬性怪多的地圖，你造成的傷害 +' + o.p + '%' + (o.ev ? '，受到的傷害 −20%' : ''); },
    waterMap: function () { var l = mobs(); return l.length && l.filter(function (m) { return eleOfMob(m) === 'water'; }).length * 2 >= l.length; },
    dmg: function (a, o) { return M.relic_caveman_webbing.waterMap() ? o.p : 0; },
    cut: function (a, o) { return o.ev && M.relic_caveman_webbing.waterMap() ? o.ev : 0; }
  });
  def('relic_thunder_crown', [{ t: 20 }, { t: 15 }, { t: 10 }, { t: 10, wet: 2 }], {
    t: function (o) { return '每 ' + o.t + ' 秒對 HP 最高的怪落雷（你傷害的 200%）' + (o.wet ? '；打到濕身的怪 ×2' : ''); },
    tick: function (a, o, c) { if (!c.fight || !cd(S(a, 'crown'), 'l', o.t)) return; var m = mobs().sort(function (x, y) { return N(y.curHp) - N(x.curHp); })[0]; if (m) { hit(m, panel(a) * 2 * (o.wet && isWet(m) ? 2 : 1)); pop('crown', '落雷'); } }
  });
  def('relic_scarab_shin', [{ s: 5, h: 10 }, { s: 4, h: 20 }, { s: 3, h: 30 }, { s: 3, h: 30, blind: 1 }], {
    t: function (o) { return '倒下時化為聖甲蟲，' + o.s + ' 秒後站起來（HP ' + o.h + '%，每張地圖一次）' + (o.blind ? '；站起來時周圍敵人 3 秒攻擊 50% 落空' : ''); },
    death: function (a, o) { var s = S(a, 'scarab'), mp = String(mapState.current || ''); if (s.map === mp) return false; s.map = mp; a.hp = 1; s.until = tk() + o.s * 10; pop('scarab', '聖甲蟲'); return true; },
    taken: function (a, o, c) { var s = S(a, 'scarab'); return (s.until || 0) > tk() ? 0 : c.dmg; },
    tick: function (a, o) { var s = S(a, 'scarab'); if (s.until && s.until <= tk()) { s.until = 0; a.hp = Math.max(1, Math.floor(mhpOf(a) * o.h / 100)); if (o.blind) mobs().forEach(function (m) { var k = mk(m); k.dust = tk() + 30; k.dustP = 50; }); } }
  });
  def('relic_seawater_shirt', [{ t: 30 }, { t: 20 }, { t: 15 }, { t: 15, sh: 1 }], {
    t: function (o) { return '每 ' + o.t + ' 秒擋下一次火屬性傷害' + (o.sh ? '，擋下的量變成護盾' : ''); },
    taken: function (a, o, c) { if (eleOfMob(c.mob) !== 'fire' || !cd(S(a, 'sea'), 'f', o.t)) return c.dmg; if (o.sh) shield(a, c.dmg, 20); return 0; }
  });
  def('relic_pirate_bandana', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 20, chest: 3 }], {
    t: function (o) { return '打倒水屬性怪的金幣 +' + o.p + '%' + (o.chest ? '；3% 撿到海賊錢袋（那隻怪金幣 ×5）' : ''); },
    kill: function (a, o, c) { if (eleOfMob(c.m) !== 'water' || !isPlayer(a)) return; var g = Math.floor((N(c.m.goldMin) + N(c.m.goldMax)) / 2 * o.p / 100); if (o.chest && roll(o.chest)) g += Math.floor((N(c.m.goldMin) + N(c.m.goldMax)) / 2 * 5); if (g > 0) a.gold = N(a.gold) + g; }
  });
  // ---- 武器 ----
  def('relic_goblin_blade', [{ k: 20, p: 100 }, { k: 15, p: 100 }, { k: 10, p: 150 }, { k: 10, p: 200, ac: 10 }], {
    t: function (o) { return '打倒怪物撿 1 片石片，' + o.k + ' 片時投出打全體（你傷害的 ' + o.p + '%）' + (o.ac ? '；打中的怪 AC +10' : ''); },
    kill: function (a, o) { var s = S(a, 'gob'); s.n = N(s.n) + 1; if (s.n >= o.k) { s.n = 0; var v = panel(a) * o.p / 100; mobs().forEach(function (m) { hit(m, v); if (o.ac) acShred(m, 10, 10); }); pop('gob', '投石'); } }
  });
  def('relic_gladiator_scimitar', [{ p: 1, k: 10 }, { p: 1, k: 20 }, { p: 2, k: 30 }, { p: 2, k: 30, crit: 5 }], {
    t: function (o) { return '只有一隻敵人時，連打同一目標每下 +' + o.p + '%（最多 ' + o.k + '%）' + (o.crit ? '；疊滿後每 5 下傷害 ×1.5' : ''); },
    dmg: function (a, o, c) { var s = S(a, 'glad'); if (mobs().length > 1) { s.n = 0; return 0; } if (s.t === c.tgt) s.n = Math.min(o.k / o.p, N(s.n) + 1); else { s.t = c.tgt; s.n = 0; } var add = s.n * o.p; if (o.crit && add >= o.k) { s.c = N(s.c) + 1; if (s.c >= o.crit) { s.c = 0; add += 50; } } return add; }
  });
  def('relic_orc_nail', [{ c: 3, d: 1 }, { c: 5, d: 2 }, { c: 8, d: 2 }, { c: 10, d: 2, gas: 1 }], {
    t: function (o) { return '命中時 ' + o.c + '% 讓目標發臭 ' + o.d + ' 秒：旁邊的怪去打它（頭目無效）' + (o.gas ? '；臭到倒下的怪爆出毒霧' : ''); },
    hit: function (a, o, c) { if (c.tgt.boss || !roll(o.c)) return; var m = mk(c.tgt); m.stink = tk() + o.d * 10; m.stinkA = a; stat(c.tgt, 'confuse', o.d); },
    tick: function (a, o) { if (tk() % 10) return; mobs().forEach(function (m) { var k = MK_.get(m); if (k && k.stinkA === a && (k.stink || 0) > tk()) others(m, 1).forEach(function (x) { hit(m, N(x.lv) * 3); }); }); },
    kill: function (a, o, c) { var k = MK_.get(c.m); if (o.gas && k && k.stinkA === a && (k.stink || 0) > tk()) mobs().forEach(function (m) { dot(m, a, 'gas', panel(a) * 0.1, 5, 1); }); }
  });
  def('relic_orc_cleaver', [{ c: 1 }, { c: 2 }, { c: 3 }, { c: 3, team: 1 }], {
    t: function (o) { return '打倒怪物 ' + o.c + '% 做出一道料理：' + (o.team ? '全隊' : '你') + ' 30 秒隨機一項 +10%（傷害、減傷、回 HP）'; },
    kill: function (a, o) { if (!roll(o.c)) return; var s = S(a, 'cook'); s.until = tk() + 300; s.k = Math.floor(Math.random() * 3); s.team = !!o.team; pop('cook', '料理完成'); },
    dmg: function (a) { var s = S(a, 'cook'); return (s.until || 0) > tk() && s.k === 0 ? 10 : 0; },
    cut: function (a) { var s = S(a, 'cook'); return (s.until || 0) > tk() && s.k === 1 ? 10 : 0; },
    team: function (a) { var s = S(a, 'cook'); return s.team && (s.until || 0) > tk() && s.k === 0 ? 10 : 0; },
    tick: function (a) { var s = S(a, 'cook'); if ((s.until || 0) > tk() && s.k === 2 && tk() % 50 === 0) (s.team ? party() : [a]).forEach(function (x) { heal(x, mhpOf(x) * 0.02); }); }
  });
  def('relic_hobgoblin_grinder', [{ k: 10 }, { k: 15 }, { k: 20 }, { k: 20, ign: 1 }], {
    t: function (o) { return '每下讓目標 AC +1（最多 ' + o.k + ' 層）' + (o.ign ? '；疊滿時 5 秒內你的物理傷害 +25%' : ''); },
    hit: function (a, o, c) { if (c.kind === 'magic') return; var n = acShred(c.tgt, 1, o.k); if (o.ign && n >= o.k) { var m = mk(c.tgt); if (!m.ground || m.ground < tk()) m.ground = tk() + 50; } },
    dmg: function (a, o, c) { var m = MK_.get(c.tgt); return o.ign && m && (m.ground || 0) > tk() && c.kind !== 'magic' ? 25 : 0; }
  });
  def('relic_orc_butcher', [{ th: 5 }, { th: 8 }, { th: 12 }, { th: 15, rush: 1 }], {
    t: function (o) { return '一般怪 HP 低於 ' + o.th + '% 時直接斬殺' + (o.rush ? '；斬殺時回 HP 5%' : ''); },
    hit: function (a, o, c) { var m = c.tgt; if (m.boss || !alive(m) || N(m.curHp) > N(m.hp) * o.th / 100) return; later(function () { if (alive(m)) { hit(m, N(m.curHp)); if (o.rush) heal(a, mhpOf(a) * 0.05); } }); }
  });
  def('relic_venom_fang', [{ k: 2 }, { k: 3 }, { k: 4 }, { k: 5, boom: 1.5 }], {
    t: function (o) { return '命中時 15% 讓目標中毒（每層每秒你傷害的 5%，8 秒，最多 ' + o.k + ' 層）' + (o.boom ? '；疊滿時引爆剩下的毒傷 ×1.5' : ''); },
    hit: function (a, o, c) { if (!roll(15 * (M.relic_venom_fang._mul || 1))) return; var n = dot(c.tgt, a, 'venom', panel(a) * 0.05, 8, o.k); if (o.boom && n >= o.k) { var left = dotLeft(c.tgt, 'venom', a); clearDots(c.tgt, 'venom', a); hit(c.tgt, left * o.boom); pop('venom', '毒爆'); } }
  });
  def('relic_parrot_beak', [{ c: 5 }, { c: 8 }, { c: 12 }, { c: 15, all: 1 }], {
    t: function (o) { return '被魔法打中時 ' + o.c + '% 用同樣的力量回敬' + (o.all ? '（打全體）' : ''); },
    taken: function (a, o, c) { if (c.kind !== 'magic' || !c.mob || !roll(o.c)) return c.dmg; var v = c.dmg; (o.all ? mobs() : [c.mob]).forEach(function (m) { later(function () { hit(m, v); }); }); pop('parrot', '模仿'); return c.dmg; }
  });
  def('relic_pirate_scimitar', [{ c: 2 }, { c: 3, buff: 1 }, { c: 4, buff: 1 }, { c: 5, buff: 1, team: 1 }], {
    t: function (o) { return '命中時 ' + o.c + '% 搶金幣（那隻怪金幣的 10%）' + (o.buff ? '，並讓' + (o.team ? '全隊' : '你') + ' 5 秒傷害 +10%' : ''); },
    hit: function (a, o, c) { if (!roll(o.c)) return; if (isPlayer(a)) a.gold = N(a.gold) + Math.floor((N(c.tgt.goldMin) + N(c.tgt.goldMax)) / 20); if (o.buff) { var s = S(a, 'pir'); s.until = tk() + 50; s.team = !!o.team; } },
    dmg: function (a) { return (S(a, 'pir').until || 0) > tk() ? 10 : 0; },
    team: function (a) { var s = S(a, 'pir'); return s.team && (s.until || 0) > tk() ? 10 : 0; }
  });
  def('relic_whirlwind_xbow', [{ c: 30, n: 1 }, { c: 40, n: 1 }, { c: 50, n: 2 }, { c: 100, n: 9, inc: 10 }], {
    t: function (o) { return o.n >= 9 ? '遠距離攻擊穿透所有怪，每穿過一隻 +10%' : '遠距離攻擊 ' + o.c + '% 穿過去打後面 ' + o.n + ' 隻（50% 傷害）'; },
    hit: function (a, o, c) { if (c.kind !== 'ranged' || !roll(o.c)) return; var l = others(c.tgt, o.n), v = c.v * 0.5; l.forEach(function (m, i) { later(function () { hit(m, v * (1 + (o.inc ? o.inc * (i + 1) / 100 : 0))); }); }); }
  });
  def('relic_modded_crossbow', [{ k: 10 }, { k: 8 }, { k: 5 }, { k: 5, all: 1 }], {
    t: function (o) { return '每 ' + o.k + ' 下換一種彈：火（燃燒）、冰（攻速變慢）、毒、爆（範圍 30%）' + (o.all ? '；每 60 秒四種同時裝填 10 秒' : ''); },
    hit: function (a, o, c) { if (c.kind === 'magic') return; var s = S(a, 'mod'); s.n = N(s.n) + 1; if (s.n % o.k === 0) s.b = (N(s.b) + 1) % 4; var all = o.all && ((s.allU || 0) > tk() || cd(s, 'all', 60) && (s.allU = tk() + 100)); var ks = all ? [0, 1, 2, 3] : [N(s.b)], m = c.tgt, v = c.v; ks.forEach(function (k) { if (k === 0) dot(m, a, 'mburn', v * 0.1, 3, 1); else if (k === 1) { try { RA().status(m, 'attackSlow', 3, 0.2); } catch (e) {} } else if (k === 2) dot(m, a, 'mpoi', v * 0.08, 5, 1); else others(m, 3).forEach(function (x) { later(function () { hit(x, v * 0.3); }); }); }); }
  });
  def('relic_handy_quiver', [{ k: 10 }, { k: 8 }, { k: 5 }, { k: 5, jump: 1 }], {
    t: function (o) { return '每 ' + o.k + ' 箭一發追蹤箭（再打一次 100%）' + (o.jump ? '，追蹤箭會再跳到第二隻' : ''); },
    hit: function (a, o, c) { if (c.kind !== 'ranged') return; var s = S(a, 'quiv'); s.n = N(s.n) + 1; if (s.n < o.k) return; s.n = 0; var v = c.v, m = c.tgt; later(function () { hit(m, v); if (o.jump) { var nx = nearest(m); if (nx) hit(nx, v); } }); }
  });
  def('relic_yuka_quiver', [{ p: 0.5, k: 10 }, { p: 1, k: 20 }, { p: 1, k: 30 }, { p: 1, k: 30, keep: 1 }], {
    t: function (o) { return '連續打同一目標，每下傷害 +' + o.p + '%（最多 ' + o.k + '%）' + (o.keep ? '；換目標時保留一半' : ''); },
    dmg: function (a, o, c) { var s = S(a, 'yuka'); if (s.t === c.tgt) s.v = Math.min(o.k, N(s.v) + o.p); else { s.t = c.tgt; s.v = o.keep ? N(s.v) / 2 : 0; } return s.v; }
  });
  def('relic_bk_lance', [{ x: 50, d: 0.5 }, { x: 100, d: 0.5 }, { x: 150, d: 1 }, { x: 200, d: 1, chain: 1 }], {
    t: function (o) { return '每場第一擊必定暈眩 ' + o.d + ' 秒，傷害 +' + o.x + '%' + (o.chain ? '；打倒目標後對下一隻再衝鋒（冷卻 5 秒）' : ''); },
    dmg: function (a, o, c) { var s = S(a, 'lance'); if (c.kind === 'magic') return 0; if (!s.used) { s.used = 1; stat(c.tgt, 'stun', o.d); pop('lance', '衝鋒'); return o.x; } return 0; },
    tick: function (a, o, c) { if (!c.fight) S(a, 'lance').used = 0; },
    kill: function (a, o) { if (o.chain && cd(S(a, 'lance'), 'c', 5)) S(a, 'lance').used = 0; }
  });
  def('relic_powder_arrow', [{ c: 5, p: 30 }, { c: 8, p: 40 }, { c: 12, p: 50 }, { c: 15, p: 50, fire: 10 }], {
    t: function (o) { return '命中時 ' + o.c + '% 爆炸，周圍受到 ' + o.p + '% 傷害' + (o.fire ? '，並燒 3 秒（每秒 10%）' : ''); },
    hit: function (a, o, c) { if (c.kind === 'magic' || !roll(o.c)) return; var v = c.v * o.p / 100, m = c.tgt; mobs().forEach(function (x) { if (x !== m) later(function () { hit(x, v); }); if (o.fire) dot(x, a, 'powder', c.v * 0.1, 3, 1); }); }
  });
  def('relic_elmore_greatsword', [{ p: 1, k: 10 }, { p: 1, k: 20 }, { p: 2, k: 30 }, { p: 2, k: 30, fall: 1 }], {
    t: function (o) { return '戰鬥每 10 秒 +' + o.p + '% 傷害（最多 ' + o.k + '%，換地圖歸零）' + (o.fall ? '；隊友倒下時直接疊滿' : ''); },
    tick: function (a, o, c) { var s = S(a, 'elm'), mp = String(mapState.current || ''); if (s.map !== mp) { s.map = mp; s.v = 0; } if (c.fight && tk() % 100 === 0) s.v = Math.min(o.k, N(s.v) + o.p); if (o.fall && GiranPartyView.combatAllies(P()).some(function (x) { return x && x._downed; })) s.v = o.k; },
    dmg: function (a) { return N(S(a, 'elm').v); }
  });
  // ---- 防具、飾品 ----
  def('relic_mushroom_cap', [{ c: 3, d: 1 }, { c: 5, d: 2 }, { c: 8, d: 2 }, { c: 10, d: 2, wake: 1 }], {
    t: function (o) { return '被打時 ' + o.c + '% 讓攻擊者睡 ' + o.d + ' 秒（頭目無效）' + (o.wake ? '；叫醒那一下傷害 ×2' : ''); },
    taken: function (a, o, c) { if (!c.mob || !roll(o.c)) return c.dmg; if (stat(c.mob, 'sleep', o.d) && o.wake) mk(c.mob).wake = 1; return c.dmg; },
    dmg: function (a, o, c) { var m = MK_.get(c.tgt); if (m && m.wake && c.tgt.st && c.tgt.st.sleep > 0) { m.wake = 0; return 100; } return 0; }
  });
  def('relic_gnomeearth_tshirt', [{ p: 5 }, { p: 10 }, { p: 15 }, { p: 15, root: 1 }], {
    t: function (o) { return '攻擊你的怪攻速 −' + o.p + '%（3 秒）' + (o.root ? '；疊 3 次定身 2 秒（頭目無效）' : ''); },
    taken: function (a, o, c) { if (!c.mob) return c.dmg; try { RA().status(c.mob, 'attackSlow', 3, o.p / 100); } catch (e) {} if (o.root) { var m = mk(c.mob); m.mud = N(m.mud) + 1; if (m.mud >= 3) { m.mud = 0; stat(c.mob, 'stun', 2); } } return c.dmg; }
  });
  def('relic_wolf_shawl', [{ p: 0.5 }, { p: 1 }, { p: 1.5 }, { p: 1.5, full: 5 }], {
    t: function (o) { return '隊伍每多一人，全隊傷害 +' + o.p + '%' + (o.full ? '；滿 8 人再 +5%' : ''); },
    team: function (a, o) { var n = party().length; return o.p * Math.max(0, n - 1) + (o.full && n >= 8 ? 5 : 0); }
  });
  def('relic_dwarf_sheet', [{ sh: 0 }, { sh: 10 }, { sh: 20 }, { sh: 20, exp: 3 }], {
    t: function (o) { return '換地圖後第一場戰鬥 HP、MP 全滿' + (o.sh ? '並有護盾（最大 HP ' + o.sh + '%）' : '') + (o.exp ? '；連續掛網 1 小時後全隊經驗 +3%' : ''); },
    tick: function (a, o, c) { var s = S(a, 'sheet'), mp = String(mapState.current || ''); if (s.map !== mp) { s.map = mp; s.done = 0; } if (c.fight && !s.done) { s.done = 1; if (isPlayer(a)) { a.hp = a.mhp; a.mp = a.mmp; } else { a.curHp = a.mhp; } if (o.sh) shield(a, mhpOf(a) * o.sh / 100, o.sh); } }
  });
  def('relic_bear_fishbone', [{ x: 1.2 }, { x: 1.3 }, { x: 1.5 }, { x: 1.5, cut: 20 }], {
    t: function (o) { return '喝治癒藥水回復 ×' + o.x + (o.cut ? '；喝藥水後 3 秒受到的傷害 −20%' : ''); },
    potion: function (a, o, c) { heal(a, c.est * (o.x - 1)); if (o.cut) S(a, 'fish').until = tk() + 30; },
    cut: function (a, o) { return o.cut && (S(a, 'fish').until || 0) > tk() ? o.cut : 0; }
  });
  def('relic_eye_crystal', [{ p: 5 }, { p: 8 }, { p: 12 }, { p: 15, team: 1 }], {
    t: function (o) { return '打剋制屬性（你的攻擊屬性剋制對方）時傷害 +' + o.p + '%' + (o.team ? '；全隊同享' : ''); },
    weak: function (a, m) { try { var r = W.AFK_RELIC_RUNTIME; var w = a && a.eq && a.eq.wpn, e = (w && typeof getWpnEle === 'function' ? getWpnEle(w, DB.items[w.id], a) : null) || 'none';   /* 11-21 修：原本讀不存在的 a.d.atkEle，永遠不觸發 */ return r && r.api && e !== 'none' && r.api.weakTo(m, e); } catch (e2) { return false; } },
    dmg: function (a, o, c) { return M.relic_eye_crystal.weak(a, c.tgt) ? o.p : 0; },
    team: function (a, o, c) { return o.team && c && c.tgt && M.relic_eye_crystal.weak(a, c.tgt) ? o.p : 0; }
  });
  def('relic_monsterhand_skin', [{ c: 2 }, { c: 3 }, { c: 4 }, { c: 5, x: 2 }], {
    t: function (o) { return '命中時 ' + o.c + '% 偷走力量：' + (o.x ? 10 : 5) + ' 秒傷害 +10%、目標傷害 −10%'; },
    hit: function (a, o, c) { if (!roll(o.c)) return; S(a, 'hand').until = tk() + (o.x ? 100 : 50); try { RA().status(c.tgt, 'directDamageDown', o.x ? 10 : 5, 0.1); } catch (e) {} },
    dmg: function (a) { return (S(a, 'hand').until || 0) > tk() ? 10 : 0; }
  });
  def('relic_croc_tshirt', [{ c: 10 }, { c: 15 }, { c: 20, ct: 100 }, { c: 30, ct: 100, team: 1 }], {
    t: function (o) { return '被控制時 ' + o.c + '% 立刻掙脫' + (o.ct ? '並反擊（你傷害的 100%）' : '') + (o.team ? '；掙脫時全隊 3 秒不受控制' : ''); },
    tick: function (a, o) { var s = a.statuses || a.st; if (!s || tk() % 3) return; if ((s.stun > 0 || s.freeze > 0 || s.stone > 0 || s.paralyze > 0 || s.sleep > 0) && roll(o.c)) { cleanse(a, 5); if (o.ct) { var tg = target(); if (tg) hit(tg, panel(a)); } if (o.team) party().forEach(function (x) { S(x, 'croc').imm = tk() + 30; }); pop('croct', '掙脫'); } },
    resist: function (a, o, k) { return HARD[k] && (S(a, 'croc').imm || 0) > tk(); }
  });
  def('relic_orcmage_cloth', [{ p: 2 }, { p: 3 }, { p: 5 }, { p: 5, x: 3 }], {
    t: function (o) { return '宴會：全隊傷害 +' + o.p + '%' + (o.x ? '；身上有增益藥水時再 +3%' : ''); },
    team: function (a, o) { var add = o.p; if (o.x) { try { var b = P().buffs || {}; if (Object.keys(b).some(function (k) { return /haste|brave|elf|wis|potion|sk_haste/.test(k) && b[k] > 0; })) add += o.x; } catch (e) {} } return add; }
  });
  def('relic_roach_shell', [{ cd: 300 }, { cd: 240 }, { cd: 180 }, { cd: 120, h: 50 }], {
    t: function (o) { return '受到致命傷時保住 1 HP（冷卻 ' + o.cd + ' 秒）' + (o.h ? '；之後 3 秒回 HP 50%' : ''); },
    death: function (a, o) { var s = S(a, 'roach'); if (!cd(s, 'u', o.cd)) return false; a.hp = 1; if (o.h) s.hu = tk() + 30; pop('roach', '打不死'); return true; },
    tick: function (a, o) { var s = S(a, 'roach'); if ((s.hu || 0) > tk()) heal(a, mhpOf(a) * 0.5 / 30); }
  });
  def('relic_ungoliant_plate', [{ c: 3 }, { c: 5 }, { c: 8 }, { c: 10, p: 15 }], {
    t: function (o) { return '攻擊你的怪 ' + o.c + '% 被黏住（攻速變慢 3 秒）' + (o.p ? '；被黏住的怪受到傷害 +15%' : ''); },
    taken: function (a, o, c) { if (!c.mob || !roll(o.c)) return c.dmg; try { RA().status(c.mob, 'attackSlow', 3, 0.3); } catch (e) {} if (o.p) vuln(c.mob, 'web', o.p, 3); return c.dmg; }
  });
  def('relic_darkremnant_boots', [{ p: 3 }, { p: 5 }, { p: 8 }, { p: 10, ult: 1 }], {
    t: function (o) { return '傭兵造成的傷害 +' + o.p + '%' + (o.ult ? '；傭兵受到的傷害 −10%' : ''); },
    allyDmg: function (a, o) { return o.p; }, allyCut: function (a, o) { return o.ult ? 10 : 0; }
  });
  def('relic_wornout_underwear', [{ k: 200, m: 5 }, { k: 150, m: 10 }, { k: 100, m: 15 }, { k: 100, m: 20, team: 1 }], {
    t: function (o) { return '這張地圖每打倒 ' + o.k + ' 隻怪 +1% 傷害（最多 ' + o.m + '%）' + (o.team ? '；疊滿時全隊同享' : ''); },
    kill: function (a, o) { var s = S(a, 'vet'), mp = String(mapState.current || ''); if (s.map !== mp) { s.map = mp; s.n = 0; } s.n = N(s.n) + 1; },
    dmg: function (a, o) { var s = S(a, 'vet'); return Math.min(o.m, Math.floor(N(s.n) / o.k)); },
    team: function (a, o) { var s = S(a, 'vet'); return o.team && Math.floor(N(s.n) / o.k) >= o.m ? o.m : 0; }
  });
  def('relic_blackmage_pants', [{ p: 3 }, { p: 5 }, { p: 8 }, { p: 10, free: 5 }], {
    t: function (o) { return '施放的魔法 MP 消耗 −' + o.p + '%' + (o.free ? '；每 5 個魔法有 1 個不耗 MP' : ''); },
    mpCost: function (a, o) { var s = S(a, 'bmp'); s.n = N(s.n) + 1; if (o.free && s.n % o.free === 0) return 100; return o.p; }
  });
  def('relic_shapeshifter_underwear', [{ p: 5 }, { p: 8 }, { p: 12 }, { p: 15, swap: 1 }], {
    t: function (o) { return '變身中造成的傷害 +' + o.p + '%、受到的傷害 −' + o.p + '%' + (o.swap ? '；變身中每 30 秒回 HP 10%' : ''); },
    poly: function (a) { return !!(a && (a.poly || a.morph || a.polyId || (a.buffs && Object.keys(a.buffs).some(function (k) { return /^poly|morph/.test(k) && a.buffs[k] > 0; })))); },
    dmg: function (a, o) { return M.relic_shapeshifter_underwear.poly(a) ? o.p : 0; }, cut: function (a, o) { return M.relic_shapeshifter_underwear.poly(a) ? o.p : 0; },
    tick: function (a, o) { if (o.swap && M.relic_shapeshifter_underwear.poly(a) && cd(S(a, 'shape'), 'h', 30)) heal(a, mhpOf(a) * 0.1); }
  });
  def('relic_charm_heart', [{ c: 1, d: 3 }, { c: 2, d: 3 }, { c: 3, d: 5 }, { c: 3, d: 5, h: 3 }], {
    t: function (o) { return '命中時 ' + o.c + '% 讓一般怪幫你打 ' + o.d + ' 秒' + (o.h ? '；被魅惑的怪倒下時全隊回 HP 3%' : ''); },
    hit: function (a, o, c) { if (c.tgt.boss || !roll(o.c)) return; var m = mk(c.tgt); m.charm = tk() + o.d * 10; m.charmA = a; stat(c.tgt, 'confuse', o.d); },
    tick: function (a, o) { if (tk() % 10) return; mobs().forEach(function (m) { var k = MK_.get(m); if (k && k.charmA === a && (k.charm || 0) > tk()) { var nx = nearest(m); if (nx) hit(nx, N(m.lv) * 5); } }); },
    kill: function (a, o, c) { var k = MK_.get(c.m); if (o.h && k && k.charmA === a && (k.charm || 0) > tk()) party().forEach(function (x) { heal(x, mhpOf(x) * 0.03); }); }
  });
  def('relic_lycan_swiftlegs', [{ p: 10 }, { p: 20 }, { p: 30 }, { p: 30, exp: 1 }], {
    t: function (o) { return '換地圖後第一場戰鬥 5 秒內傷害 +' + o.p + '%' + (o.exp ? '，這段時間打倒的怪多給一次經驗' : ''); },
    tick: function (a, o, c) { var s = S(a, 'lyc'), mp = String(mapState.current || ''); if (s.map !== mp) { s.map = mp; s.done = 0; } if (c.fight && !s.done) { s.done = 1; s.until = tk() + 50; } },
    dmg: function (a, o) { return (S(a, 'lyc').until || 0) > tk() ? o.p : 0; },
    kill: function (a, o, c) { if (o.exp && isPlayer(a) && (S(a, 'lyc').until || 0) > tk()) { try { gainExp(N(c.m.exp)); } catch (e) {} } }
  });
  def('relic_redscorpion_ring', [{ c: 5, p: 10 }, { c: 8, p: 10 }, { c: 12, p: 10 }, { c: 15, p: 10, back: 10 }], {
    t: function (o) { return '被近戰攻擊時 ' + o.c + '% 讓攻擊者中毒（每秒你傷害的 10%，5 秒）' + (o.back ? '；中毒的怪打你時回你那一下 10% HP' : ''); },
    taken: function (a, o, c) { if (!c.mob) return c.dmg; if (o.back && dotLayers(c.mob, 'scorp', a)) heal(a, c.dmg * 0.1); if (c.kind === 'phys' && !c.mob.ranged && roll(o.c)) dot(c.mob, a, 'scorp', panel(a) * o.p / 100, 5, 1); return c.dmg; }
  });
  def('relic_griffin_feather', [{ c: 20, p: 60 }, { c: 30, p: 60 }, { c: 40, p: 80 }, { c: 50, p: 100, crit: 1 }], {
    t: function (o) { return '迴避後 ' + o.c + '% 反擊（你傷害的 ' + o.p + '%）' + (o.crit ? '，反擊傷害 ×1.5' : ''); },
    evade: function (a, o, c) { if (!c.mob || !roll(o.c)) return; hit(c.mob, panel(a) * o.p / 100 * (o.crit ? 1.5 : 1)); }
  });
  def('relic_rabbit_foot', [{ c: 5 }, { c: 10 }, { c: 15 }, { c: 25, drop: 1 }], {
    t: function (o) { return '受到致命傷時 ' + o.c + '% 免死（冷卻 60 秒）' + (o.drop ? '；免死後 5 秒內打倒的怪多判定一次掉寶' : ''); },
    death: function (a, o) { var s = S(a, 'rab'); if (!roll(o.c) || !cd(s, 'u', 60)) return false; a.hp = 1; if (o.drop) s.until = tk() + 50; pop('rab', '幸運！'); return true; }
  });
  def('relic_sr_akaoni_pants', [{ t: 40, p: 5 }, { t: 30, p: 8 }, { t: 20, p: 10 }, { t: 20, p: 10, ls: 5 }], {
    t: function (o) { return '每 ' + o.t + ' 秒號令：全隊 5 秒傷害 +' + o.p + '%' + (o.ls ? '，期間打中回 HP（傷害的 5%）' : ''); },
    tick: function (a, o, c) { if (c.fight && cd(S(a, 'aka'), 'c', o.t)) { S(a, 'aka').until = tk() + 50; pop('aka', '鬼神號令'); } },
    team: function (a, o) { return (S(a, 'aka').until || 0) > tk() ? o.p : 0; },
    teamHit: function (a, o, who, c) { if (o.ls && (S(a, 'aka').until || 0) > tk()) heal(who, c.v * o.ls / 100); }
  });
  // 幼龍的爪印、長首妖怪的圍巾 → 種族獵手（龍系、妖怪系）
  var HUNTER_ITEM = { relic_drake_pawprint: '龍', relic_sr_neck_scarf: '妖怪' };
  // 補齊 3 件
  def('relic_boss_recruit', [{ p: 1, k: 5 }, { p: 1, k: 10 }, { p: 1, k: 15 }, { p: 1, k: 20, keep: 1 }], {
    t: function (o) { return '隊伍打倒的怪都算進你的連殺；每 50 連殺全隊傷害 +1%（最多 ' + o.k + '%）' + (o.keep ? '；換地圖不歸零（倒下才歸零）' : ''); },
    kill: function (a, o) { var s = S(a, 'rec'); s.n = N(s.n) + 1; },
    tick: function (a, o) { var s = S(a, 'rec'), mp = String(mapState.current || ''); if (isPlayer(a) && a.dead) s.n = 0; if (s.map !== mp) { s.map = mp; if (!o.keep) s.n = 0; } },
    team: function (a, o) { return Math.min(o.k, Math.floor(N(S(a, 'rec').n) / 50)); }
  });
  def('relic_boss_gate', [{ p: 25 }, { p: 25 }, { p: 35 }, { p: 40, x: 15 }], {
    t: function (o) { return '頭目施放魔法時自動舉盾，全隊受到那一下 −' + o.p + '%（冷卻 30 秒）' + (o.x ? '；舉盾成功時頭目 3 秒受到傷害 +15%' : ''); },
    teamTaken: function (a, o, who, c) { if (!c.mob || !c.mob.boss || c.kind !== 'magic') return c.dmg; var s = S(a, 'gate2'); if ((s.until || 0) <= tk()) { if (!cd(s, 'u', 30)) return c.dmg; s.until = tk() + 5; if (o.x) vuln(c.mob, 'gate2', o.x, 3); pop('gate2', '舉盾'); } return c.dmg * (1 - o.p / 100); }
  });
  def('relic_fill_b27', [{ p: 50 }, { p: 50 }, { p: 70 }, { p: 100, boss: 1 }], {
    t: function (o) { return '格擋後下一拳把目標打飛（延後 2 秒），撞到旁邊的怪造成 ' + o.p + '%' + (o.boss ? '；頭目也會被打斷（冷卻 20 秒）' : ''); },
    block: function (a, o) { S(a, 'fist').ready = 1; },
    hit: function (a, o, c) { var s = S(a, 'fist'); if (!s.ready || c.kind === 'magic') return; s.ready = 0; var m = c.tgt; if (!m.boss || (o.boss && cd(s, 'b', 20))) m._atkCd = N(m._atkCd) + 20; var nx = nearest(m); if (nx) hit(nx, c.v * o.p / 100); }
  });
  // 本體（+0）就有效果的（只限本次新增，避免舊遺物 +0 改變）：無

  // ════════ 二、回響遺物 ════════
  var EFAM = { fireball: 'spell', flame: 'spell', thunder: 'spell', earthquake: 'spell', vampire: 'spell', firestorm: 'spell', collapse: 'spell', stun: 'status', freeze: 'status', slow: 'status', silence: 'status', stone: 'status', broken: 'status', disease: 'status', poison: 'poison', mend: 'mend', spines: 'spines', bastion: 'spines', mirror: 'mirror', purify: 'purify', coldguard: 'purify', rebirth: 'purify', spirit: 'spirit', stormguard: 'spirit', flameguard: 'guard', emberguard: 'guard' };
  var ST_OF = { stun: 'stun', freeze: 'freeze', slow: 'slow', silence: 'silence', stone: 'stone', broken: 'attackSlow', disease: 'healReduction' };
  var ECHO = {
    spell: { v: [{ e: 30 }, { e: 40, trace: 1 }, { e: 40, trace: 1, up: 6 }, { e: 40, trace: 1, up: 6, lord: 60 }],
      t: function (o, d) { return '原本的攻擊施法觸發後 1 秒再響一次（' + o.e + '% 傷害）' + (o.trace ? '；留下 3 秒屬性痕跡（灼燒／感電／裂地／血霧）' : '') + (o.up ? '；每觸發 ' + o.up + ' 次改放一次強力版（打全體）' : '') + (o.lord ? '；每 ' + o.lord + ' 秒原主的幻影現身，對全體施放一次（你傷害的 300%）' : ''); },
      hit: function (a, o, c, d) { var rate = (d.procSkill2 && d.procSkill2.rate) || 5; if (!roll(rate)) return; var m = c.tgt, v = c.v, s = S(a, 'ec_' + d._b); later(function () { hit(m, v * o.e / 100); }, 1000); if (o.trace) { var k = d.relicEffectKey; if (/fire|flame|firestorm/.test(k)) dot(m, a, 'trace', v * 0.2, 3, 1); else if (k === 'thunder') vuln(m, 'tr_' + d._b, 20, 3); else if (/earth|collapse/.test(k)) { try { RA().status(m, 'attackSlow', 3, 0.2); } catch (e) {} } else heal(a, v * 0.1); } if (o.up) { s.n = N(s.n) + 1; if (s.n >= o.up) { s.n = 0; mobs().forEach(function (x) { later(function () { hit(x, v); }); }); pop('ecup', '強力施法'); } } if (o.lord && cd(s, 'lord', o.lord)) { var pv = panel(a) * 3; mobs().forEach(function (x) { hit(x, pv); }); pop('eclord', (DB.mobs[d.relicSourceId] || {}).n || '原主'); } } },
    status: { v: [{ p: 8 }, { p: 12, sp: 25 }, { p: 12, sp: 35, ex: 3 }, { p: 12, sp: 35, ex: 4, boss: 1 }],
      t: function (o) { return '原本的異常觸發時，目標 6 秒受到你的傷害 +' + o.p + '%' + (o.sp ? '；' + o.sp + '% 同時傳給旁邊 1 隻' : '') + (o.ex ? '；打中這個目標時 10% 追加它最大 HP ' + o.ex + '%（頭目 0.3%）' : '') + (o.boss ? '；頭目也會被短暫打斷（同一頭目 10 秒一次）' : ''); },
      hit: function (a, o, c, d) { var rate = (d.procStatusSkill && d.procStatusSkill.rate) || 3, m = c.tgt, k = ST_OF[d.relicEffectKey] || 'slow', mm = mk(m); if (roll(rate)) { vuln(m, 'es_' + d._b, o.p, 6); mm.esA = a; mm.esU = tk() + 60; if (o.sp && roll(o.sp)) { var nx = nearest(m); if (nx) stat(nx, k, 2); } if (o.boss && m.boss) bossDelay(m); } if (o.ex && mm.esA === a && (mm.esU || 0) > tk() && roll(10)) { var v = N(m.hp) * (m.boss ? 0.003 : o.ex / 100); later(function () { hit(m, v); }); } } },
    poison: { v: [{ k: 2 }, { k: 3, fog: 1 }, { k: 3, fog: 1, cor: 50 }, { k: 3, fog: 1, cor: 50, boom: 1.5 }],
      t: function (o) { return '中毒可疊 ' + o.k + ' 層（每層每秒你傷害的 4%）' + (o.fog ? '；中毒的怪倒下時炸出毒霧' : '') + (o.cor ? '；中毒的怪受到的治療 −50%、AC +10' : '') + (o.boom ? '；疊滿時引爆剩下的毒傷 ×1.5' : ''); },
      hit: function (a, o, c, d) { var rate = (d.procPoison && d.procPoison.rate) || 10; if (!roll(rate)) return; var m = c.tgt, n = dot(m, a, 'ep_' + d._b, panel(a) * 0.04, 8, o.k); if (o.cor) { try { RA().status(m, 'healReduction', 8, 0.5); } catch (e) {} acShred(m, 10, 10); } if (o.boom && n >= o.k) { var left = dotLeft(m, 'ep_' + d._b, a); clearDots(m, 'ep_' + d._b, a); hit(m, left * o.boom); } },
      kill: function (a, o, c, d) { if (o.fog && dotLayers(c.m, 'ep_' + d._b, a)) mobs().forEach(function (m) { dot(m, a, 'ep_' + d._b, panel(a) * 0.04, 8, o.k); }); } },
    mend: { v: [{ sh: 10 }, { sh: 10, cl: 1 }, { sh: 10, cl: 1, sh2: 1 }, { sh: 15, cl: 1, sh2: 1, last: 1 }],
      t: function (o) { return '原本的受傷回血觸發時，多一層護盾（最大 HP ' + o.sh + '%）' + (o.cl ? '並解除一個異常' : '') + (o.sh2 ? '；HP 最低的隊友回最大 HP 5%' : '') + (o.last ? '；HP 低於 20% 時必定觸發並 2 秒不受傷害（冷卻 90 秒）' : ''); },
      taken: function (a, o, c, d) { var s = S(a, 'em_' + d._b), cdS = N(d.onDmgHealCd) || 5, low = o.last && hpOf(a) - c.dmg < mhpOf(a) * 0.2; if (low && cd(s, 'last', 90)) { s.inv = tk() + 20; pop('emlast', '最後一口氣'); } if ((s.inv || 0) > tk()) return 0; if (!cd(s, 'u', cdS)) return c.dmg; shield(a, mhpOf(a) * o.sh / 100, o.sh); if (o.cl) cleanse(a, 1); if (o.sh2) { var l = lowest(); if (l) heal(l, mhpOf(l) * 0.05); } return c.dmg; } },
    spines: { v: [{ k: 10, p: 50 }, { k: 10, p: 50, back: 2 }, { k: 10, p: 50, back: 2, net: 1 }, { k: 10, p: 50, back: 2, net: 1, wall: 1 }],
      t: function (o) { return '被打一下累積 1 層怒刺（最多 ' + o.k + '），滿層下一擊追加累積受傷量的 ' + o.p + '%' + (o.back ? '；同時被 3 隻以上的怪圍住時受到的傷害 −15%' : '') + (o.net ? '；反傷打所有攻擊你的怪' : '') + (o.wall ? '；受到致命傷時保住 1 HP 並把那一下全部反彈（每張地圖一次）' : ''); },
      taken: function (a, o, c, d) { var s = S(a, 'esp_' + d._b); s.n = Math.min(o.k, N(s.n) + 1); s.acc = N(s.acc) + c.dmg; var dmg = c.dmg; if (o.back && mobs().length >= 3) dmg *= 0.85; if (o.net && c.mob && d.thorns) mobs().forEach(function (m) { if (m !== c.mob) hit(m, c.dmg * N(d.thorns) / 100); }); if (o.wall && dmg >= hpOf(a)) { var mp = String(mapState.current || ''); if (s.map !== mp) { s.map = mp; if (c.mob) hit(c.mob, c.dmg); return Math.max(0, hpOf(a) - 1); } } return dmg; },
      hit: function (a, o, c, d) { var s = S(a, 'esp_' + d._b); if (N(s.n) >= o.k) { var v = N(s.acc) * o.p / 100; s.n = 0; s.acc = 0; later(function () { hit(c.tgt, v); }); } } },
    mirror: { v: [{ mg: 1 }, { mg: 1, half: 1 }, { mg: 1, half: 1, clone: 8 }, { mg: 1, half: 1, clone: 8, perf: 30 }],
      t: function (o) { return '魔法傷害也能反彈' + (o.half ? '；反彈的傷害再分一半打另一隻' : '') + (o.clone ? '；反彈時 8% 召喚鏡中分身 6 秒（每秒打你傷害的 40%）' : '') + (o.perf ? '；每 30 秒第一次受到的魔法傷害完全反彈、自己不受傷' : ''); },
      taken: function (a, o, c, d) { if (c.kind !== 'magic' || !c.mob) return c.dmg; var s = S(a, 'emi_' + d._b), rv = c.dmg * N(d.dmgReflect) / 100, perf = o.perf && cd(s, 'pf', o.perf); if (perf) rv = c.dmg; hit(c.mob, rv); if (o.half) { var nx = nearest(c.mob); if (nx) hit(nx, rv / 2); } if (o.clone && roll(o.clone)) s.clone = tk() + 60; return perf ? 0 : c.dmg; },
      tick: function (a, o, c, d) { var s = S(a, 'emi_' + d._b); if ((s.clone || 0) > tk() && tk() % 10 === 0) { var tg = target(); if (tg) hit(tg, panel(a) * 0.4); } } },
    purify: { v: [{ im: 3 }, { im: 3, tr: 30 }, { im: 3, tr: 30, ally: 1 }, { im: 3, tr: 30, ally: 1, cap: 1 }],
      t: function (o, d) { var k = d.relicEffectKey; return '原本的異常回血觸發時，3 秒內不再中同一種異常' + (o.tr ? '；' + o.tr + '% 把異常轉給攻擊你的怪' : '') + (o.ally ? '；同時解除一名隊友的異常' : '') + (o.cap ? (k === 'rebirth' ? '；倒下時 5 秒後站起來（HP 30%，每張地圖一次）' : k === 'coldguard' ? '；解除時凍住目標 1 秒' : '；每解除一次全隊 10 秒傷害 +5%（最多 5 層）') : ''); },
      tick: function (a, o, c, d) { if (tk() % 3) return; var st0 = a.statuses || a.st; if (!st0) return; var got = ['stun', 'freeze', 'stone', 'paralyze', 'sleep', 'poison', 'slow', 'silence', 'magicseal'].filter(function (k) { return st0[k] > 0; }); if (!got.length) return; var s = S(a, 'epu_' + d._b); if (!cd(s, 'u', 3)) return; got.forEach(function (k) { st0[k] = 0; s['im_' + k] = tk() + o.im * 10; }); var tg = target(); if (o.tr && tg && roll(o.tr)) stat(tg, got[0] === 'magicseal' ? 'silence' : got[0], 2); if (o.ally) { var al = GiranPartyView.combatAllies(P()).find(function (x) { return x && !x._downed && x.st && ['stun', 'freeze', 'stone', 'paralyze'].some(function (k) { return x.st[k] > 0; }); }); if (al) cleanse(al, 3); } if (o.cap) { var key = d.relicEffectKey; if (key === 'coldguard' && tg) stat(tg, 'freeze', 1); if (key === 'purify') { s.pn = Math.min(5, ((s.pu || 0) > tk() ? N(s.pn) : 0) + 1); s.pu = tk() + 100; } } },
      resist: function (a, o, k, d) { var s = S(a, 'epu_' + d._b); return (s['im_' + k] || 0) > tk(); },
      team: function (a, o, c, d) { var s = S(a, 'epu_' + d._b); return o.cap && d.relicEffectKey === 'purify' && (s.pu || 0) > tk() ? 5 * N(s.pn) : 0; },
      death: function (a, o, d) { if (!o.cap || d.relicEffectKey !== 'rebirth') return false; var s = S(a, 'epu_' + d._b), mp = String(mapState.current || ''); if (s.map === mp) return false; s.map = mp; a.hp = 1; s.rise = tk() + 50; pop('reb', '重生之息'); return true; },
      taken2: function (a, o, c, d) { var s = S(a, 'epu_' + d._b); if ((s.rise || 0) > tk()) return 0; if (s.rise && s.rise <= tk()) { s.rise = 0; a.hp = Math.floor(mhpOf(a) * 0.3); } return c.dmg; } },
    spirit: { v: [{ ov: 3 }, { ov: 3, gale: 1 }, { ov: 3, gale: 1, share: 1 }, { ov: 3, gale: 1, share: 1, tide: 20 }],
      t: function (o, d) { return 'MP 滿的時候每秒累積下一次魔法傷害 +' + o.ov + '%（最多 30%）' + (o.gale ? (d.relicEffectKey === 'stormguard' ? '；被打時 10% 得到風之疾走（5 秒傷害 +15%）' : '；你的持續傷害每跳 5% 延長 1 秒') : '') + (o.share ? '；每 10 秒分給 MP 最低的隊友 5% MP' : '') + (o.tide ? '；每 20 秒回 MP 15%' : ''); },
      tick: function (a, o, c, d) { var s = S(a, 'esi_' + d._b), t = tk(); if (t % 10 === 0 && N(a.mmp) > 0 && mpOf(a) >= N(a.mmp)) s.ov = Math.min(30, N(s.ov) + o.ov); if (o.share && t % 100 === 0) { var l = party().filter(function (x) { return x !== a && N(x.mmp) > 0; }).sort(function (x, y) { return mpOf(x) / N(x.mmp) - mpOf(y) / N(y.mmp); })[0]; if (l) setMp(l, mpOf(l) + N(l.mmp) * 0.05); } if (o.tide && cd(s, 'tide', o.tide)) setMp(a, mpOf(a) + N(a.mmp) * 0.15); },
      dmg: function (a, o, c, d) { var s = S(a, 'esi_' + d._b), add = 0; if (c.kind === 'magic' && N(s.ov) > 0) { add += s.ov; s.ov = 0; } if ((s.gu || 0) > tk()) add += 15; return add; },
      taken: function (a, o, c, d) { if (o.gale && d.relicEffectKey === 'stormguard' && roll(10)) S(a, 'esi_' + d._b).gu = tk() + 50; return c.dmg; } },
    guard: { v: [{ eat: 15 }, { eat: 20, back: 15 }, { eat: 25, back: 20, fuel: 1 }, { eat: 30, back: 25, fuel: 1, avatar: 1 }],
      t: function (o, d) { var e = d._ge || 'fire', w = { fire: '火', water: '水', wind: '風', earth: '地', none: '無' }[e]; return '受到' + w + '屬性攻擊時，那一下 ' + o.eat + '% 轉成 HP' + (o.back ? '；' + o.back + '% 回敬攻擊者（燃燒／濕身／吹開／緩速／沉默）' : '') + (o.fuel ? '；每擋一次你的攻擊 +3%（最多 10 層，15 秒）' : '') + (o.avatar ? '；全隊受到的' + w + '屬性傷害 −30%' : ''); },
      taken: function (a, o, c, d) { var e = d._ge || 'fire'; if (eleOfMob(c.mob) !== e && !(c.kind === 'magic' && W.__afkTakenEle === e)) return c.dmg; var s = S(a, 'eg_' + d._b); heal(a, c.dmg * o.eat / 100); if (o.back && c.mob && roll(o.back)) { if (e === 'fire') dot(c.mob, a, 'egb', panel(a) * 0.1, 5, 1); else if (e === 'water') wet(c.mob, 5); else if (e === 'wind') c.mob._atkCd = N(c.mob._atkCd) + 10; else if (e === 'earth') { try { RA().status(c.mob, 'attackSlow', 3, 0.3); } catch (x) {} } else stat(c.mob, 'silence', 1); } if (o.fuel) { s.n = Math.min(10, ((s.u || 0) > tk() ? N(s.n) : 0) + 1); s.u = tk() + 150; } return c.dmg * (1 - o.eat / 100); },
      dmg: function (a, o, c, d) { var s = S(a, 'eg_' + d._b); return o.fuel && (s.u || 0) > tk() ? 3 * N(s.n) : 0; },
      teamTaken: function (a, o, who, c, d) { var e = d._ge || 'fire'; return o.avatar && eleOfMob(c.mob) === e ? c.dmg * 0.7 : c.dmg; } }
  };
  // 原主之仇（本體起）＋種族獵手剋星（階段越高越強）
  var HUNT = {
    '人形': { t: function (s) { return '繳械：命中 ' + [2, 3, 5, 8, 10][s] + '% 讓牠 5 秒傷害 −30%'; }, hit: function (a, s, m) { if (roll([2, 3, 5, 8, 10][s])) { try { RA().status(m, 'directDamageDown', 5, 0.3); } catch (e) {} } } },
    '不死': { t: function (s) { return '淨化：被你打中後 ' + [2, 3, 5, 8, 10][s] + ' 秒受到的治療 −100%'; }, hit: function (a, s, m) { try { RA().status(m, 'healReduction', [2, 3, 5, 8, 10][s], 1); } catch (e) {} } },
    '惡魔': { t: function (s) { return '封印：命中 ' + [2, 3, 5, 8, 10][s] + '% 打斷牠的魔法'; }, hit: function (a, s, m) { if (roll([2, 3, 5, 8, 10][s])) stat(m, 'silence', 2); } },
    '元素': { t: function (s) { return '瓦解：命中 ' + [3, 5, 8, 12, 15][s] + '% 讓牠 5 秒受到的傷害 +20%'; }, hit: function (a, s, m) { if (roll([3, 5, 8, 12, 15][s])) vuln(m, 'hunt_ele', 20, 5); } },
    '野獸': { t: function (s) { return '馴服：一般怪 HP 低於 20% 時 ' + [1, 1, 2, 3, 5][s] + '% 被你馴服（直接倒下）'; }, hit: function (a, s, m) { if (!m.boss && N(m.curHp) < N(m.hp) * 0.2 && roll([1, 1, 2, 3, 5][s])) later(function () { if (alive(m)) hit(m, N(m.curHp)); }); } },
    '龍': { t: function (s) { return '屠龍：對龍系頭目傷害再 +' + [2, 3, 5, 8, 10][s] + '%'; }, dmg: function (a, s, m) { return m.boss ? [2, 3, 5, 8, 10][s] : 0; } },
    '蟲蛛': { t: function (s) { return '殺蟲：你對牠的持續傷害 ×' + [1.1, 1.2, 1.4, 1.6, 2][s]; }, dotX: function (a, s) { return [1.1, 1.2, 1.4, 1.6, 2][s]; } },
    '魔造': { t: function (s) { return '拆解：打牠時傷害再 +' + [3, 5, 8, 12, 15][s] + '%（無視硬皮）'; }, dmg: function (a, s, m) { return [3, 5, 8, 12, 15][s]; } },
    '巨人': { t: function (s) { return '撼動：依牠的體型傷害最多 +' + [5, 5, 10, 15, 20][s] + '%'; }, dmg: function (a, s, m) { return Math.min([5, 5, 10, 15, 20][s], N(m.hp) / 2000); } },
    '妖怪': { t: function (s) { return '除妖：不會被牠混亂、魅惑；對牠傷害再 +' + [2, 3, 5, 8, 10][s] + '%'; }, dmg: function (a, s) { return [2, 3, 5, 8, 10][s]; } },
    '異域': { t: function (s) { return '解咒：牠造成的傷害 −' + [5, 10, 15, 20, 25][s] + '%'; }, cut: function (a, s) { return [5, 10, 15, 20, 25][s]; } },
    '妖魔': { t: function (s) { return '威壓：一般怪 HP 低於 25% 時 ' + [3, 5, 10, 20, 30][s] + '% 嚇跑（直接倒下）'; }, hit: function (a, s, m) { if (!m.boss && N(m.curHp) < N(m.hp) * 0.25 && roll([3, 5, 10, 20, 30][s])) later(function () { if (alive(m)) hit(m, N(m.curHp)); }); } }
  };
  // 五屬性系列：role × ele，idx 0＝+10、1＝昇華 +5
  var ELEX = {
    atk: { fire: function (a, o, c) { if (roll(o[0])) dot(c.tgt, a, 'xburn', c.v * o[1] / 100, 5, 1); }, water: function (a, o, c) { if (roll(o[0])) wet(c.tgt, 5); }, wind: function (a, o, c) { if (roll(o[0])) { var v = c.v * o[1] / 100; later(function () { hit(c.tgt, v); }); } }, earth: function (a, o, c) { if (roll(o[0])) acShred(c.tgt, o[1], o[1]); }, none: function (a, o, c) { if (roll(o[0])) { var v = c.v * o[1] / 100; later(function () { hit(c.tgt, v); }); } } },
    atkV: { fire: [[8, 10], [15, 15]], water: [[8, 15], [15, 25]], wind: [[8, 40], [15, 60]], earth: [[8, 5], [15, 10]], none: [[8, 30], [15, 50]] },
    grdV: { fire: [[10], [20]], water: [[3], [6]], wind: [[10], [20]], earth: [[20, 8], [12, 15]], none: [[10], [20]] },
    auraV: { fire: [3, 6], water: [1, 2], wind: [3, 6], earth: [3, 6], none: [5, 10] },
    petV: { fire: [15, 30], water: [2, 4], wind: [15, 30], earth: [15, 30], none: [10, 20] },
    sumV: { fire: [30, 60], water: [1, 2], wind: [30, 30], earth: [20, 40], none: [10, 20] },
    healV: { fire: [10, 20], water: [5, 10], wind: [10, 20], earth: [5, 10], none: [10, 20] }
  };
  var EW = { fire: '火', water: '水', wind: '風', earth: '地', none: '無' };
  var eleText = function (role, e, i) {
    var v;
    if (role === 'atk') { v = ELEX.atkV[e][i]; return { fire: '命中 ' + v[0] + '% 燃燒 5 秒（每秒 ' + v[1] + '%）', water: '命中 ' + v[0] + '% 濕身 5 秒', wind: '命中 ' + v[0] + '% 追加風刃（' + v[1] + '%）', earth: '命中 ' + v[0] + '% 讓目標 AC +' + v[1], none: '命中 ' + v[0] + '% 追加虛擊（' + v[1] + '%）' }[e]; }
    if (role === 'grd') { v = ELEX.grdV[e][i]; return { fire: '被近戰打到 ' + v[0] + '% 讓攻擊者燃燒', water: '受到傷害的 ' + v[0] + '% 轉成治療', wind: v[0] + '% 完全閃開一下', earth: '每 ' + v[0] + ' 秒得到最大 HP ' + v[1] + '% 的護盾', none: '受到的屬性傷害 −' + v[0] + '%' }[e]; }
    if (role === 'aura') { v = ELEX.auraV[e][i]; return { fire: '全隊傷害 +' + v + '%', water: '全隊每 5 秒回 HP ' + v + '%', wind: '全隊傷害 +' + v + '%（順風）', earth: '全隊受到的傷害 −' + v + '%', none: '全體敵人魔法傷害 −' + v + '%' }[e]; }
    if (role === 'pet') { v = ELEX.petV[e][i]; return { fire: '寵物傷害 +' + v + '%（附加火焰）', water: '寵物造成傷害的 ' + (v / 2) + '% 回你 MP', wind: '寵物傷害 +' + v + '%（風狼）', earth: '寵物替你擋下 ' + (v / 3) + '% 傷害', none: '寵物傷害 +' + v + '%（影獸）' }[e]; }
    if (role === 'sum') { v = ELEX.sumV[e][i]; return { fire: '召喚物消失時爆炸（它最大 HP ' + v + '%）', water: '召喚物在場時每 5 秒回 MP ' + v + '%', wind: '召喚物傷害 +' + v + '%（旋風）', earth: '召喚物在場時你受到的傷害 −' + (v / 4) + '%', none: '召喚物傷害 +' + v + '%（虛影）' }[e]; }
    v = ELEX.healV[e][i]; return { fire: '你治療時 ' + v + '% 同時燒周圍敵人', water: '你的治療量 +' + v + '%', wind: '你的治療 ' + v + '% 跳到第二個隊友', earth: '被你治療的人 5 秒受到的傷害 −' + v + '%', none: '你的治療 ' + v + '% 同時給 3 秒不中異常' }[e];
  };
  var ACCI = null;
  var accIdx = function (b) { if (!ACCI) { ACCI = {}; try { (W.__afkEchoRelic.KEYS || []).filter(function (k) { return DB.items[k] && DB.items[k].type === 'acc'; }).forEach(function (k, i) { ACCI[k] = i; }); } catch (e) {} } return N(ACCI[b]); };
  var ROLE_OF = function (d, idx) { if (d.type === 'wpn') return (d.relicEffectKey === 'vampire' || d.relicEffectKey === 'mend') ? 'heal' : 'atk'; if (d.type === 'arm') return (d.relicEffectKey === 'purify' || d.relicEffectKey === 'rebirth') ? 'heal' : 'grd'; return ['aura', 'pet', 'sum'][idx % 3]; };

  // ════════ 三、種族獵手詞綴、同系共鳴 ════════
  var hashS = function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
  var hunterAffix = function (base, fx) { if (!fx) return null; var h = hashS(base + '|' + fx); return h % 5 === 0 ? FAMS[Math.floor(h / 5) % FAMS.length] : null; };

  // ════════ 四、原作者設計表 26 件：昇華支配 +5 的新行為 ════════
  var CAT = {};
  var cat = function (name, h) { CAT[name] = h; };
  cat('來自陰影的刺劍', { t: '打倒帶流血的怪時，牠身上你造成的流血轉到另一隻怪', kill: function (a, c) { try { var r = RA(); var nx = nearest(c.m); if (r && nx && r.dotLayers(c.m, 'bleed') > 0) r.transferDots(c.m, nx, { owner: a, kinds: ['bleed'] }); } catch (e) {} } });
  cat('刺針', { t: '蛛絲：同一目標每次命中 +1 層（最多 10），每層受到你的傷害 +4%', dmg: function (a, c) { var s = S(a, 'cat_sp'); if (s.t === c.tgt) s.n = Math.min(10, N(s.n) + 1); else { s.t = c.tgt; s.n = 0; } return 4 * s.n; } });
  cat('殺人蜂的尾刺', { t: '近戰命中時 30% 立刻再次加速', hit: function (a, c) { if (c.kind === 'melee' && roll(30)) { try { if (a.buffs) a.buffs.sk_haste = Math.max(N(a.buffs.sk_haste), 30); } catch (e) {} } } });
  cat('艾庫卡伊拉的毒牙', { asc: 1, t: '又中毒又出血的目標，你對牠傷害 +30%；中毒的怪倒下時毒傳給周圍 2 隻', dmg: function (a, c) { try { var r = RA(); return r && r.hasStatus(c.tgt, 'poison') && r.hasStatus(c.tgt, 'bleed') ? 30 : 0; } catch (e) { return 0; } }, kill: function (a, c, s) { if (s < 4) return; try { var r = RA(); if (r && r.hasStatus(c.m, 'poison')) others(c.m, 2).forEach(function (m) { r.status(m, 'poison', 8, 1); }); } catch (e) {} } });
  cat('變種蛇女的詭異鱗片', { t: '麻痺中的怪受到全隊傷害 +15%', hit: function (a, c) { if (c.tgt.st && c.tgt.st.paralyze > 0) vuln(c.tgt, 'cat_snake', 15, 2); } });
  cat('鯊魚的千刃牙', { t: '水屬性攻擊讓目標濕身（受到的魔法傷害 +25%），對濕身的目標傷害 +30%', hit: function (a, c) { wet(c.tgt, 5); }, dmg: function (a, c) { return isWet(c.tgt) ? (c.kind === 'magic' ? 25 : 0) + 30 : 0; } });
  cat('兇殘惡鬼的毒牙', { t: '受到近戰攻擊時反擊全體敵人（每隻你傷害的 50%，冷卻 3 秒）', taken: function (a, c) { if (c.kind === 'phys' && cd(S(a, 'cat_gh'), 'c', 3)) { var v = panel(a) * 0.5; mobs().forEach(function (m) { hit(m, v); }); } return c.dmg; } });
  cat('大地碎裂劍', { t: '命中時 15% 讓目標石化 1 秒（頭目改成短暫硬直）', hit: function (a, c) { if (roll(15)) stat(c.tgt, 'stone', 1); } });
  cat('灰燼戰士的火焰長劍', { t: '每 10 次命中，下一擊追加一次烈炎（你傷害的 200%）', hit: function (a, c) { var s = S(a, 'cat_ash'); s.n = N(s.n) + 1; if (s.n >= 10) { s.n = 0; var v = c.v * 2; later(function () { hit(c.tgt, v); }); } } });
  cat('復仇者的十字弩弓', { t: '身上有出血也有中毒的目標，你對牠傷害 +25%', dmg: function (a, c) { try { var r = RA(); return r && r.hasStatus(c.tgt, 'poison') && r.hasStatus(c.tgt, 'bleed') ? 25 : 0; } catch (e) { return 0; } } });
  cat('冰原十字鎬', { t: '打中冰凍中的怪會碎裂：牠最大 HP 3%（頭目 0.3%）', hit: function (a, c) { if (c.tgt.st && c.tgt.st.freeze > 0 && cd(S(a, 'cat_ice'), 'c', 1)) { var v = N(c.tgt.hp) * (c.tgt.boss ? 0.003 : 0.03); later(function () { hit(c.tgt, v); }); } } });
  cat('強韌的大腿骨', { t: '擋下致死攻擊後 5 秒，對不死系傷害 ×2', death: function (a) { S(a, 'cat_bone').until = tk() + 50; return false; }, dmg: function (a, c) { return (S(a, 'cat_bone').until || 0) > tk() && famOf(c.tgt) === '不死' ? 100 : 0; } });
  cat('業火鍛造鎚', { t: '把硬皮打到 0 的怪熔甲 10 秒：全隊對牠的傷害 +20%', hit: function (a, c) { if (N(c.tgt.hardSkin) <= 0 && c.tgt._hardSkinMax > 0) vuln(c.tgt, 'cat_melt', 20, 10); } });
  cat('牛頭人的流星鎚', { t: '同一隻怪被打 10 次後暈 3 秒（頭目改成短暫硬直）', hit: function (a, c) { var m = mk(c.tgt); m.minot = N(m.minot) + 1; if (m.minot >= 10) { m.minot = 0; stat(c.tgt, 'stun', 3); } } });
  cat('阿茲特獻祭亡靈', { t: '打倒的一般怪化為亡靈替你打 10 秒（最多 3 隻，你傷害的 30%）', kill: function (a, c) { if (c.m.boss) return; var s = S(a, 'cat_azt'); s.l = (s.l || []).filter(function (x) { return x > tk(); }); if (s.l.length < 3) s.l.push(tk() + 100); }, tick: function (a, c) { var s = S(a, 'cat_azt'); var n = (s.l || []).filter(function (x) { return x > tk(); }).length; if (n && c.fight && tk() % 10 === 0) { var tg = target(); if (tg) hit(tg, panel(a) * 0.3 * n); } } });
  cat('傑克的彈弓', { t: '對巨人系與 HP 很高的怪，遠距離傷害 +30%', dmg: function (a, c) { return c.kind === 'ranged' && (famOf(c.tgt) === '巨人' || N(c.tgt.hp) > 50000) ? 30 : 0; } });
  cat('地精靈王的抗拒', { t: '受到攻擊時 10% 讓攻擊者石化 0.5 秒；地精靈王在場時受到的傷害 −15%', taken: function (a, c) { if (c.mob && roll(10)) stat(c.mob, 'stone', 0.5); return c.dmg * (sums().length ? 0.85 : 1); } });
  cat('屍毒之針', { t: '麻痺中的怪，你對牠的遠距離傷害 +40%', dmg: function (a, c) { return c.kind === 'ranged' && c.tgt.st && c.tgt.st.paralyze > 0 ? 40 : 0; } });
  cat('水靈的琴弦', { t: '命中時 20% 讓目標濕身 5 秒；對濕身的目標傷害 +25%', hit: function (a, c) { if (roll(20)) wet(c.tgt, 5); }, dmg: function (a, c) { return isWet(c.tgt) ? 25 : 0; } });
  cat('灼熱蜥蜴長舌', { t: '命中時 10% 把灼燒傳給周圍 2 隻', hit: function (a, c) { if (!roll(10)) return; others(c.tgt, 2).forEach(function (m) { dot(m, a, 'cat_tongue', c.v * 0.2, 5, 1); }); } });
  cat('嗜血騎士的雙刀', { t: '打倒怪物時 10 秒傷害 +10%（可疊 3 層）', kill: function (a) { var s = S(a, 'cat_bk'); s.n = Math.min(3, ((s.u || 0) > tk() ? N(s.n) : 0) + 1); s.u = tk() + 100; }, dmg: function (a) { var s = S(a, 'cat_bk'); return (s.u || 0) > tk() ? 10 * N(s.n) : 0; } });
  cat('長老的雷電能量', { t: '同一目標連續被你的魔法打中 3 次時麻痺 1 秒（頭目改成短暫硬直）', hit: function (a, c) { if (c.kind !== 'magic') return; var s = S(a, 'cat_eld'); if (s.t === c.tgt) s.n = N(s.n) + 1; else { s.t = c.tgt; s.n = 1; } if (s.n >= 3) { s.n = 0; stat(c.tgt, 'paralyze', 1); } } });
  cat('風精靈王的狂嘯', { t: '魔法打中時 10% 讓目標浮空 1 秒（不能攻擊，頭目無效）；對浮空的怪傷害 +50%', hit: function (a, c) { if (c.kind === 'magic' && !c.tgt.boss && roll(10)) { stat(c.tgt, 'stun', 1); mk(c.tgt).air = tk() + 10; } }, dmg: function (a, c) { return (mk(c.tgt).air || 0) > tk() ? 50 : 0; } });
  cat('火之牙的餘燼', { t: '命中時 15% 點燃地面 3 秒（每秒那一下的 30%）', hit: function (a, c) { if (roll(15)) dot(c.tgt, a, 'cat_ember', c.v * 0.3, 3, 1); } });
  cat('風之牙的微風', { t: '打倒怪物時再分裂 2 道風刃（你傷害的 50%）', kill: function (a, c) { var v = panel(a) * 0.5; others(c.m, 2).forEach(function (m) { hit(m, v); }); } });
  cat('蜥蜴領主的王冠', { t: '打倒怪物時全隊寵物 10 秒傷害 +30%', kill: function (a) { S(a, 'cat_liz').u = tk() + 100; }, comp: function (a, c) { return c.src === 'pet' && (S(a, 'cat_liz').u || 0) > tk() ? 30 : 0; } });
  var CATKEY = {};   // key → 名稱
  var catInit = function () { try { (W.AFK_RELIC_CATALOG || []).forEach(function (x) { if (CAT[x.name]) CATKEY[x.key] = x.name; }); } catch (e) {} };

  // ════════ 收集：身上每件 → 效果清單（快取，換裝重算）════════
  var GEN = 0, CACHE = new WeakMap();
  var hookGen = function () { ['calcStats', 'recomputeStats'].forEach(function (fn) { var o = W[fn]; if (typeof o !== 'function' || o.__afkRM) return; var f = function () { return o.apply(this, arguments); };   /* 11-21：不再每次重算屬性就清快取（裝備改由編號比對） */ f.__afkRM = true; W[fn] = f; try { (0, eval)(fn + ' = window.' + fn); } catch (e) {} }); };
  var sigOf = function (a) { var s = []; for (var k in a.eq) { var e = a.eq[k]; s.push(e ? e.id : ''); } if (a === P()) { try { (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (pt) { if (pt && pt.eq) for (var k2 in pt.eq) { var e2 = pt.eq[k2]; s.push(e2 ? e2.id : ''); } s.push('|'); }); } catch (e) {} } return s; };
  var sameSig = function (x, y) { if (!x || x.length !== y.length) return false; for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
  var stageOf = function (it) { var d = it && DB.items[it.id]; if (!d || !d.relic) return null; var base = d.relicBase || it.id, n = N(d.relicPlus), asc = d.relicAsc != null ? d.relicAsc : null; return { d: d, base: base, s: n > 0 || asc != null ? tier(n, asc) : 0, fx: d.relicFx || null }; };
  var collect = function (a) {
    if (!a || !a.eq) return null;
    // 11-21 效能：同一刻直接用快取；換刻時只比對裝備（含出戰寵物）編號，沒變就沿用，不再每刻重掃
    var t0 = tk(), c = CACHE.get(a); if (c && c.t === t0 && c.g === GEN) return c.v;
    var sg = sigOf(a); if (c && c.g === GEN && sameSig(c.sig, sg)) { c.t = t0; return c.v; }
    var L = [], fam = {};
    var add = function (h, o, s, d, slot) { var e = { o: o, s: s, d: d, slot: slot }; if (h && h.v) e.h = h; else if (h) Object.keys(h).forEach(function (k) { e[k] = h[k]; }); L.push(e); };
    var take = function (it, slot) {
      var q = stageOf(it); if (!q) return; var d = q.d, b = q.base, bd = DB.items[b] || d, s = q.s, mul = (TMUL[b] || 1.15) / 1.15 * (s >= 3 ? 1 + PGX('asc', 0) : 1);
      if (SRCF[b]) fam[SRCF[b]] = N(fam[SRCF[b]]) + 1;
      if (M[b] && (s >= 1 || M[b].s0)) add(M[b], scale(M[b].v[M[b].s0 ? s : s - 1], mul), s, d, slot);   /* 12-02：r126 遺物本體（s0）也有機制 */
      if (HUNTER_ITEM[b] && s >= 1) add({ hunt: HUNTER_ITEM[b] }, null, s, d, slot);
      if (bd.relicEcho) {
        var fk = EFAM[bd.relicEffectKey], E = ECHO[fk]; var dd = Object.create(d); dd._b = b; dd.relicEffectKey = bd.relicEffectKey; dd.relicSourceId = bd.relicSourceId; dd._ge = fk === 'guard' ? (eleOfMob(DB.mobs[bd.relicSourceId]) === 'wind' ? (/神官|書/.test(bd.n) ? 'none' : 'wind') : 'fire') : null;
        if (E && s >= 1) add(E, scale(E.v[s - 1], mul), s, dd, slot);
        var sm = DB.mobs[bd.relicSourceId], f0 = famOf(sm);
        if (f0) add({ hunt: f0, grudge: 1 }, null, s, d, slot);
        if (s >= 2) { var e = eleOfMob(sm), role = ROLE_OF(bd, accIdx(b)); add({ ele: e, role: role }, null, s >= 4 ? 1 : 0, d, slot); }
      }
      var hf = s >= 2 ? hunterAffix(b, q.fx) : null; if (hf) add({ hunt: hf, affix: 1 }, null, Math.min(4, s), d, slot);
      // 11-21（Ping 選 B）：第二、第三詞綴抽到原本沒特效、但有新機制的遺物 → 帶它的新機制（強化 +5 那一階）
      (W.__afkRelicMechAllTest ? [d.relicFx, d.relicFx3] : [d.relicFxMech, d.relicFx3Mech]).forEach(function (k) {   /* AllTest＝內部評估做法 C 用，遊戲內不開 */ if (!k || !M[k] || k === b) return; var dd = Object.create(d); dd._b = k; var st = Math.max(1, Math.min(M[k].v.length, (k === d.relicFx3Mech ? d.relicFx3MechS : d.relicFxMechS) || 1)); /* 11-30：詞綴提升到 +10／昇華支配／昇華支配 +5 → 第二～四階（afk-affixup） */ add(M[k], scale(M[k].v[st - 1], (TMUL[k] || 1.15) / 1.15 * (1 + PGX('affix', 0))), st, dd, slot); });
      if (s >= 4 && CATKEY[b]) add({ cat: CAT[CATKEY[b]] }, null, s, d, slot);
      if (s === 3 && CATKEY[b] && CAT[CATKEY[b]].asc) add({ cat: CAT[CATKEY[b]] }, null, s, d, slot);   /* 11-21：昇華 +5（s4）上一行已加過，避免重複 */
    };
    Object.keys(a.eq).forEach(function (slot) { if (slot === 'wpn2' || /^rem_|^doll|^mio/.test(slot)) return; take(a.eq[slot], slot); });
    if (a === P()) { try { (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (pt) { if (pt && pt.eq) Object.keys(pt.eq).forEach(function (k) { take(pt.eq[k], 'pet'); }); }); } catch (e) {} }
    // 同系共鳴 2／4／6 件
    var reso = {}; Object.keys(fam).forEach(function (f) { var n = fam[f]; if (n >= 2) reso[f] = n >= 6 ? 15 : n >= 4 ? 10 : 5; });
    // 11-21：同一件遺物的同一個新機制出現在好幾個地方（本體＋別件的詞綴、兩個一樣的戒指）→ 只留最高的那一階
    var best = {}; L.forEach(function (x, i) { if (!x.h) return; var bk = (x.d && (x.d._b || x.d.relicBase)) || '?'; var j = best[bk]; if (j == null || L[j].s < x.s) best[bk] = i; });
    L = L.filter(function (x, i) { if (!x.h) return true; var bk = (x.d && (x.d._b || x.d.relicBase)) || '?'; return best[bk] === i; });
    var v = { L: L, F: {}, reso: reso, six: Object.keys(fam).filter(function (f) { return fam[f] >= 6; }) };
    CACHE.set(a, { t: t0, g: GEN, sig: sg, v: v }); return v;
  };
  var keyOf = function (x) { var d = x.d || {}; return (d._b || d.relicBase || '?') + ':' + (x.h ? 'M' : x.hunt ? (x.grudge ? 'G' : x.affix ? 'A' : 'H') : x.ele ? 'E' : x.cat ? 'C' : '?'); };
  var each = function (a, fn) { var v = collect(a); if (!v) return; for (var i = 0; i < v.L.length; i++) { var pk = CURK; if (W.__afkRMTrace) CURK = keyOf(v.L[i]); try { fn(v.L[i]); } catch (e) { if (W.__afkRMErr) W.__afkRMErr.push(keyOf(v.L[i]) + ' ' + e.message); if (!each.warned) { each.warned = 1; console.warn('[AFK-relicmech]', e); } } CURK = pk; } };
  // 11-21 效能：每個角色的條目先依「用在哪種事件」分好，事件發生時只跑相關的那幾條
  var hh = function (x, k) { return !!(x.h && x.h[k]); }, cc = function (x, k) { return !!(x.cat && x.cat[k]); }, er = function (x, r) { return !!(x.ele && x.ele.role === r); };
  var PRED = {
    comp: function (x) { return hh(x, 'comp') || cc(x, 'comp') || er(x, 'pet') || er(x, 'sum'); },
    compHit: function (x) { return hh(x, 'compHit'); },
    allyDmg: function (x) { return hh(x, 'allyDmg'); }, allyCut: function (x) { return hh(x, 'allyCut'); },
    dmg: function (x) { return hh(x, 'dmg') || !!x.hunt || cc(x, 'dmg'); },
    hit: function (x) { return hh(x, 'hit') || !!x.hunt || er(x, 'atk') || cc(x, 'hit'); },
    cut: function (x) { return hh(x, 'cut') || !!x.hunt || er(x, 'grd') || er(x, 'sum') || er(x, 'pet'); },
    taken: function (x) { return hh(x, 'taken') || hh(x, 'taken2') || cc(x, 'taken'); },
    tick: function (x) { return hh(x, 'tick') || cc(x, 'tick') || !!x.ele; },
    kill: function (x) { return hh(x, 'kill') || cc(x, 'kill'); }, death: function (x) { return hh(x, 'death') || cc(x, 'death'); },
    evade: function (x) { return hh(x, 'evade'); }, resist: function (x) { return hh(x, 'resist'); }, potion: function (x) { return hh(x, 'potion'); }, block: function (x) { return hh(x, 'block'); },
    healIn: function (x) { return hh(x, 'healIn'); }, healOut: function (x) { return hh(x, 'healOut') || er(x, 'heal'); },
    healMulIn: function (x) { return hh(x, 'healMulIn'); }, healMul: function (x) { return hh(x, 'healMul') || er(x, 'heal'); },
    gold: function (x) { return hh(x, 'gold'); }, mpCost: function (x) { return hh(x, 'mpCost'); }, dotIn: function (x) { return hh(x, 'dotIn'); },
    hunt: function (x) { return !!x.hunt; }
  };
  var eachK = function (k, a, fn) { var v = collect(a); if (!v) return; var L = v.F[k] || (v.F[k] = v.L.filter(PRED[k])); for (var i = 0; i < L.length; i++) { var pk = CURK; if (W.__afkRMTrace) CURK = keyOf(L[i]); try { fn(L[i]); } catch (e) { if (W.__afkRMErr) W.__afkRMErr.push(keyOf(L[i]) + ' ' + e.message); } CURK = pk; } };

  // ════════ 掛點 ════════
  // 11-21 效能：全隊的「團隊型」條目每刻只整理一次（原本每一下傷害都把全隊 8 人的遺物全部掃一遍）
  var TIDX = { k: null, v: null }, TKEYS = ['team', 'teamHit', 'guard', 'teamTaken', 'teamCut'];
  var teamIdx = function () {
    var key = tk() + ':' + GEN; if (TIDX.k === key) return TIDX.v;
    var o = { aura: [] }; TKEYS.forEach(function (k) { o[k] = []; });
    party().forEach(function (a) { var c = collect(a); if (!c) return; c.L.forEach(function (x) { if (x.h) TKEYS.forEach(function (k) { if (x.h[k]) o[k].push([a, x]); }); if (x.ele && x.ele.role === 'aura' && x.ele.e === 'earth') o.aura.push([a, x]); }); });
    TIDX.k = key; TIDX.v = o; return o;
  };
  var eachT = function (k, fn) { var L = teamIdx()[k]; for (var i = 0; i < L.length; i++) { var pk = CURK; if (W.__afkRMTrace) CURK = keyOf(L[i][1]); try { fn(L[i][0], L[i][1]); } catch (e) { if (W.__afkRMErr) W.__afkRMErr.push(keyOf(L[i][1]) + ' ' + e.message); } CURK = pk; } };
  var teamPct = function (k, ctx) { var n = 0; eachT(k, function (a, x) { var tv = N(x.h[k](a, x.o, ctx, x.d)); if (tv) { n += tv; tr(); } }); return n; };
  var dealt = function (actor, tgt, v, opt) {
    if (!on() || !(v > 0) || !tgt || !actor || typeof actor !== 'object' || !alive(tgt)) return v;
    var kind = opt && opt.kind, main = kind === 'melee' || kind === 'ranged' || kind === 'magic', src = null;
    try { src = typeof _combatSrc !== 'undefined' ? _combatSrc : null; } catch (e) {}
    var comp = src === 'pet' || src === 'summon', p = P(), add = 0, ctx = { tgt: tgt, kind: kind, v: v, src: src, crit: !!(opt && opt.crit) };
    add += vulnOf(tgt);
    add += Math.min(30, teamPct('team', ctx));
    if (comp) {
      eachK('comp', p, function (x) { if (x.h && x.h.comp) { var cpv = N(x.h.comp(p, x.o, ctx, x.d)); if (cpv) { add += cpv; tr(); } } if (x.ele && x.ele.role === 'pet' && src === 'pet') { var pv = ELEX.petV[x.ele.e][x.s]; if (x.ele.e === 'water') setMp(p, mpOf(p) + v * pv / 200); else if (x.ele.e !== 'earth') add += pv; } if (x.ele && x.ele.role === 'sum' && src === 'summon' && (x.ele.e === 'wind' || x.ele.e === 'none')) add += ELEX.sumV[x.ele.e][x.s]; if (x.cat && x.cat.comp) { var ccv = N(x.cat.comp(p, ctx)); if (ccv) { add += ccv; tr(); } } });
      v = v * (1 + add / 100);
      eachK('compHit', p, function (x) { if (x.h && x.h.compHit) x.h.compHit(p, x.o, { tgt: tgt, v: v, src: src }, x.d); });
      return v;
    }
    if (!isPlayer(actor) && !isAlly(actor)) return v * (1 + add / 100);
    if (isAlly(actor)) eachK('allyDmg', p, function (x) { if (x.h && x.h.allyDmg) add += N(x.h.allyDmg(p, x.o)); });
    var f = famOf(tgt), cv = collect(actor);
    if (cv && f && cv.reso[f]) add += cv.reso[f];
    eachK('dmg', actor, function (x) {
      if (x.h && x.h.dmg) { var dv = N(x.h.dmg(actor, x.o, ctx, x.d)); if (dv) { add += dv; tr(); } }
      if (x.hunt && x.hunt === f) { if (x.grudge) add += 5; else if (x.affix) add += 10; else add += [0, 5, 8, 12, 15][x.s] || 0; var H = HUNT[f]; if (H && H.dmg) add += N(H.dmg(actor, x.s, tgt)); }
      if (x.cat && x.cat.dmg) { var cv2 = N(x.cat.dmg(actor, ctx, x.s)); if (cv2) { add += cv2; tr(); } }
    });
    v = v * (1 + Math.min(200, add) / 100);
    if (!main) return v;
    ctx.v = v;
    eachK('hit', actor, function (x) {
      if (x.h && x.h.hit) x.h.hit(actor, x.o, ctx, x.d);
      if (x.hunt && x.hunt === f) { var H = HUNT[f]; if (H && H.hit) { var six = cv && cv.six.indexOf(f) >= 0; H.hit(actor, x.s, tgt); if (six) H.hit(actor, x.s, tgt); } }
      if (x.ele && x.ele.role === 'atk') ELEX.atk[x.ele.e](actor, ELEX.atkV[x.ele.e][x.s], ctx);
      if (x.cat && x.cat.hit) x.cat.hit(actor, ctx, x.s);
    });
    eachT('teamHit', function (a, x) { x.h.teamHit(a, x.o, actor, ctx, x.d); });
    return v;
  };
  var taken = function (ent, dmg, mob, kind) {
    if (!on() || !(dmg > 0) || !ent || (!isPlayer(ent) && !isAlly(ent))) return dmg;
    var t = tk(), mm = mob && MK_.get(mob);
    if (mm) { if (mm.miss) { mm.miss = 0; return 0; } if ((mm.dust || 0) > t && roll(N(mm.dustP))) return 0; if ((mm.blind || 0) > t && roll(30)) return 0; }
    var c = { dmg: dmg, raw: dmg, mob: mob, kind: kind };
    // 隊友幫忙擋、全隊減傷
    eachT('guard', function (a, x) { if (a !== ent) c.dmg = x.h.guard(a, x.o, ent, c, x.d); }); eachT('teamTaken', function (a, x) { c.dmg = x.h.teamTaken(a, x.o, ent, c, x.d); }); eachT('aura', function (a, x) { c.dmg *= 1 - ELEX.auraV.earth[x.s] / 100; });
    var tc = Math.min(20, teamPct('teamCut', c)); if (tc) c.dmg *= 1 - tc / 100;
    if (isAlly(ent)) eachK('allyCut', P(), function (x) { if (x.h && x.h.allyCut) c.dmg *= 1 - N(x.h.allyCut(P(), x.o)) / 100; });
    var cut = 0, f = famOf(mob);
    eachK('cut', ent, function (x) {
      if (x.h && x.h.cut) { var ct = N(x.h.cut(ent, x.o, c, x.d)); if (ct) { cut += ct; tr(); } }
      if (x.hunt && x.hunt === f) { if (x.grudge) cut += 5; var H = HUNT[f]; if (H && H.cut) cut += N(H.cut(ent, x.s)); }
      if (x.ele && x.ele.role === 'grd') { var g = ELEX.grdV[x.ele.e][x.s]; if (x.ele.e === 'none' && mob && eleOfMob(mob) !== 'none') cut += g[0]; if (x.ele.e === 'wind' && roll(g[0])) c.dmg = 0; if (x.ele.e === 'water') heal(ent, c.dmg * g[0] / 100); if (x.ele.e === 'fire' && kind === 'phys' && mob && roll(g[0])) dot(mob, ent, 'xgb', panel(ent) * 0.1, 5, 1); }
      if (x.ele && x.ele.role === 'sum' && x.ele.e === 'earth' && sums().length) cut += ELEX.sumV.earth[x.s] / 4;
      if (x.ele && x.ele.role === 'pet' && x.ele.e === 'earth' && petsUp().length) cut += ELEX.petV.earth[x.s] / 3;
    });
    if (cut) c.dmg *= 1 - Math.min(50, cut) / 100;
    eachK('taken', ent, function (x) { var d0 = c.dmg; if (x.h && x.h.taken) c.dmg = Math.max(0, N(x.h.taken(ent, x.o, c, x.d))); if (c.dmg !== d0) tr(); if (x.h && x.h.taken2) c.dmg = Math.max(0, N(x.h.taken2(ent, x.o, c, x.d))); if (x.cat && x.cat.taken) c.dmg = Math.max(0, N(x.cat.taken(ent, c))); });
    return c.dmg;
  };
  var DOT_T = 0;
  var tick = function () {
    if (!on()) return; flushPend();
    var t = tk(), fight = false; try { fight = X().inCombat(); } catch (e) {}
    var ctx = { fight: fight };
    party().forEach(function (a) {
      eachK('tick', a, function (x) {
        if (x.h && x.h.tick) x.h.tick(a, x.o, ctx, x.d);
        if (x.cat && x.cat.tick) x.cat.tick(a, ctx);
        if (x.ele && fight) {
          var e = x.ele.e, i = x.s, s = S(a, 'ele_' + x.ele.role + e);
          if (x.ele.role === 'aura' && e === 'water' && t % 50 === 0) party().forEach(function (y) { heal(y, mhpOf(y) * ELEX.auraV.water[i] / 100); });
          if (x.ele.role === 'grd' && e === 'earth' && cd(s, 'sh', ELEX.grdV.earth[i][0])) shield(a, mhpOf(a) * ELEX.grdV.earth[i][1] / 100, 20);
          if (x.ele.role === 'sum' && e === 'water' && sums().length && t % 50 === 0) setMp(a, mpOf(a) + N(a.mmp) * ELEX.sumV.water[i] / 100);
          if (x.ele.role === 'sum' && e === 'fire' && isPlayer(a)) { var now = sums(); s.prev = s.prev || []; s.prev.forEach(function (sm) { if (now.indexOf(sm) < 0) { var v = N(sm.mhp || sm.hp || 500) * ELEX.sumV.fire[i] / 100; mobs().forEach(function (m) { hit(m, v); }); } }); s.prev = now.slice(); }
        }
      });
    });
    // 遺物持續傷害：每秒
    if (t % 10 === 0 && DOTM.size) DOTM.forEach(function (m) {
      var o = MK_.get(m); if (!o || !alive(m)) { DOTM.delete(m); return; }
      o.dots = o.dots.filter(function (d) { return d.until > t; }); if (!o.dots.length) { DOTM.delete(m); return; }
      var sum = 0, f = famOf(m); o.dots.forEach(function (d) { var mul = 1; if (d.src && f === '蟲蛛') eachK('hunt', d.src, function (x) { if (x.hunt === '蟲蛛') mul = Math.max(mul, HUNT['蟲蛛'].dotX(d.src, x.s)); }); sum += d.per * mul; });
      if (sum > 0) { try { if (typeof W.__afkDotCap === 'function') sum = Math.max(0, N(W.__afkDotCap(m, sum, 'relicmech'))) || sum; } catch (e) {} hit(m, sum); }
    });
  };
  var kill = function (m) {
    if (!on() || !m) return; var src = null; try { src = typeof _combatSrc !== 'undefined' ? _combatSrc : null; } catch (e) {}
    party().forEach(function (a) { eachK('kill', a, function (x) { var c = { m: m, bySrc: src }; if (x.h && x.h.kill) x.h.kill(a, x.o, c, x.d); if (x.cat && x.cat.kill) x.cat.kill(a, c, x.s); }); });
    try { MK_.delete(m); DOTM.delete(m); } catch (e) {}
  };
  var death = function () {
    if (!on()) return false; var p = P(), saved = false;
    inDeath = true; try { eachK('death', p, function (x) { if (saved) return; if (x.h && x.h.death && x.h.death(p, x.o, x.d)) saved = true; else if (x.cat && x.cat.death && x.cat.death(p)) saved = true; }); } finally { inDeath = false; }
    if (saved && p.hp <= 0) p.hp = 1;
    return saved;
  };
  var evade = function (mob) { if (!on()) return; var p = P(); eachK('evade', p, function (x) { if (x.h && x.h.evade) x.h.evade(p, x.o, { mob: mob }, x.d); }); };
  var resist = function (k) { if (!on()) return false; var p = P(), r = false; eachK('resist', p, function (x) { if (!r && x.h && x.h.resist && x.h.resist(p, x.o, k, x.d)) r = true; }); return r; };
  var potion = function (def0, est) { if (!on()) return; var p = P(); eachK('potion', p, function (x) { if (x.h && x.h.potion) x.h.potion(p, x.o, { est: est }, x.d); }); };
  W.__afkOnBlock = (function (prev) { return function (ent, mob) { try { if (typeof prev === 'function') prev(ent, mob); } catch (e) {} if (!on()) return; eachK('block', ent, function (x) { if (x.h && x.h.block) x.h.block(ent, x.o, { mob: mob }, x.d); }); }; })(W.__afkOnBlock);
  // 治療：你施放的治療（治療者遺物）、你受到的治療
  var hookHeal = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || !R.observe || hookHeal.done) return; hookHeal.done = true;
    var o = W.foulWaterHealMult;
    if (typeof o === 'function' && !o.__afkRM) { var f = function (tg) { var m = o.apply(this, arguments); try { if (on() && tg && (isPlayer(tg) || isAlly(tg))) { var add = 0; eachK('healMulIn', tg, function (x) { if (x.h && x.h.healMulIn) add += N(x.h.healMulIn(tg, x.o)); }); var p = P(); eachK('healMul', p, function (x) { if (x.h && x.h.healMul) add += N(x.h.healMul(p, x.o)); if (x.ele && x.ele.role === 'heal' && x.ele.e === 'water') add += ELEX.healV.water[x.s]; }); if (add) m *= 1 + add / 100; } } catch (e) {} return m; }; f.__afkRM = true; W.foulWaterHealMult = f; try { (0, eval)('foulWaterHealMult = window.foulWaterHealMult'); } catch (e) {} }
  };
  // 你的治療命中（看全隊 HP 上升）：每 0.5 秒比對，歸給「最近施法的你」
  var HPS = new WeakMap();
  var healWatch = function () {
    if (!on() || tk() % 5) return; var p = P(); if (!p) return;
    party().forEach(function (a) {
      var before = HPS.get(a), now = hpOf(a); HPS.set(a, now);
      if (before == null || now <= before || a.dead) return;
      var amt = now - before, over = 0;
      eachK('healIn', a, function (x) { if (x.h && x.h.healIn) x.h.healIn(a, x.o, { amt: amt }, x.d); });
      if (amt > mhpOf(a) * 0.02) eachK('healOut', p, function (x) {
        if (x.h && x.h.healOut) x.h.healOut(p, x.o, { to: a, amt: amt, over: now >= mhpOf(a) ? amt * 0.3 : 0 }, x.d);
        if (x.ele && x.ele.role === 'heal') { var e = x.ele.e, hv = ELEX.healV[e][x.s]; if (e === 'fire' && roll(hv)) mobs().forEach(function (m) { hit(m, amt * 0.5); }); if (e === 'wind' && roll(hv)) { var l = party().filter(function (y) { return y !== a; })[0]; if (l) heal(l, amt * 0.5); } if (e === 'earth') S(a, 'xheal').cut = tk() + 50; if (e === 'none' && roll(hv)) S(a, 'xheal').imm = tk() + 30; }
      });
    });
  };
  var bind = function () {
    var x = X(); if (!x || bind.done) return; bind.done = true;
    x.on('dealt', dealt); x.on('taken', taken); x.on('tick', tick); x.on('tick', healWatch); x.on('kill', kill); x.on('death', death); x.on('evade', evade); x.on('resist', resist); x.on('potion', potion);
  };
  // 金幣、MP 消耗、寵物光環以外：金幣
  var hookEco = function () {
    if (typeof W.dollFieldVal === 'function' && !W.dollFieldVal.__afkRM) {
      var oD = W.dollFieldVal;
      var nD = function (field) { var r = oD.apply(this, arguments); try { if (field === 'goldBonus' && on()) { var p = P(); eachK('gold', p, function (x) { if (x.h && x.h.gold) r = N(r) + N(x.h.gold(p, x.o)); }); } } catch (e) {} return r; };
      nD.__afkRM = true; W.dollFieldVal = nD; try { (0, eval)('dollFieldVal = window.dollFieldVal'); } catch (e) {}
    }
  };

  // ════════ 說明文字（合成、昇華時寫進衍生物品）════════
  var textFor = function (base, d, s, fxId) {
    var out = [], bd = DB.items[base] || d, mul = (TMUL[base] || 1.15) / 1.15;
    if (M[base] && (s >= 1 || M[base].s0)) out.push(M[base].t(scale(M[base].v[M[base].s0 ? s : s - 1], mul)));
    if (HUNTER_ITEM[base] && s >= 1) out.push('對' + HUNTER_ITEM[base] + '系' + HUNT[HUNTER_ITEM[base]].t(s));
    if (bd.relicEcho) {
      var fk = EFAM[bd.relicEffectKey], E = ECHO[fk]; var dd = Object.create(bd); dd._b = base; dd._ge = fk === 'guard' ? (eleOfMob(DB.mobs[bd.relicSourceId]) === 'wind' ? (/神官|書/.test(bd.n) ? 'none' : 'wind') : 'fire') : null;
      if (E && s >= 1) out.push(E.t(scale(E.v[s - 1], mul), dd));
      if (s >= 2) { var sm = DB.mobs[bd.relicSourceId]; out.push(EW[eleOfMob(sm)] + '之力：' + eleText(ROLE_OF(bd, accIdx(base)), eleOfMob(sm), s >= 4 ? 1 : 0)); }
    }
    var hf = s >= 2 ? hunterAffix(base, fxId) : null; if (hf) out.push('種族獵手（' + hf + '系）：對' + hf + '系傷害 +10%；' + HUNT[hf].t(Math.min(4, s)));
    if (s >= 4 && CATKEY[base]) out.push(CAT[CATKEY[base]].t);
    else if (s >= 3 && CATKEY[base] && CAT[CATKEY[base]].asc) out.push(CAT[CATKEY[base]].t.split('；')[0]);
    return out.filter(Boolean).join('；');
  };
  var hookTier = function () {
    var o = W.__afkRelicTier; if (typeof o !== 'function' || o.__afkRM) return false;
    var f = function (d, b, n, asc) {
      var r = o.apply(this, arguments);
      try { var base = d && d.relicBase; if (base && on()) { var s = tier(n, asc), tx = textFor(base, d, s, d.relicFx); if (tx) { d.d = String(d.d || '').replace(/\u200b〔[^〕]*〕[^\u200b]*$/, '') + '\u200b〔' + (s < 3 ? '強化 ' : '') + STAGE_N[s] + '〕' + tx + '。'; } } } catch (e) {}
      return r;
    };
    f.__afkRM = true; W.__afkRelicTier = f; return true;
  };
  // 回響遺物本體：原主之仇寫進說明
  var baseText = function () {
    try { (W.__afkEchoRelic && W.__afkEchoRelic.KEYS || []).forEach(function (k) { var d = DB.items[k], sm = d && DB.mobs[d.relicSourceId], f = famOf(sm); if (!d || !f || /原主之仇/.test(d.d || '')) return; d.d = String(d.d || '') + '〔原主之仇〕對' + f + '系傷害 +5%、受到的傷害 −5%；' + HUNT[f].t(0) + '。'; }); } catch (e) {}
  };
  // 已經建好的衍生物品重建一次，說明才帶得到
  var rebuild = function () {
    var D = W.__afkRelicData; if (!D || !D.parseId || !D.ensure) return;
    Object.getOwnPropertyNames(DB.items).forEach(function (id) { var q = D.parseId(id); if (!q) return; var b = q.base, bd = DB.items[b]; if (!(M[b] || HUNTER_ITEM[b] || (bd && bd.relicEcho) || CATKEY[b] || q.fx)) return; var d = DB.items[id]; if (d && /〔新機制/.test(d.d || '') && !(d.relicEvoKey && M[b])) return; try { delete DB.items[id]; D.ensure(id); } catch (e) {} });
    GEN++;
  };

  // ── 啟動 ──
  var dropEvo = function () { try { var B = W.__afkBossRelic; if (B && B.EVO) Object.keys(M).concat(Object.keys(HUNTER_ITEM)).forEach(function (k) { delete B.EVO[k]; }); } catch (e) {} };
  // 11-21 補接：MP 消耗（黑法師的修身褲）與持續傷害打你（歐姆的粗皮褲）原本沒有掛點
  var hookRT = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R) return;
    if (R.castCost && !R.castCost._rm) {
      var oc = R.castCost;
      R.castCost = function (actor, skill, id, cost) {
        var c = oc.apply(this, arguments);
        try { if (on() && isPlayer(actor) && c > 0 && c < Number.MAX_SAFE_INTEGER && skill && (skill.dmgType || 'magic') === 'magic') { var pc = 0; eachK('mpCost', actor, function (x) { if (x.h && x.h.mpCost) { pc = Math.max(pc, N(x.h.mpCost(actor, x.o))); if (pc) tr(); } }); if (pc) c = Math.max(0, Math.floor(c * (1 - Math.min(100, pc) / 100))); } } catch (e) {}
        return c;
      };
      R.castCost._rm = 1;
    }
    if (R.incoming && !R.incoming._rm) {
      var oi = R.incoming;
      R.incoming = function (ent, dmg, src, opt) {
        var v = oi.apply(this, arguments);
        try { if (on() && opt && opt.kind === 'dot' && /^(poison|burn|bleed)$/.test(opt.dotKind || '') && v > 0 && (isPlayer(ent) || isAlly(ent))) eachK('dotIn', ent, function (x) { if (x.h && x.h.dotIn) { var d0 = v; v = Math.max(0, N(x.h.dotIn(ent, x.o, { dmg: v, kind: opt.dotKind }))); if (v !== d0) tr(); } }); } catch (e) {}
        return v;
      };
      R.incoming._rm = 1;
    }
  };
  var init = function () { if (init.done) return; init.done = true; dropEvo(); calcTier(); catInit(); hookGen(); hookHeal(); hookEco(); hookRT(); bind(); hookTier(); baseText(); rebuild(); };
  hookGen(); bind(); hookTier();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else queueMicrotask(init);
  W.addEventListener('load', function () { setTimeout(init, 0); setTimeout(function () { hookHeal(); hookEco(); rebuild(); }, 800); });
  W.__afkRelicMechHas = function (k) { return !!M[k]; };
  W.__afkRelicMechTxtS = function (k, st) { var h = M[k]; if (!h || !(st >= 1)) return ''; try { return h.t(scale(h.v[h.s0 ? Math.min(st, h.v.length - 1) : Math.min(st, h.v.length) - 1], (TMUL[k] || 1.15) / 1.15)); } catch (e) { return ''; } };
  W.__afkRelicMechTxt = function (k, st) { var h = M[k]; if (!h) return ''; if (h.s0) { st = Math.max(1, Math.min(h.v.length - 1, st || 1)); try { return h.t(h.v[st]); } catch (e0) { return ''; } } st = Math.max(1, Math.min(h.v.length, st || 1)); try { return h.t(scale(h.v[st - 1], (TMUL[k] || 1.15) / 1.15)); } catch (e) { return ''; } };   // 11-30：第二個參數＝詞綴提升後的階（afk-affixup）
  W.__afkRelicMech = { M: M, ECHO: ECHO, HUNT: HUNT, CAT: CAT, CATKEY: CATKEY, TMUL: TMUL, SRCF: SRCF, collect: collect, textFor: textFor, hunterAffix: hunterAffix, tier: tier, _dealt: dealt, _taken: taken, _tick: tick, _kill: kill, _death: death, init: init, scale: scale, bump: function () { GEN++; },
    H: { P: P, N: N, X: X, RA: RA, tk: tk, on: on, party: party, isPlayer: isPlayer, isAlly: isAlly, hpOf: hpOf, mhpOf: mhpOf, mpOf: mpOf, setMp: setMp, heal: heal, shield: shield, alive: alive, mobs: mobs, target: target, others: others, nearest: nearest, hit: hit, later: later, panel: panel, roll: roll, pop: pop, note: note, stat: stat, hasHard: hasHard, bossDelay: bossDelay, mk: mk, vuln: vuln, vulnOf: vulnOf, acShred: acShred, dot: dot, dotLayers: dotLayers, dotLeft: dotLeft, clearDots: clearDots, S: S, cd: cd, petsUp: petsUp, lowest: lowest, def: def } };
})();

}catch(e){try{console.error("[pack] afk-relicmech.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
