var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
window.GiranPartyView = (() => {var __pi=__P.e(94);try{
  const layout = matchMedia('(max-width: 820px), (max-width: 1024px) and (max-height: 520px) and (pointer: coarse)');
  const phonePreview = new URLSearchParams(location.search).get('display') === 'phone';
  const handset = navigator.userAgentData?.mobile === true || /iPhone|iPod|Android.+Mobile/i.test(navigator.userAgent);
  let narrow = layout.matches;
  layout.addEventListener('change', event => {var __pi=__P.e(73);try{
    narrow = event.matches;
    window.dispatchEvent(new Event('giran-party-layout'));
  }finally{__P.x(__pi)}});
  function mobile() {var __pi=__P.e(74);try{
    return handset || phonePreview || (narrow && (!window.AFK_TOGGLES || AFK_TOGGLES.enabled('mobile')));
  }finally{__P.x(__pi)}}
  const empty = [];
  let lastSource = null, lastDeployed = empty;

  function allyCap(leader) {var __pi=__P.e(75);try{
    return Number(leader?.rebirth) >= 1 ? 15 : 7;
  }finally{__P.x(__pi)}}
  function combatCap(leader) {var __pi=__P.e(76);try{
    if (fusion) return FUSION_CAP;
    return mobile() ? 7 : allyCap(leader);
  }finally{__P.x(__pi)}}
  // 11-27 Ping：自由走動一次只上場隊長＋3 人，其餘留在隊上待命，玩家在「隊伍」自己選誰上場（player.giranDeploy＝上場的 _slot）。舊版次元不受影響。
  const fusion = document.documentElement.dataset.playMode === 'fusion';
  const FUSION_CAP = 3;
  let deployOwner = null, deploySig = '', deployList = empty;
  function deployed(leader) {var __pi=__P.e(77);try{
    const roster = leader?.allies || empty, pick = Array.isArray(leader?.giranDeploy) ? leader.giranDeploy : null;
    let sig = pick ? pick.join(',') : '-';
    for (const ally of roster) if (ally) sig += '|' + ally._slot;
    if (leader === deployOwner && sig === deploySig) return deployList;
    const live = roster.filter(Boolean);
    deployOwner = leader; deploySig = sig;
    deployList = (pick ? live.filter(a => pick.includes(String(a._slot))) : live).slice(0, FUSION_CAP);
    return deployList;
  }finally{__P.x(__pi)}}
  function setDeployed(slot, on) {var __pi=__P.e(78);try{
    if (!fusion || !player?.cls) return false;
    const now = deployed(player).map(a => String(a._slot)), key = String(slot);
    const next = on ? (now.includes(key) || now.length >= FUSION_CAP ? null : now.concat(key)) : now.filter(s => s !== key);
    if (!next) return false;
    player.giranDeploy = next;
    try { saveGame(); } catch (e) {}
    return true;
  }finally{__P.x(__pi)}}

  // Keep the complete saved roster. Only the occupied front slots take part in combat.
  function combatAllies(leader = player) {var __pi=__P.e(79);try{
    if (fusion) return deployed(leader);
    const roster = leader?.allies || empty;
    const cap = combatCap(leader);
    if (roster.length <= cap) return roster;
    // Recruitment can edit the array in place. Compare the first occupied slots
    // so a promotion takes effect immediately, without allocating on every combat hook.
    let count = 0, same = roster === lastSource;
    for (const ally of roster) {
      if (!ally) continue;
      if (lastDeployed[count++] !== ally) same = false;
      if (count === cap) break;
    }
    if (!same || count !== lastDeployed.length) {
      lastSource = roster;
      lastDeployed = roster.filter(Boolean).slice(0, cap);
    }
    return lastDeployed;
  }finally{__P.x(__pi)}}
  function visibleAllies() {var __pi=__P.e(80);try{
    if (fusion) return deployed(player);
    return (player?.allies || empty).filter(Boolean).slice(0, (mobile() ? 4 : 8) - 1);
  }finally{__P.x(__pi)}}
  function within(who, limit, leader) {var __pi=__P.e(81);try{
    if (!who || who === leader) return true;
    if (fusion && leader?.allies?.includes(who)) return deployed(leader).includes(who);
    let rank = 1;
    for (const ally of leader?.allies || empty) {
      if (!ally) continue;
      if (ally === who) return rank < limit;
      rank++;
    }
    return true; // Pets, summons and monsters have their own field rules.
  }finally{__P.x(__pi)}}
  if (fusion) {
    // 隊伍分頁每張隊員卡加「上場／改為待命」。名單由原作重畫，這裡只在每次重畫後補按鈕。
    const style = document.createElement('style');
    style.textContent = '#squad-tab-team .ga-reserve{opacity:.55}#squad-tab-team [data-giran-deploy]{margin-left:4px}#squad-tab-team [data-giran-deploy]:disabled{opacity:.45;cursor:not-allowed}';
    document.head.append(style);
    const decorate = () => {var __pi=__P.e(82);try{
      const box = document.getElementById('squad-tab-team'); if (!box || typeof player === 'undefined') return;
      const on = deployed(player).map(a => String(a._slot)), full = on.length >= FUSION_CAP;
      for (const card of box.querySelectorAll('[data-squad-slot]')) {
        const slot = card.dataset.squadSlot, active = on.includes(slot);
        let b = card.querySelector('[data-giran-deploy]');
        if (!b) {
          b = document.createElement('button'); b.type = 'button'; b.dataset.giranDeploy = slot; b.className = 'ga-mini-action';
          (card.querySelector('[data-member-buffs]')?.parentElement || card).append(b);
        }
        const text = active ? '改為待命' : '上場';
        if (b.textContent !== text) b.textContent = text;
        b.disabled = !active && full;
        b.title = b.disabled ? '上場已滿 ' + (FUSION_CAP + 1) + ' 人，先讓一位改為待命' : '';
        card.classList.toggle('ga-reserve', !active);
      }
    }finally{__P.x(__pi)}};
    document.addEventListener('click', e => {var __pi=__P.e(83);try{
      const b = e.target.closest?.('[data-giran-deploy]'); if (!b) return;
      e.stopPropagation(); e.preventDefault();
      const slot = b.dataset.giranDeploy, active = deployed(player).some(a => String(a._slot) === slot);
      if (setDeployed(slot, !active)) { decorate(); try { renderSquadPanel(); } catch (err) {} }
    }finally{__P.x(__pi)}}, true);
    const hook = () => {var __pi=__P.e(85);try{
      const original = window.renderSquadPanel;
      if (typeof original !== 'function' || original.__giranDeploy) return;
      const wrapped = function () {var __pi=__P.e(84);try{ const r = original.apply(this, arguments); try { decorate(); } catch (err) {} return r; }finally{__P.x(__pi)}};
      wrapped.__giranDeploy = true; window.renderSquadPanel = wrapped;
    }finally{__P.x(__pi)}};
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook, { once: true }); else hook();
    window.addEventListener('load', hook);
  }
  if (!fusion) {
    // 11-27 Ping：舊版次元的手機畫面，怪名和狀態標籤固定在卡片頂端，小隻的怪圖在卡片底部 → 名字飄在怪頭上很高的地方。
    // 量出怪圖最上緣的不透明像素，把名字和標籤往下移到怪頭上方。量不到（跨網域圖）就不動。
    const inkTop = new Map();
    const topOf = im => {var __pi=__P.e(86);try{
      const key = im.currentSrc || im.src;
      if (inkTop.has(key)) return inkTop.get(key);
      let top = 0;
      try {
        const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas');
        c.width = w; c.height = h; const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(im, 0, 0); const a = ctx.getImageData(0, 0, w, h).data;
        for (top = 0; top < h; top++) { let n = 0; for (let x = 0; x < w; x++) if (a[(top * w + x) * 4 + 3] > 120 && ++n >= 3) break; if (n >= 3) break; }
        if (top >= h) top = 0;
      } catch (e) { top = 0; }
      if (inkTop.size > 512) inkTop.delete(inkTop.keys().next().value);
      inkTop.set(key, top); return top;
    }finally{__P.x(__pi)}};
    let queued = 0;
    const lift = () => {var __pi=__P.e(87);try{
      queued = 0;
      const field = document.getElementById('battle-view');
      if (!mobile() || !field || field.classList.contains('dm-map')) return;
      for (const card of field.querySelectorAll('#mob-list > .mob-target[data-uid]')) {
        const im = card.querySelector('.mob-img-inner img:not(.mob-anim-shadow):not(.mob-anim-weapon):not(.mob-anim-weapon2)');
        const parts = [card.querySelector('.mob-name'), card.querySelector('.mob-badge-row')].filter(Boolean);
        if (!im || !im.naturalHeight || !parts.length) continue;
        // 每隻怪只量一次（換動作幀不重量，名字才不會跟著抖）；卡片被重畫時把量過的位移補回去
        const tag = card.dataset.uid + '|' + parts.length;
        if (card.__giranLiftTag === tag) { if (parts[0].style.transform !== card.__giranLift) for (const el of parts) el.style.transform = card.__giranLift; continue; }
        const r = im.getBoundingClientRect(); if (!r.height) continue;
        const head = r.top + topOf(im) * r.height / im.naturalHeight;
        for (const el of parts) el.style.transform = '';
        const bottom = parts[parts.length - 1].getBoundingClientRect().bottom;
        const dy = Math.max(0, Math.round(head - 4 - bottom));
        card.__giranLiftTag = tag; card.__giranLift = dy ? 'translateY(' + dy + 'px)' : '';
        for (const el of parts) el.style.transform = card.__giranLift;
      }
    }finally{__P.x(__pi)}};
    const hookMobs = () => {var __pi=__P.e(89);try{
      const original = window.renderMobs;
      if (typeof original !== 'function' || original.__giranLift) return;
      const wrapped = function () {var __pi=__P.e(88);try{ const r = original.apply(this, arguments); if (!queued) queued = requestAnimationFrame(lift); return r; }finally{__P.x(__pi)}};
      wrapped.__giranLift = true; window.renderMobs = wrapped;
      try { (0, eval)('renderMobs = window.renderMobs'); } catch (e) {}
    }finally{__P.x(__pi)}};
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookMobs, { once: true }); else hookMobs();
    window.addEventListener('load', hookMobs);
    setInterval(() => {var __pi=__P.e(90);try{ if (!queued && mobile()) queued = requestAnimationFrame(lift); }finally{__P.x(__pi)}}, 700);
  }
  return {
    phonePreview, mobile, allyCap, fusionCap: fusion ? FUSION_CAP : 0, deployed: () => deployed(player), setDeployed,
    get limit() {var __pi=__P.e(91);try{ return fusion ? FUSION_CAP + 1 : mobile() ? 4 : 8; }finally{__P.x(__pi)}},
    get combatLimit() { return combatCap(player) + 1; },
    visibleAllies, combatAllies,
    shows(who) {var __pi=__P.e(92);try{ return within(who, mobile() ? 4 : 8, player); }finally{__P.x(__pi)}},
    canFight(who, leader = player) {var __pi=__P.e(93);try{
      return !who || who === leader || (who._slot == null && !who.cls) || within(who, combatCap(leader) + 1, leader);
    }finally{__P.x(__pi)}}
  };
}finally{__P.x(__pi)}})();
