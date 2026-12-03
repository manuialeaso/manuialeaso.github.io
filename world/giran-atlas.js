'use strict';
(() => {
  const {mobs, nativeMobs, nativeFallback, floors, retiredItems} = GiranAtlasData;
  const rabbitHat = DB.items[GiranAtlasData.itemIds[20344]];
  if (rabbitHat) rabbitHat.ttmiEquipPoly = '胡蘿蔔曼波兔';
  const retired = new Set(retiredItems);
  const isRetired = id => retired.has(id);
  const isRetiredNumber = number => retired.has('giran_item_' + number) || retired.has('giran_forge_' + number);

  // Preserve the complete old item, including its UID and enhancement, outside playable inventory.
  function archiveActor(actor) {
    if (!actor) return false;
    let changed = false;
    function keep(item, slot) {
      (actor.giranRetiredItems ||= []).push({slot, item});
      changed = true;
    }
    if (Array.isArray(actor.inv) && actor.inv.some(item => isRetired(item?.id))) {
      actor.inv = actor.inv.filter(item => {
        if (!isRetired(item?.id)) return true;
        keep(item, 'inv');
        return false;
      });
    }
    for (const [slot,item] of Object.entries(actor.eq || {})) {
      if (isRetired(item?.id)) {
        keep(item, slot);
        actor.eq[slot] = null;
      }
    }
    delete actor.giranExperience;
    return changed;
  }

  function mobKey(id) {
    const native = nativeMobs[id];
    if (native && native[1]) return native[1];
    return mobs[id] || nativeFallback[id] ? 'giran_mob_' + id : null;
  }
  function monsterName(id) {
    return nativeMobs[id]?.[0] || mobs[id]?.name;
  }
  for (const [id, data] of Object.entries({...mobs,...nativeFallback})) {
    const base = DB.mobs[data.template];
    const average = Math.max(1, Math.floor(data.lv * .9));
    const mob = {
      n:data.name, lv:data.lv, hp:Math.max(1,data.hp), ac:data.ac, mr:data.mr, dr:data.dr,
      exp:Math.max(0,data.exp), goldMin:data.gold[0], goldMax:data.gold[1],
      s:data.large?'L':'S', race:base?.race || '一般', e:base?.e || 'none',
      dmg:base?.dmg || [1,average], db:base?.db || 0, hit:base?.hit || 0, atkSpd:base?.atkSpd || 2,
      beh:data.aggro?'主動':'被動', un:data.undead, _giranGeneralLoot:true
    };
    const art = GiranBossArt.ids[id];
    if (art) mob._giranArt = art;
    DB.mobs['giran_mob_' + id] = mob;
    if (!MOB_ANIM_NAMES.has(data.name)) {
      MOB_ANIM_NAMES.add(data.name);
      if (art || data.skin && data.skin !== data.name) MOB_ANIM_ALIAS[data.name] = art || data.skin;
      const frames = ANIM_MANIFEST['assets/anim/' + data.skin];
      if (art || frames?.['d6/idle_']) MOB_ANIM_8DIR.add(data.name);
      if (frames?.idle_s_) MOB_ANIM_SPRITE_SHADOW.add(data.name);
      if (frames?.idle_w_) MOB_ANIM_WEAPON_FX.add(data.name);
    }
  }

  // Keep map source IDs for coordinates but give combat and drops the actual Dimension monster key.
  const entries = [];
  for (const [key,[name,ids]] of Object.entries(floors)) {
    DB.maps[key] = [...new Set(ids.map(mobKey).filter(Boolean))];
    entries.push({v:key, t:name, giranFloor:true});
  }
  if (window.document?.documentElement.dataset.playMode==='dimension') {
    for (const [key,ids] of Object.entries(GiranAtlasData.fixedFallbackEncounters)) {
      const pool=DB.maps[key];
      if (pool) for (const id of ids) {
        const mob=mobKey(id);
        if (mob && !pool.includes(mob)) pool.push(mob);
      }
    }
  }
  MAP_CATEGORIES.dungeon.push(...entries);

  // 12-02 Ping：126 件新遺物的怪幾乎都只在地界 → 一部分加進相近的現有地圖，其餘把地界的那幾張開成一般地圖。
  // ① 加進現有地圖（怪物編號是地界的原始編號）
  const addTo = {
    zone_32:[45945,45199,45342],               // 螞蟻洞窟1樓：掃除蟻、變種巨大兵蟻、變種巨蟻女皇
    zone_35:[81081,45935], zone_36:[45942],     // 地下通道2、3樓：法利昂的信奉者、受詛咒的梅杜莎、受詛咒的水精靈王
    cd_kent_1:[45344],                          // 肯特地監1樓：不死族背叛者
    eva_kingdom:[45811,45813],                  // 伊娃王國：異變蟹人、異變人魚
    hidden_cave:[45214],                        // 大洞穴隱遁者村莊地區：鼴鼠
    pirate_wild:[45492],                        // 海賊島周邊：庫曼
    pirate_dungeon:[45235,45548,45878,45421,45413],   // 海賊島地監：巨鼠、豪勢、德雷克的靈魂、試煉的哥布林、迪哥
    rastabad_beast:[45577,45448],               // 魔獸訓練場：突擊旅長．闇黑劍士、拉斯塔巴德調教師
    dark_dragon_scar:[45588],                   // 闇龍的傷痕：魔獸師長．辛克萊
    dark_magic_lab:[45412,45465,45474,45612],   // 黑魔法研究室：黑暗妖精警衛、闇元素守護者、闇黑棲林者、神官長．邦妮
    necro_training:[45517,45608,45495,45475,45489,45585],   // 冥法軍訓練場：血色術師、麥帕斯托、親衛隊、黑暗盜賊、血刺客、布雷哲
    rastabad_gate:[45574],                      // 拉斯塔巴德正門：親衛隊長．凱特
    elder_room:[45993,45989]                    // 格蘭肯神殿．長老之室：闇黑法師、黑暗安特
  };
  for (const [key,ids] of Object.entries(addTo)) {
    const pool = DB.maps[key]; if (!Array.isArray(pool)) continue;
    for (const id of ids) { const mob = mobKey(String(id)); if (mob && DB.mobs[mob] && !pool.includes(mob)) pool.push(mob); }
  }
  // ② 開成一般地圖的地界樓層：歸到所在的地區，兩個模式都能直接選（不用先走到）
  const openFloors = {
    giran_floor_68:'talkingisland', giran_floor_69:'talkingisland',   // 歌唱之島、隱藏之谷
    giran_floor_70:'heine',                                          // 遺忘之島
    giran_floor_213:'witon',                                         // 黑暗妖精地監（併入試練地監、賽菲亞地監的怪）
    giran_floor_248:'giran', giran_floor_249:'giran', giran_floor_250:'giran', giran_floor_251:'giran',   // 奇岩城地監
    giran_floor_254:'heine',                                         // 封閉的海音地監
    giran_floor_255:'oren', giran_floor_256:'oren',                  // 廢棄的礦坑、古道
    giran_floor_257:'aden', giran_floor_258:'aden', giran_floor_259:'aden',   // 亞丁地下墓穴
    giran_floor_554:'heine', giran_floor_558:'heine',                // 船舶之墓 船艙（併入其他船艙的怪）、深海
    giran_floor_777:'oren', giran_floor_778:'oren',                  // 原生魔族拋棄之地
    giran_floor_1002:'dragonvalley',                                 // 被遺忘的龍之谷
    giran_floor_2000:'rastabad', giran_floor_2001:'rastabad', giran_floor_2002:'rastabad', giran_floor_2003:'rastabad'   // 古代人空間
  };
  const mergeInto = {giran_floor_213:['giran_floor_306','giran_floor_302'], giran_floor_554:['giran_floor_551']};
  for (const [key,from] of Object.entries(mergeInto)) {
    const pool = DB.maps[key]; if (!Array.isArray(pool)) continue;
    for (const k of from) for (const mob of DB.maps[k] || []) if (!pool.includes(mob)) pool.push(mob);
  }
  const openSet = new Set();
  for (const [key,region] of Object.entries(openFloors)) {
    const i = entries.findIndex(e => e.v === key), target = MAP_REGIONS.find(r => r.key === region);
    if (i < 0 || !target || !DB.maps[key]?.length) continue;
    const [entry] = entries.splice(i,1);
    entry.openFloor = true;
    target.maps.push(entry);
    openSet.add(key);
  }
  // 12-03 Ping：這些新開放的怪，血量和經驗照原始資料很多只有個位數（經驗一律 1）→ 調成跟同等級的一般怪差不多。
  //   參考值＝原本地圖怪（非地界編號）同等級 ±3 的中位數；血量不到一半的補到參考值，本來就比較硬的（頭目）不動；
  //   經驗不到一半的補上，血量比參考值厚的照比例多給（最多 10 倍）。
  try {
    const ref = Object.entries(DB.mobs).filter(([k,m]) => !/^giran_mob_/.test(k) && m && m.lv > 0 && m.hp > 0 && m.exp > 1 && !m.boss && !m.isBoss);
    const med = a => { a.sort((x,y) => x-y); return a.length ? a[a.length>>1] : 0; };
    const memo = {};
    const refOf = lv => memo[lv] || (memo[lv] = (() => { for (let w = 3; w <= 30; w += 3) { const g = ref.filter(([,m]) => Math.abs(m.lv-lv) <= w); if (g.length >= 5) return {hp:med(g.map(([,m]) => m.hp)), exp:med(g.map(([,m]) => m.exp))}; } return null; })());
    const tune = new Set();
    for (const ids of Object.values(addTo)) for (const id of ids) { const k = mobKey(String(id)); if (k) tune.add(k); }
    for (const key of openSet) for (const k of DB.maps[key] || []) tune.add(k);
    for (const k of tune) {
      const m = DB.mobs[k]; if (!m || !/^giran_mob_/.test(k) || !(m.lv > 0)) continue;
      const r = refOf(m.lv); if (!r || !r.hp) continue;
      if (!(m.hp >= r.hp * 0.5)) m.hp = r.hp;
      if (!(m.exp >= r.exp * 0.5)) m.exp = Math.max(1, Math.round(r.exp * Math.min(10, Math.max(1, m.hp / r.hp))));
    }
  } catch (e) {}
  MAP_REGIONS.push({key:'giran_floors',label:'地界',maps:entries});
  window.GiranAtlas = {mobKey, monsterName, archiveActor, isRetired, isRetiredNumber, open:key => openSet.has(key)};
})();
