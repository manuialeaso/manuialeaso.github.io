/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-powersave.js, afk-lowend.js, afk-statpts.js, afk-statlist.js, afk-autobuy.js, afk-training.js, afk-junkmgr.js, afk-mercguard.js, afk-squadsync.js, afk-ancdrop.js, afk-relicaffix.js, afk-relicbatch.js, afk-stackdot.js */
;try{/*@ afk-powersave.js */
/**
 * afk-powersave.js — 省電模式（補回我方原本核心的省電選項＋光暈濾鏡開關）
 *
 * 上游首頁原生已有「✨戰鬥特效」「🔢傷害數字」兩顆開關（__vfxOff / __vfxNumOff）。本檔再加兩個：
 *   ① 關戰鬥動畫：把 8fps sprite ticker 推進的動畫關掉（怪/玩家/傭兵/寵物/召喚 sprite 不再逐幀動）。
 *   ② 關閉光暈與濾鏡：注入覆寫樣式拔掉常駐的 GPU 熱點（全域圖片濾鏡、鎖定光暈、物品光暈動畫、
 *      modal 背景模糊…）。手機發熱的主力是這些每幀重算的 filter，詳見 docs/perf-battery.md。
 * 純包核心函式＋注入 CSS、不動核心；設定存本機（per 裝置的效能偏好，不進存檔）。
 *
 * ⚠️ 刻意沒有「節流 updateUI / renderMobs」這種選項：實測省 4%／−2%~8% ＝等於沒省，加狠到 250~500ms
 * 也一樣（畫面照樣每秒合成 57 幀，少算幾次「要畫什麼」省不到電）。數據見 docs/perf-battery.md。
 *
 * 入口：首頁「⚙ 其他功能 → 🔋 省電模式」面板勾選。關掉本外掛(開關) → 完全回原版。
 */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('powersave')) return;   // 🎚️ 外掛開關

    // on() 掛在 sprite ticker 與怪物卡渲染的熱路徑上（每秒數十次），不能每次同步讀 localStorage。
    // 唯一寫入者是本檔 set()（面板勾選），快取不會過期。
    var _ps = {};
    function on(k) {
        if (k in _ps) return _ps[k];
        try { return (_ps[k] = localStorage.getItem('afk_ps_' + k) === '1'); } catch (e) { return false; }
    }
    function set(k, v) { if (k !== 'noanim' && k !== 'nofx' && k !== 'norage') return; try { localStorage.setItem('afk_ps_' + k, v ? '1' : '0'); } catch (e) {} _ps[k] = !!v; applyVisualState(); }

    // Static mode still creates/removes sprites when a form, companion or life
    // state changes. A blanket no-op made characters invisible on a fresh load.
    var staticKeys = Object.create(null);
    function actorState(actor, group) {
        if (!actor || !actor.cls || typeof _actorBattleForm !== 'function') return null;
        var form = _actorBattleForm(actor, group), cache = form && typeof _morphBattleCache !== 'undefined' && _morphBattleCache[form.key];
        return { actor: actor, form: form, cache: cache, down: !!(actor.dead || actor._downed || (actor.curHp == null ? actor.hp : actor.curHp) <= 0) };
    }
    function cacheKey(a) { return a === 'probing' ? 'probing' : a ? ((a.idle && a.idle.length) || 0) + ':' + ((a.death && a.death.length) || 0) : 'empty'; }
    function petStates() {
        var out = typeof player !== 'undefined' && player && player.cls && typeof petsOutList === 'function' ? petsOutList() : [];
        if (typeof summonRenderList === 'function') out = out.concat(summonRenderList());
        if (typeof guardRenderList === 'function') out = out.concat(guardRenderList());
        return out;
    }
    function snapshotKey(fn) {
        var bv = document.getElementById('battle-view'), base = (bv && !bv.classList.contains('hidden') && bv.classList.contains('area-fit') ? 'visible' : 'hidden') + '|' + (typeof mapState !== 'undefined' ? mapState.current : '');
        if (fn === '_playerMorphApply') {
            var a = actorState(typeof player !== 'undefined' ? player : null, false), el = typeof _pmState !== 'undefined' && _pmState.el;
            return base + '|' + (a && a.form ? a.form.key + ':' + cacheKey(a.cache) + ':' + a.down : 'none') + ':' + !!(el && el.isConnected);
        }
        if (fn === '_allySpritesApply') return base + '|' + GiranPartyView.visibleAllies().map(function (actor, i) {
            var a = actorState(actor, i > 0), st = typeof _allySpriteStates !== 'undefined' && _allySpriteStates[String(actor._slot)];
            return actor._slot + ':' + (a && a.form ? a.form.key + ':' + cacheKey(a.cache) + ':' + a.down : 'none') + ':' + !!(st && st.el && st.el.isConnected);
        }).join('|');
        if (fn === '_petAnimApply') return base + '|' + petStates().map(function (p) {
            var key = (p.formGfx || p.form) + '#' + (p._dir == null ? 6 : p._dir), a = typeof _pet8Cache !== 'undefined' && _pet8Cache[key];
            return p.uid + ':' + key + ':' + cacheKey(a) + ':' + !!p._downed;
        }).join('|');
        return null;
    }
    function fixedImage(img, seq, last) {
        if (!img) return;
        var f = seq && seq.length ? seq[last ? seq.length - 1 : 0] : null;
        if (!f) { img.style.visibility = 'hidden'; return; }
        img.style.visibility = ''; if (img.src !== f.src) img.src = f.src;
    }
    function freezeActor(a, st) {
        if (!a || !st || !st.imgs || !a.cache || a.cache === 'probing') return;
        var act = a.down && a.cache.death ? 'death' : 'idle', cache = a.cache;
        fixedImage(st.imgs.bd, cache[act], a.down); fixedImage(st.imgs.sh, cache.shadow && cache.shadow[act], a.down); fixedImage(st.imgs.wp, cache.weapon && cache.weapon[act], a.down);
    }
    function freezeSnapshot(fn) {
        if (fn === '_playerMorphApply' && typeof _pmState !== 'undefined') freezeActor(actorState(player, false), _pmState);
        if (fn === '_allySpritesApply' && typeof _allySpriteStates !== 'undefined') GiranPartyView.visibleAllies().forEach(function (a, i) { freezeActor(actorState(a, i > 0), _allySpriteStates[String(a._slot)]); });
        if (fn === '_petAnimApply' && typeof _petLayerEl === 'function' && typeof _pet8Cache !== 'undefined') {
            var layer = _petLayerEl(); if (!layer) return;
            var els = Array.from(layer.querySelectorAll('[data-pet]'));
            petStates().forEach(function (p) {
                var key = (p.formGfx || p.form) + '#' + (p._dirLoaded == null ? 6 : p._dirLoaded), a = _pet8Cache[key], el = els.find(function (e) { return e.getAttribute('data-pet') === String(p.uid); });
                if (!a || a === 'probing' || !el) return;
                var act = p._downed && a.death ? 'death' : 'idle';
                fixedImage(el.querySelector('.pet-body'), a[act], p._downed); fixedImage(el.querySelector('.pet-shadow'), a.shadow && a.shadow[act], p._downed);
            });
        }
    }
    window.addEventListener('resize', function () { staticKeys = Object.create(null); });

    // ① 關戰鬥動畫：8fps ticker only rebuilds a static snapshot when necessary.
    //   _petAnimApply=寵物/召喚物 sprite(js/22 自己的 ticker,已改間接呼叫讓 wrapper 生效);漏包它=關動畫後召喚物照樣跑(踩過)。
    ['_mobAnimApply', '_allySpritesApply', '_playerMorphApply', '_petAnimApply'].forEach(function (fn) {
        if (typeof window[fn] === 'function' && !window[fn].__afkPs) {
            var o = window[fn];
            window[fn] = function () {
                if (!on('noanim')) { delete staticKeys[fn]; return o.apply(this, arguments); }
                if (fn === '_mobAnimApply') return;
                var key = snapshotKey(fn); if (staticKeys[fn] === key) return;
                var value = o.apply(this, arguments); freezeSnapshot(fn); staticKeys[fn] = key; return value;
            };
            window[fn].__afkPs = true;
        }
    });

    // ①-b 關動畫時,怪物卡的初始圖要改要「待機首幀」而不是「登場動畫首幀」。
    //   核心戰鬥渲染呼叫 mobStillImg(name, img, preferSpawn=true) → 初始 src = spawn_0.png,
    //   本來會在下一個 8fps tick 被 _mobAnimApply 換成真正的幀;動畫關掉後那步不跑 → 圖就凍在 spawn_0。
    //   而破土/從骨堆爬起那類登場動畫的第 0 幀是**全透明的**(實測 骷髏/史巴托/殘暴的史巴托/被侵蝕的安塔瑞斯 0%、
    //   林德拜爾 0.15%、巨大骷髏 0.32%、安塔瑞斯 0.43%)→ 玩家看到的是「這隻怪沒有圖」。
    //   順帶解掉另一個副作用:動畫關著時幀檔探測不會跑,mobStillImg 會對「根本沒有登場動畫」的 530 隻怪
    //   每次重繪都固定要一次 spawn_0.png(404)。
    if (typeof window.mobStillImg === 'function' && !window.mobStillImg.__afkPs) {
        var _origStill = window.mobStillImg;
        window.mobStillImg = function (name, staticUrl, preferSpawn) {
            return _origStill.call(this, name, staticUrl, on('noanim') ? false : preferSpawn);
        };
        window.mobStillImg.__afkPs = true;
    }

    // ② 關閉光暈與濾鏡：鏡射上游選擇器覆寫、靠「後載入者勝出」而**不用 !important**——
    //    功能性 filter（剪影怪 brightness(0)、reduced-motion 的 !important 靜態光）的勝負關係才不會被打亂。
    var NOFX_CSS = [
        /* 全遊戲每張 <img> 的常駐濾鏡：任一張 8fps 換幀都整層重算，是最大範圍的 GPU 熱點 */
        '#game-screen img, #creation-screen img, #battle-view img { filter: none; }',
        /* 鎖定紅光暈疊在 8fps 換幀的 sprite 上 → 拔掉。不補任何替代標示：打誰不影響操作，
           要看正在打誰有 afk-mobname 的「鎖定中常駐顯示」，在怪圖上加框反而礙眼。 */
        '#battle-view.has-bg .mob-target.active .mob-img-inner { filter: none; }',
        '#battle-view.has-bg .mob-target.active .mob-img-inner.mob-shadow-tint { filter: brightness(0); }',
        /* 物品/怪物光暈：drop-shadow 動畫每幀重算；靜態多層光也一併拔（背包開著就是整片） */
        '.legend-glow, .mana-glow, .relic-glow, .bless-glow, .curse-glow, .ancient-glow,',
        '.anc-bless-glow, .ancient-glow-strong, .bless-glow-strong, .tri-glow,',
        '.attr-glow-fr5, .attr-glow-wa5, .attr-glow-wi5, .attr-glow-ea5,',
        '.sherine-glow-icon, .rem-slot-dim .sherine-glow-icon, .grace-glow { animation: none; filter: none; }',
        '.c-sherine { animation: none; }',
        '.attr-glow-fr1, .attr-glow-fr2, .attr-glow-fr3, .attr-glow-fr4,',
        '.attr-glow-wa1, .attr-glow-wa2, .attr-glow-wa3, .attr-glow-wa4,',
        '.attr-glow-wi1, .attr-glow-wi2, .attr-glow-wi3, .attr-glow-wi4,',
        '.attr-glow-ea1, .attr-glow-ea2, .attr-glow-ea3, .attr-glow-ea4 { filter: none; }',
        /* 遺物星芒/遺骸與套裝掃光/稀有掉落脈動：停動畫、留靜態（掃光比照上游 reduced-motion 的降級寫法） */
        '.classic-icon-box:has(.relic-glow)::before, .classic-icon-box:has(.relic-glow)::after,',
        '.equipment-visual-slot:has(.relic-glow)::before, .equipment-visual-slot:has(.relic-glow)::after,',
        '.relic-glow-wrap::before, .relic-glow-wrap::after { animation: none; }',
        '.rem-slot-lit::after, .set-slot-lit::after { animation: none; transform: none; opacity: .18; width: 100%; }',
        '#sys-log .sys-item-gain .sys-drop-rare { animation: none; }',
        /* 日誌 inline 色字的整批 filter：最多 150 個 span，每秒插入訊息時整段跟著重繪 */
        '#combat-log [style*="color:"], #sys-log [style*="color:"] { filter: none; }',
        /* 頭目狂暴：拔本體 drop-shadow 呼吸與 blur 氣焰（最貴的兩層），保留地面紅環當狂暴標示 */
        '#battle-view .mob-target.mob-raging .mob-img-wrap { animation: none; }',
        '#battle-view .mob-target.mob-raging .mob-img-inner::before { display: none; }',
        /* modal 的全螢幕背景模糊：底下戰鬥還在 8fps 換幀，開著就每幀重算整片模糊 */
        ':is(#autosell-rule-modal, #autosell-preview-modal, #poly-modal, #osiris-box-modal,',
        '    #summon-select-overlay, #pet-evo-overlay, #pet-gear-overlay,',
        '    #pvp-arena-modal, #pvp-result-modal,',
        '    #card-book, #equip-book, #misc-book, #relic-book, #collection-panel) { backdrop-filter: none; }',
        '.backdrop-blur-sm { backdrop-filter: none; -webkit-backdrop-filter: none; }',
        'body.afk-no-glow .afk-trans-aura { display: none; }',
        'body.afk-no-glow [data-card-aura] { filter: none; }'
    ].join('\n');
    function applyNofx() {
        var el = document.getElementById('afk-ps-nofx');
        if (on('nofx')) {
            if (!el) {
                el = document.createElement('style'); el.id = 'afk-ps-nofx'; el.textContent = NOFX_CSS;
                (document.head || document.documentElement).appendChild(el);
            }
        } else if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    function applyVisualState() {
        if (document.body) {
            document.body.classList.toggle('afk-no-animation', on('noanim'));
            document.body.classList.toggle('afk-no-glow', on('nofx'));
            document.body.classList.toggle('afk-visual-paused', document.hidden);
        }
        applyNofx();
        applyNorage();
    }
    // 11-20 Ping：頭目狂暴的持續紅光（本體呼吸光、氣焰、地面紅環）會卡頓——預設照常顯示，省電模式可以關。
    //   進入狂暴當下的一次性閃光與【頭目狂暴】戰鬥訊息不受影響。夢域鏡的怪隨時狂暴，整場都是這幾層在跑。
    var NORAGE_CSS = '#battle-view .mob-target.mob-raging .mob-img-wrap { animation: none; filter: none; }\n'
        + '#battle-view .mob-target.mob-raging .mob-img-inner { isolation: auto; }\n'
        + '#battle-view .mob-target.mob-raging .mob-img-inner::before, #battle-view .mob-target.mob-raging .mob-img-inner::after { display: none; animation: none; }';
    function applyNorage() {
        var el = document.getElementById('afk-ps-norage');
        if (on('norage')) {
            if (!el) { el = document.createElement('style'); el.id = 'afk-ps-norage'; el.textContent = NORAGE_CSS; (document.head || document.documentElement).appendChild(el); }
        } else if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    applyVisualState();
    document.addEventListener('visibilitychange', applyVisualState);

    // ── 首頁設定面板 ──
    window.AFK_SETTINGS = window.AFK_SETTINGS || { _items: [], add: function (it) { this._items.push(it); } };
    AFK_SETTINGS.add({ label: '🔋 省電模式', onClick: openPanel });
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    // ── 原版本來就有的四個開關,收進同一個面板 ─────────────────────
    // 音樂/音效在遊戲中的音量列、戰鬥特效/傷害數字在標題畫面,分散在三個地方,而玩家想省電時
    // 是「四個一起關」。這裡**不另存一份設定**——一律讀寫核心自己的狀態並呼叫核心的 setter,
    // 所以原本那三處的顯示會跟著變、關掉本外掛也不會留下孤兒設定。
    // 勾選＝省電(該效果關閉),與上面兩項語意一致。
    var CORE = {
        vfx:    { get: function () { return !window.__vfxOff; },
                  set: function (want) { if (!!window.__vfxOff === !want) return; toggleVfxPref(); } },
        vfxnum: { get: function () { return !window.__vfxNumOff; },
                  set: function (want) { if (!!window.__vfxNumOff === !want) return; toggleVfxNumPref(); } },
        bgm:    { get: function () { return !!(window._bgmCfg && _bgmCfg.on); },
                  set: function (want) { setBgmOn(want); try { _bgmSyncUI(); } catch (e) {} } },
        sfx:    { get: function () { return !!(window._sfxCfg && _sfxCfg.on); },
                  set: function (want) { setSfxOn(want); try { _sfxSyncUI(); } catch (e) {} } }
    };
    // 核心少了哪一支就不列那一列(上游改版時安靜少一項,不會整個面板壞掉)
    function coreReady(k) {
        try {
            if (k === 'vfx') return typeof toggleVfxPref === 'function';
            if (k === 'vfxnum') return typeof toggleVfxNumPref === 'function';
            if (k === 'bgm') return typeof setBgmOn === 'function' && typeof _bgmCfg === 'object';
            if (k === 'sfx') return typeof setSfxOn === 'function' && typeof _sfxCfg === 'object';
        } catch (e) {}
        return false;
    }
    var PRESETS = {
        full: { label: '完整效果', noanim: false, nofx: false, norage: false, vfx: true, vfxnum: true, fps: 0 },
        smooth: { label: '流暢顯示', noanim: false, nofx: true, norage: true, vfx: false, vfxnum: true, fps: 60 },   // 60：60Hz 螢幕上不動，90／120Hz 螢幕少畫一半（afk-fpscap，2026-10-29 23:44）
        low: { label: '極省電', noanim: true, nofx: true, norage: true, vfx: false, vfxnum: false, fps: 15 }
    };
    function preset(key) {
        var p = PRESETS[key]; if (!p) return false;
        set('noanim', p.noanim); set('nofx', p.nofx); set('norage', !!p.norage);
        ['vfx', 'vfxnum'].forEach(function (k) { if (coreReady(k)) CORE[k].set(p[k]); });
        if (window.AFK_FPS) AFK_FPS.set(p.fps || 0);
        return true;
    }
    function snapshot() {
        var r = { noanim: on('noanim'), nofx: on('nofx'), norage: on('norage') };
        if (window.AFK_FPS) r.fps = AFK_FPS.get();
        Object.keys(CORE).forEach(function (k) { if (coreReady(k)) r[k] = CORE[k].get(); });
        return r;
    }
    window.AFK_POWERSAVE = { on: on, set: set, preset: preset, snapshot: snapshot, open: openPanel };

    function openPanel() {
        if (document.getElementById('afk-ps-overlay')) return;
        var ov = document.createElement('div');
        ov.id = 'afk-ps-overlay';
        ov.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.66);display:flex;align-items:flex-start;justify-content:center;padding:calc(var(--orig-bar-h,0px) + 14px) 12px calc(12px + env(safe-area-inset-bottom, 0px));';
        if (window.AFK_TOGGLES && AFK_TOGGLES.applyBannerPad) AFK_TOGGLES.applyBannerPad(ov);   // 開啟當下實測橫幅高度覆寫 padding-top
        // 由上而下＝省電效果由大到小。**順序照實測排,不是照直覺**(2026-08-05 實測,數據與方法見 docs/perf-battery.md):
        //   關動畫 24~37% > 光暈濾鏡 22~25% > 特效 16~17% >> 傷害數字 0。
        //   傷害數字實測 0% 仍留著:那是上游自己的開關(__vfxNumOff),標題畫面本來就有,拿掉這一列
        //   只會讓「省電模式」跟標題畫面兩邊不一致,不是我們能決定的東西。
        //   音樂/音效無頭環境量不到(沒有使用者手勢→不會播),排最後是依「音訊解碼常駐且切背景不停」推估。
        var opts = [
            { k: 'noanim', name: '關閉戰鬥動畫', desc: '怪物/玩家/傭兵/寵物/召喚的逐幀動畫停止（傷害/戰鬥數值不變）' },
            { k: 'nofx', name: '關閉光暈與濾鏡', desc: '裝備與怪物的發光、畫面濾鏡等裝飾效果關閉' },
            { k: 'norage', name: '關閉頭目狂暴紅光', desc: '狂暴怪物身上持續的紅光、氣焰與地面紅環關閉（進入狂暴的閃光與訊息照舊）；夢域鏡卡頓時建議勾選' },
            { core: 'vfx', name: '關閉戰鬥特效', desc: '不再播放技能與攻擊的特效動畫' },
            { core: 'vfxnum', name: '關閉傷害數字', desc: '不再跳出傷害/治療的浮動數字' },
            { core: 'bgm', name: '關閉背景音樂', desc: '同遊戲中音量列的音樂開關' },
            { core: 'sfx', name: '關閉音效', desc: '同遊戲中音量列的音效開關' }
        ].filter(function (o) { return !o.core || coreReady(o.core); });
        var rows = opts.map(function (o) {
            var checked = o.core ? !CORE[o.core].get() : on(o.k);   // 核心那四項:勾選＝該效果關閉
            var attr = o.core ? ('data-pscore="' + o.core + '"') : ('data-ps="' + o.k + '"');
            return '<label style="display:flex;align-items:center;gap:12px;padding:10px;border:1px solid #1e293b;border-radius:10px;margin-bottom:8px;cursor:pointer;background:#0b1222;">'
                + '<input type="checkbox" ' + attr + ' ' + (checked ? 'checked' : '') + ' style="width:18px;height:18px;flex:none;accent-color:#22c55e;">'
                + '<span><span style="font-weight:600;">' + esc(o.name) + '</span><span style="display:block;font-size:13px;line-height:1.6;color:#94a3b8;margin-top:2px;">' + esc(o.desc) + '</span></span></label>';
        }).join('');
        var fpsRow = '';
        if (window.AFK_FPS) {
            var curF = AFK_FPS.get(), hzN = AFK_FPS.hz ? AFK_FPS.hz() : 60;
            fpsRow = '<div style="padding:10px;border:1px solid #1e293b;border-radius:10px;margin-bottom:8px;background:#0b1222;">'
                + '<div style="font-weight:600;">畫面幀率上限（FPS）</div>'
                + '<div style="font-size:13px;line-height:1.6;color:#94a3b8;margin:2px 0 8px;">動畫與特效每秒只更新這麼多次，越低越省電、動作越不連貫；戰鬥計算、掛機速度不受影響。'
                + '這台裝置的螢幕約 ' + hzN + 'Hz' + (hzN <= 66 ? '，選 60 不會有差別' : '') + '。</div>'
                + '<div style="display:flex;gap:6px;">' + AFK_FPS.CAPS.map(function (c) {
                    var sel = c === curF;
                    return '<button type="button" data-psfps="' + c + '" class="btn" style="flex:1;min-height:38px;white-space:nowrap;padding:4px 6px;' + (sel ? 'background:#166534;border-color:#22c55e;color:#dcfce7;font-weight:700;' : '') + '">' + (c ? String(c) : '不限制') + '</button>';
                }).join('') + '</div></div>';
        }
        var card = document.createElement('div');
        // max-height:100% 是相對「遮罩扣掉 padding 後」的高度 —— 橫幅讓位(applyBannerPad 改的是同一個 padding)
        // 自動吃得到,不必再自己算 dvh。清單自己捲,標題與「完成」永遠留在畫面上。
        card.style.cssText = 'background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:14px;max-width:460px;width:100%;max-height:100%;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.6);';
        card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'afk-ps-title');
        card.innerHTML = '<div style="padding:16px 18px;border-bottom:1px solid #1e293b;flex:0 0 auto;"><div id="afk-ps-title" style="font-size:18px;font-weight:700;">🔋 省電模式</div>'
            + '<div style="font-size:13px;line-height:1.6;color:#94a3b8;margin-top:5px;">卡頓時先選「流暢顯示」，仍不順再選「極省電」；戰鬥數值照常計算。</div></div>'
            + '<div style="padding:12px 14px;flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;"><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">'
            + Object.keys(PRESETS).map(function (k) { return '<button class="btn" type="button" data-preset="' + k + '" style="flex:1;min-height:40px;">' + PRESETS[k].label + '</button>'; }).join('') + '</div>' + fpsRow + rows + '</div>'
            + '<div style="padding:12px 16px;border-top:1px solid #1e293b;text-align:right;flex:0 0 auto;"><button id="afk-ps-close" style="background:#0ea5e9;border:none;color:#04263a;font-weight:700;border-radius:8px;padding:8px 16px;cursor:pointer;">完成</button></div>';
        ov.appendChild(card); document.body.appendChild(ov);
        var previousFocus = document.activeElement, layer = null;
        function dismiss() { layer = null; if (ov.parentNode) ov.parentNode.removeChild(ov); if (previousFocus && previousFocus.isConnected && previousFocus.focus) previousFocus.focus(); }
        function close() { if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else dismiss(); }
        if (window.AFK_UI && AFK_UI.openLayer) layer = AFK_UI.openLayer(dismiss);
        ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
        card.querySelector('#afk-ps-close').addEventListener('click', close);
        card.querySelectorAll('input[data-ps]').forEach(function (cb) {
            cb.addEventListener('change', function () { set(cb.getAttribute('data-ps'), cb.checked); });
        });
        card.querySelectorAll('input[data-pscore]').forEach(function (cb) {
            // 勾選＝省電＝把該效果關掉 → 傳給核心的是「要不要開啟」,所以取反
            cb.addEventListener('change', function () {
                try { CORE[cb.getAttribute('data-pscore')].set(!cb.checked); } catch (e) {}
            });
        });
        var paintFps = function () {
            if (!window.AFK_FPS) return; var c = AFK_FPS.get();
            card.querySelectorAll('[data-psfps]').forEach(function (b) {
                var sel = Number(b.getAttribute('data-psfps')) === c;
                b.style.background = sel ? '#166534' : ''; b.style.borderColor = sel ? '#22c55e' : ''; b.style.color = sel ? '#dcfce7' : ''; b.style.fontWeight = sel ? '700' : '';
            });
        };
        card.querySelectorAll('[data-psfps]').forEach(function (b) {
            b.addEventListener('click', function () { try { AFK_FPS.set(Number(b.getAttribute('data-psfps'))); } catch (e) {} paintFps(); });
        });
        card.querySelectorAll('[data-preset]').forEach(function (button) {
            button.addEventListener('click', function () {
                preset(button.getAttribute('data-preset')); paintFps();
                card.querySelectorAll('input[data-ps]').forEach(function (cb) { cb.checked = on(cb.getAttribute('data-ps')); });
                card.querySelectorAll('input[data-pscore]').forEach(function (cb) { cb.checked = !CORE[cb.getAttribute('data-pscore')].get(); });
            });
        });
        card.querySelector('#afk-ps-close').focus();
    }

    try { console.log('[AFK-powersave] hooks OK — 省電模式（關動畫/關光暈濾鏡）已就緒。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-powersave.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-lowend.js */
/* ============================================================================
 * afk-lowend.js — 低階電腦自動偵測（玩家 2026-10-27：8G 記憶體的電腦也要順跑）
 *
 * 第一次在這台裝置開遊戲時，看 CPU 核心數／記憶體／是否有 GPU 加速，符合「低階」就自動套用省電模式的
 * 「流暢顯示」預設（關光暈濾鏡＋關戰鬥特效；docs/perf-battery.md 實測各省 22～25%、16～17%），並把動畫
 * 圖片快取預算縮小。只做一次（記在 localStorage），玩家之後在首頁「省電模式」改回去就不再動。
 *
 * 判定（任一成立＝低階）：
 *   ‧navigator.hardwareConcurrency ≤ 4
 *   ‧navigator.deviceMemory ≤ 4（Chrome 回報上限是 8，所以 8G 機器回 8；4 以下才算）
 *   ‧WebGL 拿不到硬體加速（SwiftShader／沒有 GPU）且核心數 ≤ 6
 *   自動化測試（navigator.webdriver）不套用
 * 另外：所有裝置都把「切到背景時的 sprite ticker」交給核心既有的 hidden 守衛，這裡不重複做。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'lowend', name: '低階電腦自動省電', desc: '偵測到 4 核以下／4G 以下／無 GPU 加速時，第一次自動套用「流暢顯示」', group: '效能' });
  var on = function () { return !T || T.enabled('lowend'); };
  var KEY = 'afk_lowend_done';
  var gpuOk = function () {
    try {
      var c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return false;
      var dbg = gl.getExtension('WEBGL_debug_renderer_info');
      var r = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      if (/swiftshader|llvmpipe|software/i.test(r)) return false;
      return true;
    } catch (e) { return true; }
  };
  var detect = function () {
    var cores = Number(navigator.hardwareConcurrency) || 0, mem = Number(navigator.deviceMemory) || 0;
    var low = (cores > 0 && cores <= 4) || (mem > 0 && mem <= 4) || (cores > 0 && cores <= 6 && !gpuOk());   // 沒 GPU 加速：只有在核心數也偏少時才算（headless／自動化測試不算）
    return { low: low, cores: cores, mem: mem };
  };
  var apply = function () {
    if (!on()) return;
    if (navigator.webdriver) return;   // 自動化測試環境不套用
    try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
    var d = detect();
    try { localStorage.setItem(KEY, d.low ? '1' : '0'); } catch (e) {}
    if (!d.low) return;
    try { if (W.AFK_POWERSAVE && AFK_POWERSAVE.preset) AFK_POWERSAVE.preset('smooth'); } catch (e) {}
    try { if (W.AFK_PERF_MEM && AFK_PERF_MEM.setBudget) AFK_PERF_MEM.setBudget(96 * 1048576); } catch (e) {}
    var msg = '偵測到這台裝置比較吃力（' + (d.cores ? d.cores + ' 核' : '') + (d.mem ? '／' + d.mem + 'G' : '') + '），已自動改用「流暢顯示」（關閉光暈濾鏡與戰鬥特效）。想改回來：首頁 ⚙ 其他功能 → 🔋 省電模式。';
    try { if (typeof logSys === 'function') logSys('<span class="text-amber-300">🔋 ' + msg + '</span>'); } catch (e) {}
    try { if (W.AFK_TOAST && AFK_TOAST.show) AFK_TOAST.show(msg); } catch (e) {}
  };
  if (document.readyState === 'complete') setTimeout(apply, 1500); else W.addEventListener('load', function () { setTimeout(apply, 1500); });
  W.AFK_LOWEND = { detect: detect, apply: apply };
})();

}catch(e){try{console.error("[pack] afk-lowend.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-statpts.js */
/*
 * afk-statpts.js — 能力值面板:在每個能力值底下補一行「點數來源分解」（始/升/藥/總，不含裝備）。
 *
 * 始 = 出生點數 = player.base[s]（職業起始能力 ＋ 創角時分配的點，遊戲創角時就加進 base）
 * 升 = 升級點數 = player.alloc[s]（升級後分配的配點）
 * 藥 = 萬能藥點數 = player.panacea[s]
 * 總 = 始＋升＋藥 = naturalStat（不含裝備、不含 buff；面板右側那個大數字是含裝備的，會比「總」大）
 *
 * 註:用過「回憶蠟燭」重置後,創角分配的點會被併進 alloc(升),此時「始」只剩純職業基礎、
 *    「升」會含創角點;沒重置過的角色則 始/升 完全準確。總一定正確。
 *
 * 作法:monkey-patch 全域 updateUI——原函式跑完後,在六大屬性 grid 內、每個屬性「值欄」之後插一條
 *      橫跨整列(grid-column:1/-1)的分解行。
 *      原作把屬性值從「整格 div」改成「夾在 +/- 加點按鈕之間的窄 span(w-8)」後,不能再 append 進值元素
 *      (會被擠爆);改為插在值欄之後、獨立成一橫列,對「無加點」與「升級加點(+/- 顯示)」兩種狀態都不影響版面。
 *      分解行不再前綴屬性名——它就在該屬性(原作已標「力量 (STR)」)正下方,再標一次會變兩個名字、反而醜。
 *      優雅降級:找不到 updateUI / player.base / 屬性元素就安靜停用。
 */
(function () {
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('statpts')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為
  var STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  function n(o, s) { return (o && o[s]) || 0; }

  // updateUI 在戰鬥中每秒被呼叫上百次,而「始/升/藥」只在升級配點/用萬能藥/回憶蠟燭重置時才變、
  // 戰鬥中恆定。故用「數值簽章」短路:沒變就零 DOM 直接返回(絕大多數呼叫走這條);真的變了才就地
  // 改那行文字。分解行插入後常駐(tab-stats 是靜態 DOM,updateUI 只改 innerText、renderTabs 不重建它),
  // 所以快取行元素重用、不再每次 remove+createElement(免節點 churn 與 GC)。
  var lines = {};       // s -> 已插入的分解行元素(快取重用)
  var lastSig = null;   // 上次「始/升/藥」簽章

  function buildBreakdown() {
    if (typeof player === 'undefined' || !player || !player.base) return;
    var sig = '';
    for (var i = 0; i < STATS.length; i++) {
      var s0 = STATS[i];
      sig += n(player.base, s0) + ',' + n(player.alloc, s0) + ',' + n(player.panacea, s0) + ';';
    }
    // 數值沒變、且分解行還在 DOM 上 → 不動任何 DOM(isConnected 是純屬性讀取,不觸發 layout)
    // 🆕 上游新版「能力」面板＝一張背景圖(.ability-window-shell·position:relative·overflow:hidden)上
    //   把六屬性值絕對定位(.ability-primary-*)。舊版「每格底下插一行」在這種版面會亂 → 改成把六屬性的
    //   點數來源合成「一個區塊」放在能力圖「下方」(shell 的下一個兄弟),不碰圖內排版。
    var block = document.getElementById('afk-stpts-block');
    if (sig === lastSig && block && block.isConnected) return;
    lastSig = sig;

    var shell = document.querySelector('.ability-window-shell');
    if (!shell || !shell.parentElement) return;
    if (!block || !block.isConnected) {
      block = document.createElement('div');
      block.id = 'afk-stpts-block';
      block.className = 'afk-stpts';
      shell.parentElement.insertBefore(block, shell.nextSibling);
    }
    var LBL = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '精神', cha: '魅力' };
    var html = '<div class="afk-stpts-hd">點數來源（始出生／升升級／藥萬能藥／總＝不含裝備 buff）</div>';
    STATS.forEach(function (s) {
      var bi = n(player.base, s), al = n(player.alloc, s), pa = n(player.panacea, s);
      html += '<div class="afk-stpts-row"><b>' + LBL[s] + '</b><span>始 ' + bi + '</span><span>升 ' + al + '</span><span>藥 ' + pa + '</span><span class="afk-stpts-tot">總 ' + (bi + al + pa) + '</span></div>';
    });
    if (block._h !== html) { block.innerHTML = html; block._h = html; }
  }

  function hook() {
    if (typeof window.updateUI !== 'function') return false;
    if (window.updateUI.__afkStpts) return true;
    var orig = window.updateUI;
    window.updateUI = function () {
      var r = orig.apply(this, arguments);
      // ⚡ 離線補跑期間(catchupActive)不重算能力值分解:核心 updateUI 此時本就早退、畫面沒人看,
      //   而戰鬥路徑每殺都呼叫 updateUI → buildBreakdown 每殺白跑(離線結算 profile 佔 ~3%)。
      //   結算尾會正常 updateUI 一次補上;catchupActive 讀不到(舊核心)就照常跑。
      if (typeof catchupActive === 'function' && catchupActive()) return r;
      try { buildBreakdown(); } catch (e) {}
      return r;
    };
    window.updateUI.__afkStpts = true;
    return true;
  }

  var st = document.createElement('style');
  st.textContent =
    '.afk-stpts{margin:8px auto 0;max-width:400px;padding:8px 10px;background:rgba(15,23,42,.55);border:1px solid #334155;border-radius:8px;font-size:12px;color:#cbd5e1;line-height:1.4;}' +
    '.afk-stpts-hd{font-size:11px;color:#94a3b8;margin-bottom:5px;}' +
    '.afk-stpts-row{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline;padding:3px 0;border-top:1px solid rgba(51,65,85,.5);}' +
    '.afk-stpts-row:first-of-type{border-top:none;}' +
    '.afk-stpts-row b{min-width:2.6em;color:#e2e8f0;font-weight:700;}' +
    '.afk-stpts-tot{color:#fbbf24;font-weight:700;margin-left:auto;}';
  (document.head || document.documentElement).appendChild(st);

  // updateUI 可能還沒定義(遊戲腳本載入順序) → 輪詢幾次掛上
  var tries = 0;
  (function tryHook() {
    if (hook()) {
      buildBreakdown();
      console.log('[AFK-statpts] hooks OK — 能力值分解（始/升/藥/總，不含裝備）已掛上。');
      return;
    }
    if (++tries < 40) setTimeout(tryHook, 250);
    else console.warn('[AFK-statpts] 找不到 updateUI,能力值分解停用。');
  })();
})();

}catch(e){try{console.error("[pack] afk-statpts.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-statlist.js */
/* ============================================================================
 * afk-statlist.js — 「能力」分頁條列式：拿掉經典背景圖，改成放大好點的卡片版面
 *
 * 上游的「能力」分頁是一張 400×825 的經典資訊欄底圖(assets/ui/能力.webp),
 * 六大能力/詳細能力/狀態全部用絕對定位貼在圖上,字級跟 ± 按鈕都跟著圖縮(2.x cqw),
 * 手機上又小又難點。本外掛比照背包條列式的思路,把同一份 DOM 重新排版:
 *   ・六大能力:2 欄卡片,能力名稱(原本印在背景圖裡)用 CSS ::before 補回來,
 *     ± 按鈕放大到好按的尺寸。
 *   ・詳細能力:左右兩張卡片(近戰/遠程 | 魔法/抗性),字級拉到 14px。
 *   ・狀態(增益)與重置配點列改為一般卡片,不再釘在圖的固定位置。
 *
 * 作法:以 CSS 為主——給 #tab-stats 加一個 class,整套規則都掛在它底下;
 *   DOM 結構、id(dt-*)、核心的 updateUI/配點流程完全不動。
 *   唯一的 JS 是包 updateUI 後幫「按下去不會有反應的 ± 按鈕」加一個灰化 class 與說明(不攔點擊),
 *   並在每個能力值上掛「基本值＋其他加成」的說明(title)。
 *   關閉外掛(或本檔沒載到)= class 不加,原版圖面原封不動。
 *   afk-statpts 的「點數來源」區塊插在 shell 後面,不受影響。
 *
 * 掛接:在 index.html 的 </body> 前 <script src="afk-statlist.js">。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'statlist', name: '能力面板條列式', group: '遊戲介面', def: true,
      desc: '「能力」分頁改成大字卡片，數字看得比較清楚'
    });
    if (!AFK_TOGGLES.enabled('statlist')) return;
  }

  var CARD = 'background:#0f172a;border:1px solid #334155;border-radius:8px;';
  var css = [
    '#tab-stats.afk-sl{align-items:stretch !important;}',
    '#tab-stats.afk-sl .ability-window-shell{background:none;aspect-ratio:auto;height:auto;max-width:560px;width:100%;margin:0 auto;overflow:visible;container-type:normal;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 6px;padding:8px 8px 14px;box-sizing:border-box;}',

    /* ── 六大能力(2 欄 × 3 列;名稱原本印在背景圖裡,用 ::before 補回) ──
       ± 欄用 auto:按鈕平常是 .hidden,固定寬會讓窄面板(桌機分頁區約 300px)爆版
       min-height 撐到「有按鈕」那一版的高度(按鈕 30 ＋ 上下 padding 12 ＋ 邊框 2),
       否則卡片會隨 ±(.hidden 切換)忽高忽低 */
    '#tab-stats.afk-sl .ability-primary-control{position:static;width:auto;height:auto;min-height:44px;box-sizing:border-box;min-width:0;grid-template-columns:auto auto minmax(0,1fr) auto;gap:4px;' + CARD + 'padding:6px 8px;font:600 16px/1 Arial,"Microsoft JhengHei",sans-serif;text-shadow:none;white-space:nowrap;}',
    '#tab-stats.afk-sl .ability-primary-control::before{grid-column:1;grid-row:1;font:700 14px/1 "Microsoft JhengHei",Arial,sans-serif;white-space:nowrap;}',
    '#tab-stats.afk-sl .ability-primary-str::before{content:"力量"}',
    '#tab-stats.afk-sl .ability-primary-dex::before{content:"敏捷"}',
    '#tab-stats.afk-sl .ability-primary-con::before{content:"體質"}',
    '#tab-stats.afk-sl .ability-primary-int::before{content:"智力"}',
    '#tab-stats.afk-sl .ability-primary-wis::before{content:"精神"}',
    '#tab-stats.afk-sl .ability-primary-cha::before{content:"魅力"}',
    '#tab-stats.afk-sl .ability-primary-control > span{grid-column:3;}',
    '#tab-stats.afk-sl .ability-primary-control .alloc-minus{grid-column:2;grid-row:1;}',
    '#tab-stats.afk-sl .ability-primary-control .alloc-plus{grid-column:4;grid-row:1;}',
    '#tab-stats.afk-sl .ability-primary-control button{width:32px;height:30px;font:700 17px/1 Arial,sans-serif;border-radius:6px;}',
    /* 按不動的 ±(＋滿上限、−退到底):核心 adjAlloc 會安靜吞掉,這裡至少讓玩家看得出來 */
    '#tab-stats.afk-sl .ability-primary-control button.afk-sl-cap{filter:grayscale(1);opacity:.4;cursor:not-allowed;}',
    '#tab-stats.afk-sl .ability-primary-control button.afk-sl-cap:hover{border-color:#71644d;filter:grayscale(1);}',
    '#tab-stats.afk-sl .ability-primary-str{grid-column:1;grid-row:1}',
    '#tab-stats.afk-sl .ability-primary-dex{grid-column:1;grid-row:2}',
    '#tab-stats.afk-sl .ability-primary-con{grid-column:1;grid-row:3}',
    '#tab-stats.afk-sl .ability-primary-int{grid-column:2;grid-row:1}',
    '#tab-stats.afk-sl .ability-primary-wis{grid-column:2;grid-row:2}',
    '#tab-stats.afk-sl .ability-primary-cha{grid-column:2;grid-row:3}',

    /* ── 詳細能力(兩張全寬卡片直列;面板本身不寬,硬排兩欄會擠爆) ── */
    '#tab-stats.afk-sl .ability-detail-column{position:static;left:auto;top:auto;width:auto;height:auto;display:block;' + CARD + 'padding:8px 12px;font:500 14px/1.4 "Microsoft JhengHei",Arial,sans-serif;text-shadow:none;}',
    '#tab-stats.afk-sl .ability-detail-left{grid-column:1/-1;grid-row:4}',
    '#tab-stats.afk-sl .ability-detail-right{grid-column:1/-1;grid-row:5}',
    '#tab-stats.afk-sl .ability-detail-column > div{grid-template-columns:1fr auto;min-height:auto;padding:3px 0;}',
    '#tab-stats.afk-sl .ability-detail-column span{padding-left:0;overflow:visible;}',
    '#tab-stats.afk-sl .ability-detail-column strong{height:auto;padding-right:0;font:600 14px/1.2 Arial,sans-serif;}',
    '#tab-stats.afk-sl .ability-detail-column .ability-magic-crit-dmg span{top:0;}',
    '#tab-stats.afk-sl .ability-detail-column > .ability-detail-spacer{height:10px;}',

    /* ── 狀態(增益)卡片 ── */
    '#tab-stats.afk-sl .ability-buffs{position:static;left:auto;top:auto;width:auto;height:auto;grid-column:1/-1;' + CARD + 'padding:8px 12px;overflow:visible;font:600 13.5px/1.6 "Microsoft JhengHei",Arial,sans-serif;text-shadow:none;}',
    '#tab-stats.afk-sl .ability-buffs:empty{display:none;}',

    /* ── 重置配點(原版是壓在圖上的 overlay;:not(.hidden) 免得把收起狀態撐開) ──
       配點中(is-respec)六大能力改單欄直排:面板窄,2 欄塞不下「− 值 ＋」;配點列固定排最上面 */
    '#tab-stats.afk-sl.is-respec .ability-window-shell{grid-template-columns:1fr;}',
    '#tab-stats.afk-sl.is-respec .ability-primary-control{grid-column:1 !important;grid-row:auto !important;}',
    '#tab-stats.afk-sl.is-respec .ability-detail-left,#tab-stats.afk-sl.is-respec .ability-detail-right{grid-column:1;grid-row:auto;}',
    '#tab-stats.afk-sl .ability-respec-overlay{grid-column:1/-1;}',
    '#tab-stats.afk-sl .ability-respec-overlay:not(.hidden){position:static;inset:auto;pointer-events:auto;grid-row:1;display:flex;flex-direction:column;gap:8px;background:#1b1610;border:1px solid #8b7446;border-radius:8px;padding:10px 12px;}',
    '#tab-stats.afk-sl .ability-respec-points{position:static;left:auto;top:auto;width:auto;height:auto;justify-content:flex-start;font:700 18px/1 Arial,sans-serif;}',
    '#tab-stats.afk-sl .ability-respec-points::before{content:"剩餘點數：";font:600 14px/1 "Microsoft JhengHei",Arial,sans-serif;color:#cfc7b7;margin-right:4px;}',
    '#tab-stats.afk-sl .ability-respec-actions{position:static;left:auto;top:auto;width:auto;min-height:0;padding:0;border:none;background:none;box-shadow:none;font:500 13.5px/1.5 "Microsoft JhengHei",Arial,sans-serif;gap:8px;}',
    '#tab-stats.afk-sl .ability-respec-actions > div{gap:12px;}',
    '#tab-stats.afk-sl .ability-respec-actions button{min-width:96px;padding:9px 16px;font:700 15px/1 "Microsoft JhengHei",Arial,sans-serif;border-radius:6px;}',

    /* ── 極窄螢幕(<340px):六大能力也改單欄直排 ── */
    '@media (max-width:339px){',
    '#tab-stats.afk-sl .ability-window-shell{grid-template-columns:1fr;}',
    '#tab-stats.afk-sl .ability-primary-str,#tab-stats.afk-sl .ability-primary-dex,#tab-stats.afk-sl .ability-primary-con,#tab-stats.afk-sl .ability-primary-int,#tab-stats.afk-sl .ability-primary-wis,#tab-stats.afk-sl .ability-primary-cha{grid-column:1;grid-row:auto;}',
    '#tab-stats.afk-sl .ability-detail-left,#tab-stats.afk-sl .ability-detail-right{grid-column:1;grid-row:auto;}',
    '}'
  ].join('\n');

  /* ── 按不動的 ± 灰化＋說明 ──
     核心 adjAlloc/adjBonusStat 的上限是「自然值(base+配點+萬能藥,不含裝備/buff) < __afkAllocCap()」
     (一般 60、轉生 200、經典 35;回憶蠟燭重配也一樣,補丁 patchRespecCap),滿了就什麼都不做、也不給訊息。
     這裡補視覺＋說明(title,手機長按由 afk-touchtip 顯示;按下去也在系統訊息說一次),不攔點擊。
     ⚠️ 上限不可寫死 60:轉生角色自然值 60～199 還能配,寫死會把按得動的＋灰掉(玩家回報:智力＋灰掉不能點)。
     ＋:一般狀態比 naturalStat;蠟燭重置中核心比的是「Lv1 基礎＋草稿」,而那個值就是 updateUI
        剛寫進 #dt-<s> 的數字,直接讀(textContent 不觸發 layout)最不會跟核心算法走鐘。
     −:只有重置中才出現,核心條件是「草稿 > 0」→ 顯示值退到職業起始值(createBase)就按不動。
     能力值那格的 title:基本值(出生＋配點＋萬能藥)＋其他加成(裝備、套裝、遺物、buff、血盟、勝者的榮耀…)＝面板數字;
        超過能力值上限(一般 100、轉生 200)時另外說超過的點數算不算。 */
  var STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  var NAME = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '精神', cha: '魅力' };
  // 轉生後超過上限的部分仍算進這些公式(afk-rebirth 的 useRaw);其他能力超過上限沒有效果
  var OVER_USE = { str: '近距離傷害、命中、爆擊', dex: '遠距離傷害、命中、爆擊', int: '魔法傷害、命中、爆擊、額外魔法點數' };
  var btns = null;      // s -> { ctl, plus, minus }(靜態 DOM,查一次重用)
  var lastSig = null;

  function n0(o, s) { return (o && Number(o[s])) || 0; }
  function naturalOf(s) {
    if (typeof naturalStat === 'function') return naturalStat(s);
    return n0(player.base, s) + n0(player.alloc, s) + n0(player.panacea, s);
  }
  function allocCap() { try { if (typeof window.__afkAllocCap === 'function') return window.__afkAllocCap(); } catch (e) {} return 60; }
  function attrCap() { try { if (typeof window.__afkAttrCap === 'function') return window.__afkAttrCap(); } catch (e) {} return 100; }
  function totalOf(s) {   // 面板上的總值(含超過上限、被夾掉的部分);沒有轉生外掛就是 d[s]
    try { if (typeof window.__afkStatTotal === 'function') return window.__afkStatTotal(s); } catch (e) {}
    return n0(player.d, s);
  }
  function capText(s, cap, respecOn) { return NAME[s] + (respecOn ? '已達上限 ' : '的基本值（出生＋配點＋萬能藥）已達上限 ') + cap; }
  function valueText(s, nat, tot, aCap) {
    var add = tot - nat, t = '基本值 ' + nat + (add >= 0 ? '＋其他加成 ' + add : '－' + (-add)) + '＝' + tot;
    if (tot > aCap) {
      // 夾上限之後才加的(套裝、席琳夢域的魅力)照樣有效 → 沒效果的只有被夾掉的那段
      var over = tot - aCap, lost = Math.min(over, tot - Math.max(aCap, n0(player.d, s))), reb = !!(player.rebirth > 0);
      t += '，能力值上限 ' + aCap + '：超過的 ' + over + ' 點' + (reb && OVER_USE[s] ? '仍算進' + OVER_USE[s]
        : (lost < over ? '中 ' + lost + ' 點' : '') + '沒有效果');
    }
    if (s === 'int') { var nx = intNext(tot, aCap); if (nx) t += '。' + nx; }
    return t;
  }
  // 智力的魔法傷害／額外魔法點數是階梯表(js/01 getIntMagicDmg/getIntExtraMp):不是每 1 點都加,
  //   轉生後 100 以上照 80→100 那段延伸＝每 2 點 +1(afk-rebirth)。玩家回報「智力 +1 魔法傷害沒增加」→ 說還差幾點。
  //   查表用「戰鬥實際拿去查的值」:沒轉生夾在 100、轉生夾在 200,超過 200 的部分轉生後照算(夾上限前的總值)。
  var INT_FX = [['getIntMagicDmg', '魔法傷害'], ['getIntExtraMp', '額外魔法點數']];
  function intNext(tot, aCap) {
    var reb = !!(player.rebirth > 0), cur = reb ? tot : Math.min(tot, aCap), parts = [], same = null;
    INT_FX.forEach(function (f) {
      var fn = window[f[0]]; if (typeof fn !== 'function') return;
      var v0 = fn(cur);
      for (var n = 1; n <= 30; n++) {
        if (!reb && cur + n > aCap) return;   // 沒轉生：超過上限不會再加
        var dv = fn(cur + n) - v0;
        if (dv > 0) { parts.push([n, f[1] + ' +' + dv]); return; }
      }
    });
    if (!parts.length) return '';
    if (parts.length === 2 && parts[0][0] === parts[1][0]) return '再 ' + parts[0][0] + ' 點智力：' + parts[0][1] + '、' + parts[1][1];
    return parts.map(function (x) { return '再 ' + x[0] + ' 點智力：' + x[1]; }).join('；');
  }

  // updateUI 戰鬥中每秒被叫上百次 → 用簽章短路,值沒變就零 DOM 返回
  function syncCaps(tab) {
    if (typeof player === 'undefined' || !player || !player.base || !player.d) return;
    var respecOn = tab.classList.contains('is-respec');
    // 重置中的下限＝該職業起始值;讀不到 createBase 就不灰化 −(維持原樣,不亂猜)
    var floors = null;
    if (respecOn && typeof createBase !== 'undefined' && player.cls) floors = createBase[player.cls] || null;
    var cap = allocCap(), aCap = attrCap();
    var vals = [], nats = [], tots = [], sig = (respecOn ? 'r' : 'n') + (floors ? player.cls : '') + '|' + cap + '|' + aCap + '|' + (player.rebirth > 0 ? 1 : 0) + (player.classicMode ? 'c' : '');
    for (var i = 0; i < STATS.length; i++) {
      var k = STATS[i], el = respecOn ? document.getElementById('dt-' + k) : null;
      var nat = naturalOf(k), tot = respecOn ? 0 : totalOf(k);
      var v = respecOn ? (parseInt(el && el.textContent, 10) || 0) : nat;
      vals.push(v); nats.push(nat); tots.push(tot); sig += '|' + v + ',' + tot;
    }
    if (sig === lastSig) return;
    lastSig = sig;
    if (!btns) {
      btns = {};
      STATS.forEach(function (s) {
        var ctl = tab.querySelector('.ability-primary-' + s);
        btns[s] = { ctl: ctl, plus: ctl && ctl.querySelector('.alloc-plus'), minus: ctl && ctl.querySelector('.alloc-minus') };
      });
    }
    STATS.forEach(function (s, i) {
      var b = btns[s], capped = vals[i] >= cap;
      if (b.plus) {
        b.plus.classList.toggle('afk-sl-cap', capped);
        var pt = capped ? capText(s, cap, respecOn) : '';
        if (pt) b.plus.title = pt; else b.plus.removeAttribute('title');
      }
      if (b.minus) b.minus.classList.toggle('afk-sl-cap', !!floors && vals[i] <= (floors[s] || 0));
      if (b.ctl) {
        var vt = (respecOn || player.classicMode) ? '' : valueText(s, nats[i], tots[i], aCap);   // 經典模式能力值只有角色本身（其他加成全封印），不用說明
        if (vt) b.ctl.title = vt; else b.ctl.removeAttribute('title');
      }
    });
  }

  // 11-17：手機版的能力面板沒有灰化按鈕 → 直接包 adjAlloc：配點已達上限時一定說一次原因
  if (typeof window.adjAlloc === 'function' && !window.adjAlloc.__afkCapMsg) {
    var oAdj = window.adjAlloc;
    var fAdj = function (s, dir) {
      try {
        var resp = false; try { resp = !!_respec; } catch (e) {}
        if (!resp && dir > 0 && (player.bonus || 0) > 0 && !player.classicMode && naturalOf(s) >= allocCap() && typeof logSys === 'function') {
          var now = Date.now(); if (!fAdj._t || now - fAdj._t > 800) { fAdj._t = now;
            logSys('<span class="text-amber-300">' + capText(s, allocCap(), false) + (allocCap() >= 200 ? '' : '（轉生後上限 200）') + '，配不上去；剩下的 ' + player.bonus + ' 點可以配到其他能力。</span>'); }
        }
      } catch (e) {}
      return oAdj.apply(this, arguments);
    };
    fAdj.__afkCapMsg = true; window.adjAlloc = fAdj;
  }
  // 按到已滿的＋:核心什麼都不做,這裡在系統訊息說一次為什麼(不攔點擊,核心照樣自己擋)
  function onCapClick(e) {
    var b = e.target && e.target.closest && e.target.closest('.alloc-plus.afk-sl-cap');
    if (!b || !b.title || typeof logSys !== 'function' || (window.adjAlloc && window.adjAlloc.__afkCapMsg)) return;   // adjAlloc 已經說過
    try { logSys('<span class="text-amber-300">' + b.title + '。</span>'); } catch (err) {}
  }

  function hookUpdateUI(tab) {
    if (typeof window.updateUI !== 'function') return false;
    if (window.updateUI.__afkStatlist) return true;
    var orig = window.updateUI;
    window.updateUI = function () {
      var r = orig.apply(this, arguments);
      if (typeof catchupActive === 'function' && catchupActive()) return r;   // 離線補跑期間畫面沒人看
      try { syncCaps(tab); } catch (e) {}
      return r;
    };
    window.updateUI.__afkStatlist = true;
    return true;
  }

  function init() {
    var tab = document.getElementById('tab-stats');
    if (!tab || !tab.querySelector('.ability-window-shell')) {
      console.warn('[AFK-statlist] 找不到能力分頁的 DOM(#tab-stats/.ability-window-shell),條列式停用。');
      return;
    }
    var st = document.createElement('style');
    st.id = 'afk-statlist-css';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
    tab.classList.add('afk-sl');
    tab.addEventListener('click', onCapClick, true);

    var tries = 0;
    (function tryHook() {
      if (hookUpdateUI(tab)) { try { syncCaps(tab); } catch (e) {} return; }
      if (++tries < 40) setTimeout(tryHook, 250);
      else console.warn('[AFK-statlist] 找不到 updateUI,配點上限灰化停用(版面照常)。');
    })();

    console.log('[AFK-statlist] hooks OK — 能力分頁已改為條列式版面。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-statlist.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-autobuy.js */
/*
 * afk-autobuy.js — 外掛自動購買:在「自動買銀箭」下方加一個「外掛」框,提供
 *   ② 自動購買魔法卷軸(魔法屏障) (原版只有自動「施放」、沒有自動「補貨」,卷軸用完屏障就斷)
 *
 * 設計:完全不改原作者程式碼。
 *   - UI:把一個自製框注入到原設定面板「自動買銀箭」那張卡片下方(找 #set-auto-buy-arrow 定位)。
 *   - 邏輯:包住全域 tick(),每隔幾 tick 檢查庫存,低於門檻就照原版商店價買一批補滿。
 *           「補庫存」而非攔截消耗點 → 遊戲原本的消耗邏輯(屏障施放)一直有貨可用。
 *   - 離線:js/offline.js(核心離線結算)是「迴圈呼叫真正的 tick()」,故本檔掛在 tick 上 →
 *           正常與離線共用同一套邏輯,自動一致,不必為離線另寫。離線(state.ff)時不寫日誌避免洗頻。
 *   - 設定持久化:原版存檔只記內建的 set-* 勾選;本檔兩個勾選「依存檔位(currentSlot)分開」存
 *     localStorage(afk_autobuy_<key>_<slot>),每個角色各自獨立。localStorage 是唯一真實來源、
 *     購買判斷直接讀它(不靠勾選框 DOM,避免離線結算在 loadGame 內就開跑 tick 時勾選框尚未同步的時序問題);
 *     勾選框只是 UI 鏡射:change 時寫回該 slot、進遊戲(loadGame/startGame)時依該 slot 還原。
 *
 * 優雅降級:缺核心全域(tick/player/shopPrice/gainItem)或找不到注入點 → console.warn 後安靜停用,不影響遊戲。
 * 純包 tick + 自注 DOM,無「必須命中的原作者 DOM 掛點」(設定面板找不到只是不注入 UI),故不列入 smoke-hooks。
 */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('autobuy')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為


  var SCROLL_ID = 'scroll_magicbarrier';  // 魔法卷軸(魔法屏障):商店單買,單價 = DB.items 的 p(1500)
  var SCROLL_MIN = 3;                      // 低於這個量就補
  var SCROLL_REFILL = 5;                   // 每次補到手 5 張

  var CHECK_EVERY = 10;                    // 每 10 tick(約 1 秒)檢查一次,夠用又省

  var LS_PREFIX = 'afk_autobuy_';          // 實際鍵為 afk_autobuy_<base>_<slot>(per 存檔位)

  // ----- 自我檢查:核心全域都在才啟用 -------------------------------------
  if (typeof window.tick !== 'function' ||
      typeof window.shopPrice !== 'function' ||
      typeof window.gainItem !== 'function') {
    console.warn('[AFK-autobuy] 缺少核心全域(tick/shopPrice/gainItem),外掛自動購買停用。');
    return;
  }

  // 依存檔位分開的設定鍵 / 讀寫(有選到存檔位即有效,不綁格數;currentSlot 由原作設成真實格號)
  function validSlot() { var n = +currentSlot; return Number.isInteger(n) && n >= 1; }
  function prefKey(base) { return LS_PREFIX + base + '_' + currentSlot; }
  // 🚀 偏好快取:prefOn 每次查 localStorage(同步 IO)很貴,tick 迴圈裡定期打。本外掛是唯一寫入者
  //   (prefSet 同步更新快取),快取鍵含存檔位,切角色自然分開。多分頁同開同角極端情境下另一頁改設定
  //   本頁要重整才吃到——可接受(原本 UI 勾選狀態也不跨頁同步)。
  var _prefCache = {};
  function prefOn(base) {
    if (!validSlot()) return false;
    var k = base + '_' + currentSlot;
    if (k in _prefCache) return _prefCache[k];
    var v; try { v = localStorage.getItem(prefKey(base)) === '1'; } catch (e) { v = false; }
    _prefCache[k] = v;
    return v;
  }
  function prefSet(base, on) { try { if (validSlot()) { localStorage.setItem(prefKey(base), on ? '1' : '0'); _prefCache[base + '_' + currentSlot] = !!on; } } catch (e) {} }

  function invCount(id) {
    var c = 0, inv = (typeof player !== 'undefined' && player && player.inv) ? player.inv : [];
    for (var i = 0; i < inv.length; i++) if (inv[i] && inv[i].id === id) c += (inv[i].cnt || 1);
    return c;
  }

  // 安靜時(離線結算 state.ff)不寫日誌,避免補跑數千 tick 洗頻
  function buyLog(msg) {
    try { if (typeof state !== 'undefined' && state && state.ff) return; if (typeof logSys === 'function') logSys(msg); } catch (e) {}
  }

  function autoBuyCheck() {
    if (typeof player === 'undefined' || !player) return;


    if (prefOn('magicbarrier') && invCount(SCROLL_ID) < SCROLL_MIN) {
      var def = (typeof DB !== 'undefined' && DB.items) ? DB.items[SCROLL_ID] : null;
      if (def) {
        var sCost = shopPrice(def.p) * SCROLL_REFILL;
        if (player.gold >= sCost) {
          player.gold -= sCost;
          gainItem(SCROLL_ID, SCROLL_REFILL, true, true);
          buyLog('自動花費 ' + sCost + ' 金幣補充了 ' + SCROLL_REFILL + ' 張魔法卷軸(魔法屏障)。');
        }
      }
    }
  }

  // ----- 包住 tick:正常與離線(離線=迴圈呼叫 tick)共用 --------------------
  // 🚀 快轉(state.ff)時降頻 ×10(每 100 拍=遊戲 10 秒檢查一次):卷軸消耗速度慢,10 秒內見底
  //   再補完全來得及;invCount 每次全背包掃兩趟,離線補跑 86 萬拍時降頻省下 90% 的掃描。
  var _tick = window.tick;
  window.tick = function () {
    var r = _tick.apply(this, arguments);
    try {
      var every = (state.ff ? CHECK_EVERY * 10 : CHECK_EVERY);
      if (typeof state !== 'undefined' && state && (state.ticks % every === 0)) autoBuyCheck();
    } catch (e) {}
    return r;
  };
  // ⚡ 供 js/offline.js(核心)的「混合快速結算」在不跑 tick 的快速段呼叫(肉/魔法卷軸見底時補貨,行為與線上一致)
  window.__afkAutobuyCheck = autoBuyCheck;

  // ----- 注入「外掛」框到設定面板「自動買銀箭」卡片下方 -------------------
  function injectUI() {
    if (document.getElementById('afk-autobuy-box')) return true;
    var anchor = document.getElementById('set-auto-buy-arrow');
    if (!anchor) return false;
    var card = anchor.closest('.bg-slate-800');
    if (!card || !card.parentNode) return false;

    var box = document.createElement('div');
    box.id = 'afk-autobuy-box';
    box.className = 'bg-slate-800 p-3 rounded-lg border border-amber-600';
    box.innerHTML =
      '<div class="text-sm text-amber-400 mb-2 border-b border-slate-700 pb-1 font-bold">🔌 外掛</div>' +
      '<div class="flex flex-col gap-2 text-sm">' +
        '<label class="cursor-pointer flex items-center gap-2"><input type="checkbox" id="set-auto-buy-magicbarrier" class="w-4 h-4"><span class="text-cyan-300">自動購買魔法卷軸(魔法屏障)（' + SCROLL_REFILL + '）</span></label>' +
      '</div>';
    card.parentNode.insertBefore(box, card.nextSibling);

    bindChange('set-auto-buy-magicbarrier', 'magicbarrier');
    restoreForSlot();   // 注入當下若已在遊戲中(熱重載/外掛後載)也立即還原該角色設定
    return true;
  }

  // 勾選框改動 → 寫回「目前存檔位」的設定(localStorage 是真實來源)
  function bindChange(id, base) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', function () { prefSet(base, el.checked); });
  }

  // 進到某角色時,把勾選框 UI 同步成該存檔位存的設定
  function restoreForSlot() {
    var s = document.getElementById('set-auto-buy-magicbarrier');
    if (s) s.checked = prefOn('magicbarrier');
  }

  // 載入存檔 / 新建角色後,currentSlot 已確定 → 還原該角色的勾選 UI
  ['loadGame', 'startGame'].forEach(function (fn) {
    if (typeof window[fn] === 'function') {
      var orig = window[fn];
      window[fn] = function () {
        var r = orig.apply(this, arguments);
        try { restoreForSlot(); } catch (e) {}
        return r;
      };
    }
  });

  function init() {
    if (!injectUI()) console.warn('[AFK-autobuy] 找不到設定面板的「自動買銀箭」(#set-auto-buy-arrow),UI 未注入(自動購買邏輯仍會運作)。');
    console.log('[AFK-autobuy] hooks OK — 外掛自動購買(魔法卷軸)已啟用(設定依存檔位分開)。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-autobuy.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-training.js */
/*
 * afk-training.js — 木人場外掛
 *
 * 在遊戲「⚙️ 自動化」面板加一顆「🥊 木人場」入口。進去後：
 *  - 選 1~5 隻怪（每隻可不同，預設第 1 格妖魔 orc），用 select+input 篩選挑選。
 *  - 可選「世界模式」（一般／席琳的世界／瘋狂的席琳世界）：重用原作 applySherineBuff 對訓練怪
 *    套用席琳強度（AC/MR/命中/減傷＋怪傷×2/×3 旗標），數值永遠與遊戲一致、作者改倍率自動跟上。
 *  - 可勾「召喚骷髏」：死靈之書的骷髏只在「擊殺」時喚起，而木人場的怪打不死＝永遠沒有擊殺 → 不補這一手
 *    就永遠量不到骷髏的輸出。做法是缺額時呼叫原作的 necroBookOnKill（走原本那條路，不自己造骷髏）。
 *  - 怪打不死、玩家/傭兵/寵物/召喚物/城堡護衛也都打不死，跑「真實戰鬥」量輸出。
 *  - 旁邊 HUD 兩個檢視：「👥 來源」＝玩家／每個傭兵／每隻寵物／每種召喚物 各自的 DPS 長條圖，
 *    「🎯 目標」＝打在每隻訓練怪身上的 DPS；上方永遠是總 DPS（平均與近 10 秒即時）。
 *  - 「重新計算」＝重算角色數值(calcStats)＋重置怪＋DPS 歸零。
 *
 * 隊員（玩家/傭兵/寵物/召喚物/城堡護衛）打不死的做法：**不灌血量**，在會致死的那一步之前把 HP 補回牠自己的
 * 真實上限（見 HP_GUARDS）。灌大的血量會讓「跟血量掛勾」的機制算出荒謬結果，滿血則是合法狀態。
 *
 * 原理（一招同時做到打不死＋全傷害涵蓋）：訓練怪血量設成天文數字，每個 tick 結束量牠
 * 掉了多少血＝這拍受到的總傷害，再補回去。因為所有傷害（普攻/法術/連射/出血中毒/傭兵/
 * 反擊…）最終都是扣怪的 curHp，只量血量變化就涵蓋全部來源，免去逐一 hook 數十個扣血點。
 * 即死類特效會直接 killMob → 故另外包 killMob 在木人場內攔截復活。
 *
 * 來源拆帳：核心 js/03 本來就把傷害分成 玩家／每個傭兵／寵物總桶／召喚總桶（本圖效率統計用），
 * 每拍取這四類的增量即可；寵物與召喚要再拆成「每種」，則借核心仇恨制的 threatWrap（每個實體
 * 的一次攻擊各自包一個快照視窗）逐實體量。兩邊對不起來的殘量進「其他」列，確保各列相加＝總傷害。
 *
 * 全部 monkey-patch 全域函式、不動 index.html 遊戲碼。原作者更新只需把 <script> 貼回。
 */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('training')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為

  // ---- 依賴檢查（缺了優雅降級，不弄壞遊戲） --------------------------------
  // 注意：mapState/DB/state/player/TICK_MS 在 index.html 是 let/const，不會掛上 window（只有 var/function 會），
  // 但裸名可跨 script 存取（共用全域語彙環境）；故資料全域一律用裸名，被包裝的函式才用 window.*
  function ready() {
    return typeof mapState !== 'undefined' && typeof DB !== 'undefined' && DB.mobs &&
      typeof uid === 'function' && typeof newMobStatus === 'function' &&
      typeof renderMobs === 'function' && typeof tick === 'function' &&
      typeof killMob === 'function' && typeof killPlayer === 'function' &&
      typeof calcStats === 'function';
  }

  var TRAIN_MAP = 'afk_dummy';       // 獨立 map id：不可用 'training'——那是原作既有的新手地圖「新兵修練場」(有怪池)，會撞號
  var TRAIN_BG = 'assets/area/1920x1080/新兵修練場.jpg';   // 木人場固定背景（主題相符；用上游現行 1920x1080 版，資產可純鏡像）
  // 訓練怪的天文血量。這是量測本身的地基，不能拿掉：怪一旦會在拍中被打死，(a) 溢殺的傷害會被核心
  // 的歸因夾成 0（那正是野外 DPS 不準的主因），(b) 我方把牠救回來時核心那一段視窗會反過來算成 0 傷害，
  // 來源拆帳整段消失。⚠️ 代價要知道：怪身上「看最大 HP 百分比」的機制會失真——已知有
  // 遺物即死 proc 的 hpBelow（低於 N% 才觸發）與 隱蔽的死亡草葉 instakillFull（滿血才觸發），
  // 以及頭目每 5 秒回最大 HP 的 0.5~2.5%（後者已在 processMobStatusTick 包裝處理掉）。
  // 隊伍那一側（玩家/傭兵/寵物/召喚物）刻意不用這招，改成「判定前補到真實上限」，見 HP_GUARDS。
  var TRAIN_HP = 1e9;
  var DEFAULT_MOB = 'orc';           // 妖魔
  var WINDOW_TICKS = 100;            // 即時 DPS 視窗 = 100 tick = 10 秒
  var HUD_W = 268;                   // HUD 寬度（要塞得下長條圖的 名稱／長條／數字 三欄;名稱欄要放得下「夥伴·小黑 Lv.30」這種長度）
  var SLOTS_KEY = 'afk_training_slots';
  var POS_KEY = 'afk_training_hudpos';   // HUD 拖曳後的位置記憶
  var MODE_KEY = 'afk_training_mode';    // 世界模式記憶（各存檔位各一組，同 slots）
  var NOMP_KEY = 'afk_training_nomp';    // 「MP 不消耗」記憶（同上）
  var SKELE_KEY = 'afk_training_skele';  // 「召喚骷髏」記憶（同上）
  var VIEW_KEY = 'afk_training_hudview'; // HUD 檢視分頁記憶（來源／目標）
  // 來源分類的排序與顏色：顏色沿用原版「本圖效率統計」那張圖，兩邊看起來才是同一套東西
  var SRC_ORD = { player: 0, ally: 1, pet: 2, summon: 3, other: 4 };
  var SRC_COLOR = { player: '#38bdf8', ally: '#fbbf24', pet: '#4ade80', summon: '#c084fc', other: '#94a3b8' };

  var slots = [DEFAULT_MOB, null, null, null, null];   // 各格選的怪 id  （無 active 旗標：是否在木人場一律以 inTrain()＝map===TRAIN_MAP 判斷）
  var worldMode = 'normal';              // 'normal' | 'sherine' | 'mad' | 'dream'（席琳夢域鏡）| 'dim'（次元裂縫）
  var dreamImm = false;                  // 夢域鏡一般怪出生 10 秒隨機免疫（勾「照實戰」才套）
  var DIMM_KEY = 'afk_training_dreamimm';
  var okMode = function (v) { return (v === 'sherine' || v === 'mad' || v === 'dream' || v === 'dim'); };
  // MP 不消耗（玩家／傭兵／寵物一起，三者一致）。預設關＝測到的是真實消耗下的輸出；
  // 勾起來才是「無限藍」的爆發上限，適合純比裝備／比寵物。
  // ⚠ 核心沒有「擊殺回魔」這回事（查過 killMob：跟擊殺有關的回復只有遺物頭盔的 killHealHp，回 HP 不回 MP）。
  //   野外撐得住是因為「怪死掉到下一隻出現之間沒目標＝不放招，自然回魔照跑」＋升級補滿；
  //   木人場一直有目標所以淨消耗快得多。故補 MP 只能是明確的選項，不能假裝在模擬野外。
  var noMp = false;
  // 🦴 召喚骷髏（死靈之書）。骷髏是「擊殺時喚起」的，而木人場的怪打不死＝一次擊殺都不會發生 → 不勾就
  // 永遠看不到骷髏、也就量不到牠的輸出。勾了之後在缺額時直接呼叫原作的 necroBookOnKill：喚不喚得起來、
  // 階級、上限、傷害全部仍由核心決定（我們不自己造骷髏，作者改設計自動跟上）。離場時只收回「在木人場
  // 多召出來的那幾隻」，進場前就跟著的留著——木人場的產物不外溢到野外。
  var skele = false;
  // 11-13（Ping）：單人進場（傭兵不進場）、怪物會掉血（照實際 HP 扣、最低鎖在 1 HP，不會死）
  var solo = false, hpDrop = false;
  var SOLO_KEY = 'afk_training_solo', HPDROP_KEY = 'afk_training_hpdrop';
  var benched = null;   // 單人進場時暫時收起來的傭兵（離場、存檔時放回）
  function topOf(m) { return hpDrop ? Math.max(1, Number(m.hp) || 1) : TRAIN_HP; }
  var skeleBefore = null;            // 進場前既有骷髏的 uid 集合（離場時據此分辨哪些是木人場召的）
  var backup = null;                 // 進場前的狀態（離場還原用）
  var dps = null;                    // { startTick, perUid:{uid:累計傷害}, window:[每tick總傷害] }
  var src = null;                    // 來源拆帳 { cum:{key:{name,kind,dmg}}, window:[{key:每tick傷害}] }
  var srcSnap = null;                // 開拍前核心 _dps 各桶讀數（收拍取增量）
  var entTick = null;                // 這拍 threatWrap/summonTick 逐實體量到的傷害 {key:{name,kind,dmg}}
  var petUids = null;                // 這拍出戰寵物的 uid 集合（用來分辨實體是寵物還是召喚物）
  var midDrain = null;               // 這拍在「頭目回血前」就先收走的傷害 {uid:量}（見 processMobStatusTick 包裝）
  var hudView = 'src';               // 'src'（來源）｜'mob'（目標）
  var hudTickAcc = 0;                // HUD 更新節流計數
  var MOB_OPTS = null;               // [{id,n,lv}] 排序後的怪清單

  function tickMs() { return (typeof TICK_MS !== 'undefined') ? TICK_MS : 100; }

  // ---- 怪物選項清單（依等級、名稱排序） -----------------------------------
  function buildMobOpts() {
    MOB_OPTS = Object.keys(DB.mobs).map(function (id) {
      var d = DB.mobs[id];
      return { id: id, n: d.n || id, lv: d.lv || 0 };
    }).sort(function (a, b) { return (a.lv - b.lv) || a.n.localeCompare(b.n, 'zh-Hant'); });
  }

  // 🔒 木人場效果的「唯一判準」：純看人在不在木人場假地圖（mapState.current === TRAIN_MAP）。**零旗標、唯一真實來源就是地圖**。
  //    一旦玩家用遊戲自身的回村/地圖選單離開（mapState.current 變了），inTrain() 立即為 false，
  //    所有效果（玩家不死/怪不死/不出怪/換背景）同時失效 → 絕對不可能外溢到一般地圖（正常圖 id 永遠不是 afk_dummy）。
  function inTrain() { return typeof mapState !== 'undefined' && mapState && mapState.current === TRAIN_MAP; }
  function hudShown() { var h = document.getElementById('m-train-hud'); return !!h && h.style.display !== 'none'; }   // 取代 active 旗標當「有沒有訓練 session 要收尾」的判斷(純看 HUD 是否還開著)

  // 收尾木人場模式（不導頁）：清掉殘留的 _train 假怪、收 HUD。供「玩家自行離開木人場地圖」時自動呼叫。
  function deactivate() {
    worldRestore();
    if (typeof mapState !== 'undefined' && mapState.mobs) {
      for (var i = 0; i < mapState.mobs.length; i++) { if (mapState.mobs[i] && mapState.mobs[i]._train) mapState.mobs[i] = null; }
    }
    dismissExtraSkeletons();
    skeleBefore = null;
    unbench();
    closeHud();
  }

  // ---- 單人進場：傭兵暫時收起來（離場、存檔時放回，存檔永遠帶著原本的傭兵）----
  function applySolo() {
    if (!player) return;
    if (solo && !benched) { benched = player.allies || []; player.allies = []; }
    else if (!solo && benched) unbench();
    try { if (typeof window.calcStats === 'function') window.calcStats(); } catch (e) {}
    try { if (typeof window.updateUI === 'function') window.updateUI(); } catch (e) {}
  }
  function unbench() {
    if (!benched) return;
    if (player && (!player.allies || !player.allies.length)) player.allies = benched;
    benched = null;
    try { if (typeof window.calcStats === 'function') window.calcStats(); } catch (e) {}
  }
  if (typeof window.saveGame === 'function') {
    var _origSaveTrain = window.saveGame;
    window.saveGame = function () {
      if (!benched || !player) return _origSaveTrain.apply(this, arguments);
      var cur = player.allies; player.allies = benched;
      try { return _origSaveTrain.apply(this, arguments); } finally { player.allies = cur; }
    };
    try { (0, eval)('saveGame = window.saveGame'); } catch (e) {}
  }

  // ---- DPS 量測：包住 tick ------------------------------------------------
  var _origTick = window.tick;
  window.tick = function () {
    // 玩家沒按「離開」、改用遊戲自身回村/地圖選單離開木人場 → 自動收尾（避免 HUD 殘留;假怪 changeMap 已清）
    if (!inTrain() && hudShown()) deactivate();
    if (!inTrain() && player && player.afkTrainWorld) worldRestore();
    if (!inTrain()) { if ((brkExt || brkField) && brk) brkTick(); return _origTick.apply(this, arguments); }
    // 開拍前：把訓練怪補滿，記下基準（以 uid 為 key，避免死亡輸送帶換格錯亂）
    var before = {};
    var i, m, mobs = mapState.mobs;
    for (i = 0; i < mobs.length; i++) {
      m = mobs[i];
      if (m && m._train) { if (!hpDrop) m.curHp = TRAIN_HP; else if (!(m.curHp >= 1)) m.curHp = 1; m._dead = false; before[m.uid] = m.curHp; }
    }
    var allies = (player && player.allies) || [];
    srcTickBegin();
    brkTick();
    for (i = 0; i < mobs.length; i++) { m = mobs[i]; if (m && m._train && m.__brkHp) m.__brkDec = 0; }
    midDrain = {};
    _origTick.apply(this, arguments);
    // 收拍後：量每隻掉血＝這拍受到的傷害，累計後補回
    var tickTotal = 0;
    mobs = mapState.mobs;
    for (i = 0; i < mobs.length; i++) {
      m = mobs[i];
      if (m && m._train) {
        var base = (before[m.uid] != null) ? before[m.uid] : topOf(m);
        var drain = (base - m.curHp) + (midDrain[m.uid] || 0);   // 加回怪物階段開始前就先收走的那段（見 processMobStatusTick 包裝）
        // 11-18：改成「這一拍每一下扣血的總和」——原本用拍頭拍尾的差，拍中間怪物自己回血（每秒最大 HP 的 0.1%＝木人 100 萬）會被抵掉，DPS 少算
        if (m.__brkHp) drain = m.__brkDec;
        if (drain > 0) { dps.perUid[m.uid] = (dps.perUid[m.uid] || 0) + drain; tickTotal += drain; }
        if (hpDrop) m.curHp = Math.max(1, Math.min(topOf(m), Number(m.curHp) || 0)); else m.curHp = TRAIN_HP;
        m._dead = false;
        // 傷害飄字(09-vfx-render 的 _vfxQueueDmg)是「tick 結束後 flushTickRender 才取樣 curHp、用跨幀差反推傷害」。
        // 木人場已在這裡把 curHp 補回 TRAIN_HP→若不處理,flush 取樣到的差是 0、永遠不飄字(DPS 仍準,那是上面自己量的)。
        // 解法:把特效層基準 _vfxHp 墊成「補滿值＋這拍傷害」→ flush 取樣時 差值=這拍真實傷害 → 每拍跳一個總傷數字。
        m._vfxHp = m.curHp + drain;
      }
    }
    dps.window.push(tickTotal);
    if (dps.window.length > WINDOW_TICKS) dps.window.shift();
    // 玩家打不死：收拍補滿（被打才會觸發反擊/居合，故不在開拍前補）
    if (player.hp < player.mhp) player.hp = player.mhp;
    player.dead = false;
    if (noMp && player.mp < player.mmp) player.mp = player.mmp;   // 「MP 不消耗」勾了才補（玩家/傭兵/寵物同一個開關，見 noMp）
    if (skele) keepSkeletons();
    // 🤝 傭兵收拍補滿（同玩家）：curHp/MP 回實際上限供顯示；清掉萬一殘留的倒地旗標與復活冷卻
    for (i = 0; i < allies.length; i++) { var _a = allies[i]; if (!_a) continue; _a.curHp = _a.mhp; if (noMp && _a.mp < _a.mmp) _a.mp = _a.mmp; if (_a._downed) { _a._downed = false; _a._reviveCd = 0; } }
    topUpMinions();
    srcTickCommit();
    if ((++hudTickAcc % 3) === 0) refreshHud();   // 節流：每 3 拍刷一次 HUD
  };

  // ---- 🛡️ 隊員（傭兵／寵物／召喚物／城堡護衛）在木人場打不死 ---------------------------
  //   做法：**不把血量灌大**，而是在「會扣血、可能致死的那一步」進去之前，先把該隊員的 HP 補回
  //   牠自己的真實上限；事後再補一道保險（萬一單一擊就超過滿血）。
  //   為什麼不灌大：血量一旦是天文數字，任何「跟血量掛勾」的機制都會算出荒謬結果——訓練怪那邊
  //   就實際踩過（頭目回血＝最大HP的 0.5~2.5%，血量灌到十億時一次回幾百萬直接補滿，把那一拍
  //   打進去的傷害整段抹掉、DPS 憑空少快兩成）。「滿血」是遊戲裡本來就存在的合法狀態，灌大的不是；
  //   之後上游再長出多少百分比血量、低血觸發的技能，都不會因為木人場而算錯。
  //   ⚠️ 補的是「自己的上限」還有另一個好處：寵物 HP 會被寫進共用桶(localStorage)、召喚物 HP 在
  //      玩家存檔裡，補到上限不管什麼時候被存到都無害。
  function petMax(p) { return (typeof window.petMhpEff === 'function') ? window.petMhpEff(p) : (p.mhp || 1); }
  function petMmp(p) { return (p.mmp || 0) + (((typeof window.petDerive === 'function' && window.petDerive(p)) || {}).mmpBonus || 0); }   // 含防具「精神」加成的有效 MP 上限（同 petsTick）
  function ownMax(e) { return e.mhp || 0; }
  // [核心函式名, 隊員在第幾個參數, 血量欄位, 上限算法]——怪物打到隊員的所有入口（含 DoT 與反射壁）
  var HP_GUARDS = [
    ['enemyAttackPet', 1, 'hp', petMax], ['applyMobMagicToPet', 2, 'hp', petMax],
    ['enemyAttackSummon', 1, 'hp', ownMax], ['applyMobMagicToSummon', 2, 'hp', ownMax],
    ['enemyAttackAlly', 1, 'curHp', ownMax], ['applyMobMagicToAlly', 2, 'curHp', ownMax],
    ['processAllyStatusTick', 0, 'curHp', ownMax], ['reflectWallOnDamage', 3, 'curHp', ownMax],
    ['enemyAttackGuard', 1, 'hp', ownMax], ['applyMobMagicToGuard', 2, 'hp', ownMax]   // 🏰 城堡護衛自成一套入口，不在寵物／召喚那幾支裡
  ];
  HP_GUARDS.forEach(function (g) {
    var name = g[0], at = g[1], hpKey = g[2], maxOf = g[3];
    var orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () {
      var e = arguments[at], mx;
      if (!inTrain() || !e || typeof e !== 'object') return orig.apply(this, arguments);   // reflectWallOnDamage 打玩家時第 4 個參數是 null
      mx = maxOf(e);
      if (!(mx > 0)) return orig.apply(this, arguments);
      e[hpKey] = mx;
      // 補到滿血還是有可能被「單一擊就超過滿血」打倒（瘋狂席琳的高等怪對召喚物就會）。核心會就地
      // 標成倒地並寫一行戰鬥訊息——我們下一行就把牠扶起來，那行訊息是假的，會讓人以為還在一直死。
      // 死亡訊息是「標成倒地之後才寫的那一行」（其餘傷害訊息都在標記之前）→ 用這個時序把它濾掉，
      // 不必去比對訊息內容（上游改字也不會失效）。
      var r, prevLog = window.logCombat;
      if (typeof prevLog === 'function') window.logCombat = function () { if (e._downed) return; return prevLog.apply(this, arguments); };
      try { r = orig.apply(this, arguments); } finally { window.logCombat = prevLog; }
      if (e._downed) {
        e._downed = false; e._reviveCd = 0; e._diedAt = 0; e._animAct = null; e[hpKey] = mx;
        if (typeof window.renderSummonPanel === 'function') window.renderSummonPanel(true);   // 倒地那一瞬間核心已把面板畫成死掉的樣子，扶起來後要再畫一次
        if (typeof window.renderGuardPanel === 'function') window.renderGuardPanel(true);
        if (typeof window.renderSquadPanel === 'function') window.renderSquadPanel();
      }
      return r;
    };
  });
  // 寵物的持續傷害(_petStatusTick)是直接扣血、不經上面那些入口 → 倒地判定的唯一出口 _petDown 再補一道
  if (typeof window._petDown === 'function') {
    var _origPetDown = window._petDown;
    window._petDown = function (p) {
      if (inTrain() && p) { p.hp = petMax(p); return; }
      return _origPetDown.apply(this, arguments);
    };
  }
  // 護衛同理：_guardDown 是牠唯一的倒地出口（上面兩支打完會呼叫它），擋在這裡連「倒下了，30 秒後歸隊」
  // 那行訊息都不會寫出去
  if (typeof window._guardDown === 'function') {
    var _origGuardDown = window._guardDown;
    window._guardDown = function (s) {
      if (inTrain() && s) { s.hp = s.mhp || 1; return; }
      return _origGuardDown.apply(this, arguments);
    };
  }

  function petsOut() { return (typeof window.petsOutList === 'function') ? (window.petsOutList() || []) : []; }
  function eachSummon(fn) {
    var lists = [], i, j;
    if (typeof window.summonV2List === 'function') lists.push(window.summonV2List());          // 玩家的召喚術/造屍術/屬性精靈
    if (typeof window.necroSkeletonList === 'function') lists.push(window.necroSkeletonList()); // 死靈之書的骷髏
    var allies = (player && player.allies) || [];                                              // 傭兵各自的召喚物（不走 mercSummonList：它會濾掉倒地的，那正是要救起來的那些）
    for (i = 0; i < allies.length; i++) { if (allies[i] && allies[i].summon) lists.push([allies[i].summon]); }
    // 玩家迷魅(player.summon)不在此：核心設計上牠不進受害者池、本來就不會死
    for (i = 0; i < lists.length; i++) { var L = lists[i] || []; for (j = 0; j < L.length; j++) { if (L[j]) fn(L[j]); } }
  }
  // 收拍把寵物／召喚物補回上限：一來帶著倒地狀態走進木人場的也會被扶起來，二來血不會停在低點
  // （低血會去喝隊長的治癒藥水、缺貨還會自動買藥花金幣——在測 DPS 的地方不該發生）。
  function topUpMinions() {
    var outs = petsOut(), i, p, mx;
    for (i = 0; i < outs.length; i++) {
      p = outs[i]; if (!p) continue;
      if (p._downed) { p._downed = false; p._reviveCd = 0; p._animAct = null; p._statuses = window.newMobStatus(); }
      mx = petMax(p);
      if (p.hp < mx) p.hp = mx;
      if (noMp && p.mp < petMmp(p)) p.mp = petMmp(p);   // 「MP 不消耗」勾了才補（同玩家/傭兵）
    }
    eachSummon(function (s) {
      if (s._downed) { s._downed = false; s._diedAt = 0; s._animAct = null; }
      if ((s.mhp || 0) > 0 && s.hp < s.mhp) s.hp = s.mhp;
    });
    // 城堡護衛：帶著倒地狀態走進木人場的也扶起來（_reviveAt 是核心的 30 秒歸隊排程，一併清掉）
    var guards = (player && player.guardsV2) || [];
    for (i = 0; i < guards.length; i++) {
      var g = guards[i]; if (!g) continue;
      if (g._downed) { g._downed = false; g._diedAt = 0; g._reviveAt = 0; g._animAct = null; }
      if ((g.mhp || 0) > 0 && g.hp < g.mhp) g.hp = g.mhp;
    }
  }

  // ---- 🦴 召喚骷髏（死靈之書）：木人場沒有擊殺，缺額時替核心補一次「擊殺事件」 --------
  //   刻意呼叫核心的 necroBookOnKill 而不是自己 push 一隻骷髏：條件（有沒有裝書、學了沒、自動施放
  //   開了沒）、階級、上限、數值全部留在核心那一份，作者改設計時木人場自動跟上。
  function necroMax() { return (typeof NECRO_SKELETON_MAX !== 'undefined') ? NECRO_SKELETON_MAX : 6; }   // 頂層 const 不掛 window → 裸名讀
  function necroLive() {
    if (typeof window.necroSkeletonList !== 'function') return null;
    return window.necroSkeletonList().filter(function (s) { return s && !s._downed && (s.hp || 0) > 0; });
  }
  // 玩家或任一傭兵現在能不能靠死靈之書喚起骷髏（＝necroBookOnKill 會不會有動作）
  function necroReady() {
    if (typeof window.necroBookPassiveEnabled !== 'function' || typeof player === 'undefined' || !player) return false;
    if (window.necroBookPassiveEnabled(player)) return true;
    var allies = player.allies || [], i;
    for (i = 0; i < allies.length; i++) { if (allies[i] && window.necroBookPassiveEnabled(allies[i])) return true; }
    return false;
  }
  function keepSkeletons() {
    if (typeof window.necroBookOnKill !== 'function') return;
    var live = necroLive();
    if (!live || live.length >= necroMax()) return;
    if (!necroReady()) return;   // 沒書／沒學／沒開自動：先問過再呼叫，免得每拍白跑那段全隊回復
    var m = null, mobs = mapState.mobs, i;
    for (i = 0; i < mobs.length; i++) { if (mobs[i] && mobs[i]._train && mobs[i].race !== '建築') { m = mobs[i]; break; } }
    if (!m) return;   // 五格全選建築類：核心本來就不會因為打建築而喚起骷髏，這裡照樣不給
    window.necroBookOnKill(m);
  }
  // 收回「木人場召出來的」骷髏（進場前就跟著的留著）。離場與中途取消勾選都走這裡。
  function dismissExtraSkeletons() {
    // skeleBefore 是 null＝這不是一趟木人場（沒記到進場前的名單）→ 一隻都不能動：分不出誰是誰的時候
    // 全部清掉，會把玩家在野外辛苦召的骷髏一起收走。
    if (!skeleBefore || typeof window.necroSkeletonList !== 'function') return;
    var list = window.necroSkeletonList(), removed = 0, i, s;
    for (i = list.length - 1; i >= 0; i--) {
      s = list[i];
      if (!s || !skeleBefore[s.uid]) { list.splice(i, 1); removed++; }
    }
    if (removed && typeof window.renderSummonPanel === 'function') window.renderSummonPanel(true);
  }

  // ---- 📊 來源拆帳（玩家／每個傭兵／每種寵物·召喚物） ------------------------
  //   玩家與傭兵：核心 js/03 的 _dps 桶本來就逐傭兵分開記（原版「本圖效率統計」那張圖的資料源），
  //   每拍取增量即可，不必自己重做一套歸因。_dps 是 let 宣告→不在 window 上，用裸名讀。
  //   寵物與召喚：核心只有 pet／summon 兩個總桶 → 借 threatWrap／summonTick（每個實體的一次攻擊
  //   各自包一個快照視窗）逐實體量，再依名字併成「每種」一列。
  //   兩邊的差額（走不到上面兩條的來源，如寵物的中毒出血 DoT、幻術立方）進「其他」列——
  //   寧可有一列說不清楚，也不要讓各列相加對不上總 DPS。
  function coreDps() { return (typeof _dps !== 'undefined' && _dps) ? _dps : null; }
  function grow(now, before) { var d = (now || 0) - (before || 0); return d > 0 ? d : 0; }   // 中途被玩家按「重置」→ 桶歸零，增量以 0 計
  function resetSrc() { src = { cum: {}, window: [] }; srcSnap = null; entTick = null; }

  function srcTickBegin() {
    entTick = {}; petUids = {};
    var outs = petsOut(), i;
    for (i = 0; i < outs.length; i++) { if (outs[i] && outs[i].uid != null) petUids[outs[i].uid] = 1; }
    var c = coreDps();
    if (!c) { srcSnap = null; return; }
    var a = {}; for (var k in c.allies) a[k] = (c.allies[k] && c.allies[k].dmg) || 0;
    srcSnap = { player: c.player || 0, pet: c.pet || 0, summon: c.summon || 0, allies: a };
  }

  // 寵物**逐隻**分開（最多 4 隻、各自等級與裝備不同 → 木人場就是拿來看「哪隻打比較痛」的），
  // 召喚物則依名字併成**每種**（同種可能六七隻，一隻一列會把清單灌爆又無從分辨）。
  function petRowName(p) { return '夥伴·' + (p.name || p.form || '寵物') + ' Lv.' + (p.lv || 1); }
  function creditEnt(ent, amt) {
    if (!entTick || !ent || !(amt > 0)) return;
    var key, row;
    if (ent.uid != null && petUids && petUids[ent.uid]) {
      key = 'pet:' + ent.uid;
      row = entTick[key] || (entTick[key] = { name: petRowName(ent), kind: 'pet', dmg: 0 });
    } else {
      var form = ent.form || ent.n || '召喚物';
      key = 'sum:' + form;
      row = entTick[key] || (entTick[key] = { name: '召喚·' + form, kind: 'summon', dmg: 0 });
    }
    row.dmg += amt;
  }

  function srcTickCommit() {
    if (!src) return;
    var row = {};
    function seat(key, name, kind) {   // 佔一列（還沒有輸出也先列出來）
      var r = src.cum[key] || (src.cum[key] = { name: name, kind: kind, dmg: 0 });
      r.name = name;   // 傭兵改名／換人、寵物升級時名字跟著更新
      return r;
    }
    function put(key, name, kind, amt) {
      if (!(amt > 0)) return;
      row[key] = (row[key] || 0) + amt;
      seat(key, name, kind).dmg += amt;
    }
    var c = coreDps(), minion = 0, k, i;
    // 出戰的寵物一律先佔一列：沒打出傷害的那隻也要看得到（0 也是資訊），不能整列消失
    var outs = petsOut();
    for (i = 0; i < outs.length; i++) { if (outs[i] && outs[i].uid != null) seat('pet:' + outs[i].uid, petRowName(outs[i]), 'pet'); }
    if (c && srcSnap) {
      put('player', '玩家', 'player', grow(c.player, srcSnap.player));
      for (k in c.allies) {
        var rec = c.allies[k]; if (!rec) continue;
        put('ally:' + k, '傭兵·' + (rec.name || '傭兵'), 'ally', grow(rec.dmg, srcSnap.allies[k]));
      }
      minion = grow(c.pet, srcSnap.pet) + grow(c.summon, srcSnap.summon);
    }
    var entSum = 0;
    for (k in entTick) { entSum += entTick[k].dmg; put(k, entTick[k].name, entTick[k].kind, entTick[k].dmg); }
    put('other', '其他', 'other', minion - entSum);
    src.window.push(row);
    if (src.window.length > WINDOW_TICKS) src.window.shift();
  }

  // 逐實體量：包住核心「各實體攻擊各包一個仇恨快照視窗」的 threatWrap（寵物/召喚術/造屍術/精靈/骷髏/城堡護衛都走它）
  if (typeof window.threatWrap === 'function') {
    var _origThreatWrap = window.threatWrap;
    window.threatWrap = function (ent, fn) {
      if (!inTrain() || !entTick || typeof window._dpsSnap !== 'function') return _origThreatWrap.apply(this, arguments);
      var snap = window._dpsSnap();
      var r = _origThreatWrap.apply(this, arguments);
      creditEnt(ent, window._dpsDealt(snap));
      return r;
    };
  }
  // 舊制單體召喚（玩家迷魅／傭兵的召喚物）走 summonTick，沒有 threatWrap → 自己包一個視窗
  if (typeof window.summonTick === 'function') {
    var _origSummonTick = window.summonTick;
    window.summonTick = function (sm) {
      if (!inTrain() || !entTick || typeof window._dpsSnap !== 'function') return _origSummonTick.apply(this, arguments);
      var snap = window._dpsSnap();
      var r = _origSummonTick.apply(this, arguments);
      creditEnt(sm, window._dpsDealt(snap));
      return r;
    };
  }
  // ---- 🩹 別讓頭目的自我回血吃掉這拍的傷害：包住 processMobStatusTick ---------
  //   核心「頭目每 5 秒恢復最大 HP 的 0.5~2.5%」對訓練怪＝一次回幾百萬（血量是天文數字）→ 直接補滿，
  //   那一拍在此之前打進去的傷害就被抹平、收拍量不到（實測會整整少掉快兩成，且完全看不出來）。
  //   那段回血緊接在 processMobStatusTick 之後、且條件是「curHp < hp」→ 在這裡先把已掉的血收走並補滿，
  //   回血條件就不成立，一滴傷害都不會漏；收拍的量測再接手剩下的部分。
  //   ⚠️ 只對木人場假怪、且只在 midDrain 存在（＝木人場的那一拍）時動作，一般地圖完全不經過。
  if (typeof window.processMobStatusTick === 'function') {
    var _origProcessMobStatusTick = window.processMobStatusTick;
    window.processMobStatusTick = function (m) {
      var pre = (m && m._train) ? (Number(m.curHp) || 0) : 0;
      var r = _origProcessMobStatusTick.apply(this, arguments);
      if (midDrain && m && m._train && hpDrop) {   // 掉血模式：怪照常回血（畫面上看得到），但回的量從量測裡扣回來，DPS 不受影響
        var g = (Number(m.curHp) || 0) - pre;
        if (g > 0) midDrain[m.uid] = (midDrain[m.uid] || 0) + g;
      } else if (midDrain && m && m._train) {
        var d = TRAIN_HP - m.curHp;
        if (d > 0) { midDrain[m.uid] = (midDrain[m.uid] || 0) + d; m.curHp = TRAIN_HP; }
      }
      return r;
    };
  }

  // ---- 怪打不死：包住 killMob（順帶擋即死）；僅木人場假怪生效 ----------------
  var _origKillMob = window.killMob;
  window.killMob = function (idx) {
    if (inTrain()) {
      var m = mapState.mobs[idx];
      if (m && m._train) { if (hpDrop && midDrain && (Number(m.curHp) || 0) < 1) midDrain[m.uid] = (midDrain[m.uid] || 0) + (1 - (Number(m.curHp) || 0)); m.curHp = hpDrop ? 1 : TRAIN_HP; m._dead = false; return; }   // 不結算獎勵、不移除；掉血模式鎖在 1 HP
    }
    return _origKillMob.apply(this, arguments);
  };

  // ---- 11-02 02:56（玩家：木人場一進去怪就死掉）----------------------------------
  //   ① 受僱於別人的角色：核心每 2 秒把傭兵送回安全區，木人場也被當成野外 → 一進去就被送回村、木人消失。木人場沒有收益，傭兵也可以進來測。
  //   ② 遺物的即死（粉碎鎚、死亡草葉…）會一直打在永遠滿血的木人上，日誌刷「立即死亡」。木人不吃即死。
  if (typeof window.enforceMercenarySafeArea === 'function') {
    var _oEMS = window.enforceMercenarySafeArea;
    window.enforceMercenarySafeArea = function () { if (inTrain()) return false; return _oEMS.apply(this, arguments); };
  }
  if (typeof window.tryInstakill === 'function') {
    var _oIK = window.tryInstakill;
    window.tryInstakill = function (m) { if (inTrain() && m && m._train) return false; return _oIK.apply(this, arguments); };
  }

  // ---- 木人場不自動出怪：包住 spawnMob（我方怪直接造實例、不走它，故不受影響） ----
  if (typeof window.spawnMob === 'function') {
    var _origSpawnMob = window.spawnMob;
    window.spawnMob = function () {
      if (inTrain()) return;
      return _origSpawnMob.apply(this, arguments);
    };
  }

  // ---- 木人場禁止瞬移：包住 doTeleport（清空 mapState.mobs＝連訓練假怪一起清掉）與瞬移卷軸的 useItem。
  //   自動化的「遇BOSS自動逃離」與「自動瞬移找BOSS(傳送控制戒指)」都會在木人場成立——找BOSS那條的條件是
  //   「場上沒有BOSS就瞬移」，而訓練假怪多半不是BOSS → 進場沒幾秒就把假怪整批清光（看起來像怪被打死/消失），
  //   還會白吃卷軸（有勾自動購買就一直買）。原作的排除清單（村莊/攻城/純BOSS房/軍王之室/傲慢/裂痕/遺忘之島）
  //   認不得木人場這張外掛地圖，故在此擋掉：木人場本來就不需要換場。
  if (typeof window.doTeleport === 'function') {
    var _origDoTeleport = window.doTeleport;
    window.doTeleport = function () {
      if (inTrain()) return;
      return _origDoTeleport.apply(this, arguments);
    };
  }
  if (typeof window.useItem === 'function') {
    var _origUseItem = window.useItem;
    window.useItem = function (uidv) {
      if (inTrain() && player && player.inv) {
        var it = player.inv.find(function (i) { return i && i.uid === uidv; });
        if (it && it.id === 'scroll_teleport') return;   // 不消耗卷軸、不清場（自動與手動皆擋）
      }
      return _origUseItem.apply(this, arguments);
    };
  }
  // ---- 木人場禁止迷魅術：成功時原作直接把該怪從場上拿掉（mapState.mobs[idx]=null·js/07 mEff='charm'），
  //   不經 killMob → 繞過上面的「怪打不死」攔截，訓練怪會少一隻。迷魅術是手動技（type:'manual'），
  //   唯一入口是 manualCast；擋在這裡即可（不扣 MP、不變僕人）。
  if (typeof window.manualCast === 'function') {
    var _origManualCast = window.manualCast;
    window.manualCast = function (skId) {
      if (inTrain()) {
        var sk = (typeof DB !== 'undefined' && DB.skills) ? DB.skills[skId] : null;
        if (sk && sk.mEff === 'charm') {
          if (typeof window.logSys === 'function') window.logSys('<span class="text-amber-300">木人場內無法使用迷魅術（會把訓練用的怪帶走）。</span>');
          return;
        }
      }
      return _origManualCast.apply(this, arguments);
    };
  }

  // ---- 玩家打不死：包住 killPlayer。**只看地圖 mapState.current === TRAIN_MAP**（不靠 active 旗標）：
  //   最穩——人在木人場就絕不會死(連被秒殺也是),旗標若殘留也不影響;正常地圖 id 永遠不是 afk_dummy → 攔截絕不洩到一般遊戲(在外面照常會死)。
  var _origKillPlayer = window.killPlayer;
  window.killPlayer = function () {
    if (typeof mapState !== 'undefined' && mapState && mapState.current === TRAIN_MAP) {
      player.dead = false;
      player.hp = player.mhp;
      if (player.statuses) { player.statuses.poison = 0; player.statuses.burn = 0; player.statuses.scald = 0; player.statuses.bleed = 0; }
      return;
    }
    return _origKillPlayer.apply(this, arguments);
  };

  // ---- 木人場固定背景：包住 applyAreaBackground（它在每次 UI 更新都會跑，會洗掉 inline 背景） ----
  //   TRAIN_BG 是 1920×580 條狀圖 → 比照作者 area-fit 地圖：backgroundSize:contain + 加 area-fit class，
  //   怪物才會用「現在版本」的尺寸(填滿戰鬥區、腳齊底)。少了 area-fit 會退回舊的固定 224px 尺寸。
  if (typeof window.applyAreaBackground === 'function') {
    var _origApplyBg = window.applyAreaBackground;
    window.applyAreaBackground = function () {
      if (inTrain()) {
        var bv = document.getElementById('battle-view');
        if (bv) { bv.style.backgroundImage = 'url("' + TRAIN_BG + '")'; bv.style.backgroundSize = 'contain'; bv.classList.add('area-fit'); bv.classList.add('has-bg'); }   // area-fit→怪物用現在尺寸;boss 邊緣不裁的修正在 css/style.css(通用,非木人場特例)
        return;
      }
      return _origApplyBg.apply(this, arguments);
    };
  }

  // ---- 離場還原用：進場前真實 mapState 的全鍵快照(backup.ms),exitTraining 用它把 mapState 換回去。
  //   ⚠ 刻意「不」去包 saveGame：木人場是暫態地圖,就算存到 afk_dummy/假怪也無害——loadGame 會強制回村
  //   (setMapSelectors(回村)+changeMap(true) 整個重置地圖與怪),離線收益則由 js/offline.js(核心)偵測 afk_dummy 直接不結算。
  //   (包 saveGame 是高風險做法,曾把存檔寫壞成 Lv.1 null,故改走「不擋存檔+讀檔回村+離線略過」這條更安全的路。) ----
  var SAFE_MS = { current: 'town_kent', mobs: [null, null, null, null, null], targetIdx: -1, spawnAt: [null, null, null, null, null], forceBoss: false, suppressSiegeBoss: false };
  function swapAllKeys(target, src) {            // 用 src 的鍵完全覆蓋 target（含刪掉多出來的鍵）；離場還原用
    var k;
    for (k in target) { if (!(k in src)) delete target[k]; }
    for (k in src) target[k] = src[k];
  }

  // 出生序：核心 getTarget() 是「_born 最小＝在場上最久」的怪自動鎖定，缺這個欄位的怪一隻都選不上
  //   （比較是嚴格 <、bestBorn 初值 Infinity → 全員 Infinity 時回 null）→ 玩家與傭兵整場不出手，
  //   只剩持續傷害型增益與召喚物在打。跟核心 spawnMob 共用同一個全域序號。
  function nextBorn() {
    try { if (typeof _mobBornSeq !== 'undefined') return ++_mobBornSeq; } catch (e) { /* 核心沒這個全域→走下面的後備 */ }
    return ++bornFallback;
  }
  var bornFallback = 0;

  // ---- 造訓練怪 -----------------------------------------------------------
  function spawnTrainingMobs() {
    mapState.mobs = [null, null, null, null, null];
    // 選怪格 #1~#5 直接對應「畫面左→右」第 1~5 個位置:畫面渲染序是 [0,3,1,4,2](五怪前後排,見 js renderMobs),
    // 故把第 i 格的怪擺進 mobs[RENDER_ORDER[i]]。這樣 #2 不會跑到正中、選格編號=畫面位置、不跳來跳去。
    var RENDER_ORDER = [0, 3, 1, 4, 2];
    for (var i = 0; i < slots.length; i++) {
      var id = slots[i];
      if (!id || !DB.mobs[id]) continue;
      var base = DB.mobs[id];
      var inst = Object.assign({}, base, {
        hp: hpDrop ? Math.max(1, Number(base.hp) || 1) : TRAIN_HP, curHp: hpDrop ? Math.max(1, Number(base.hp) || 1) : TRAIN_HP, uid: window.uid(),
        _magCd: {}, justHit: false, st: window.newMobStatus(),
        _born: nextBorn(), _bornMs: Date.now(),   // 欄位對齊核心 spawnMob（_born 是自動鎖定目標的依據，見上）
        _train: true, _slotLabel: i
      });
      if (base.hard && typeof window.initHardSkin === 'function') window.initHardSkin(inst);
      mapState.mobs[RENDER_ORDER[i]] = inst;
    }
    applyWorldMode();
    mapState.targetIdx = -1;   // 不自己指定:設 -1 讓遊戲 getTarget() 自動瞄(挑 _born 最小的→選怪格 #1,同一般地圖挑最早出生的那隻)
    if (typeof window.renderMobs === 'function') window.renderMobs();
  }

  // ---- 世界模式（席琳／瘋狂席琳）強度：重用原作 applySherineBuff ----------------
  //   原作函式讀 player.sherineWorld / player.sherineMad 旗標 → 呼叫前暫時設成所選模式、
  //   finally 立刻還原（同步執行、中間不可能存檔）。數值單一事實來源在原作，作者改倍率自動跟上。
  //   恩賜（applySherineGrace）是隨機 ×10 事件，量測要穩定 → 刻意不套。
  // 夢域鏡／次元裂縫（Ping 11-18 16:48）：在木人場裡暫時把角色的世界換成所選的（怪物出生的強化、你這邊的面板與傷害懲罰都照真的算），
  //   離開木人場（或重新整理後第一個不在木人場的時刻）換回原本的世界。地圖侵蝕、光蝕、王的斬殺線在木人場不算（afk-dimrift 看 __afkTrainIn）。
  //   原本的世界存在 player.afkTrainWorld（存檔中途也帶著，之後一定換得回來）。
  function worldSet() {
    if (!player || (worldMode !== 'dream' && worldMode !== 'dim')) return;
    if (!player.afkTrainWorld) player.afkTrainWorld = { sw: !!player.sherineWorld, sm: !!player.sherineMad, sd: !!player.sherineDream, dim: !!(player.afkDimRift && player.afkDimRift.on), hadDim: !!player.afkDimRift };
    player.sherineWorld = true; player.sherineMad = true; player.sherineDream = true;
    if (worldMode === 'dim') { if (!player.afkDimRift || typeof player.afkDimRift !== 'object') player.afkDimRift = { on: false }; player.afkDimRift.on = true; }
    else if (player.afkDimRift) player.afkDimRift.on = false;
    try { if (typeof window.calcStats === 'function') window.calcStats(); } catch (e) { /* ignore */ }
  }
  function worldRestore() {
    var o = player && player.afkTrainWorld; if (!o) return;
    delete player.afkTrainWorld;
    player.sherineWorld = o.sw; player.sherineMad = o.sm; player.sherineDream = o.sd;
    if (player.afkDimRift) { if (o.hadDim) player.afkDimRift.on = o.dim; else player.afkDimRift = { on: false }; }
    try { if (typeof window.calcStats === 'function') window.calcStats(); } catch (e) { /* ignore */ }
  }
  window.__afkTrainIn = function () { return inTrain(); };
  function applyWorldMode() {
    if (worldMode === 'normal') return;
    if (worldMode === 'dream' || worldMode === 'dim') {
      if (typeof window.applySherineBuff !== 'function') return;
      worldSet();
      for (var j = 0; j < mapState.mobs.length; j++) {
        var mm = mapState.mobs[j];
        if (!mm || !mm._train) continue;
        window.applySherineBuff(j);
        mm = mapState.mobs[j];
        if (!dreamImm) delete mm._reflectWall;   // 隨機免疫：勾「照實戰」才留
        if (!hpDrop) { mm.hp = TRAIN_HP; mm.curHp = TRAIN_HP; } else mm.curHp = mm.hp;
      }
      return;
    }
    if (typeof window.applySherineBuff !== 'function' || typeof player === 'undefined' || !player) return;
    var sw = player.sherineWorld, sm = player.sherineMad;
    player.sherineWorld = (worldMode === 'sherine');
    player.sherineMad = (worldMode === 'mad');
    try {
      for (var i = 0; i < mapState.mobs.length; i++) {
        var m = mapState.mobs[i];
        if (!m || !m._train) continue;
        window.applySherineBuff(i);
        if (!hpDrop) { m.hp = TRAIN_HP; m.curHp = TRAIN_HP; } else m.curHp = m.hp;   // buff 會把 HP ×3/×5：一般模式統一回木人場天文血量；掉血模式就用加強後的真實血量
      }
    } finally {
      player.sherineWorld = sw; player.sherineMad = sm;
    }
  }

  // ---- 進入木人場 ---------------------------------------------------------
  function enterTraining() {
    try { brkHook(); } catch (e) { /* ignore */ }
    if (!player || !player.cls) { alert('請先載入角色，再進木人場。'); return; }
    // 防重入：人已在木人場地圖上 → 只重擺怪+DPS歸零，絕不重抓 backup（避免把木人場狀態記成「進場前」）
    if (inTrain()) { if (worldMode !== 'dream' && worldMode !== 'dim') worldRestore(); applySolo(); if (!skele) dismissExtraSkeletons(); refillTeam(); spawnTrainingMobs(); resetDps(); closePicker(); openHud(); refreshHud(); return; }
    // 進場前：把整個 mapState 全鍵快照存起來（離場還原用，確保離開時換回真實狀態）
    var msSnap = {}; for (var bk in mapState) msSnap[bk] = mapState[bk];
    backup = { ms: msSnap };
    skeleBefore = {};   // 進場前就跟著的骷髏：離場時要留下來（在這裡記，才分得出哪幾隻是木人場召的）
    if (typeof window.necroSkeletonList === 'function') {
      window.necroSkeletonList().forEach(function (s) { if (s && s.uid != null) skeleBefore[s.uid] = 1; });
    }
    if (player.dead) { player.dead = false; player.hp = player.mhp; }
    mapState.current = TRAIN_MAP;   // ← 設了這個 inTrain() 就成立(零旗標)
    applySolo();
    mapState.mobs = [null, null, null, null, null];
    mapState.spawnAt = [null, null, null, null, null];
    mapState.forceBoss = false;
    mapState.suppressSiegeBoss = true;
    mapState.targetIdx = 0;
    spawnTrainingMobs();
    if (typeof window.calcStats === 'function') window.calcStats();
    refillTeam();   // 進場＝新的一輪，滿血滿魔起跑（省掉「回城補滿再進來」那趟）
    resetDps();
    showBattleView();
    if (typeof window.logSys === 'function') window.logSys('<span class="text-amber-300 font-bold">--- 🥊 木人場（怪打不死，量 DPS）---</span>');
    closePicker();
    openHud();
    refreshHud();
  }

  function exitTraining() {
    if (!inTrain()) return;
    // 先把 mapState 還原成進場前真實狀態 → current 不再是 afk_dummy（之後任何時點存檔都安全）
    swapAllKeys(mapState, (backup && backup.ms) ? backup.ms : SAFE_MS);
    unbench();
    deactivate();   // 清掉殘留 _train 假怪 + 收 HUD
    player.dead = false;
    if (player.hp < player.mhp) player.hp = player.mhp;
    // 回村最安全（避免非選單地圖的還原坑）
    if (typeof window.returnToTown === 'function') {
      try { window.returnToTown(); } catch (e) { /* fallback below */ }
    }
    if (mapState.current === TRAIN_MAP) {   // 理論上不會再是 afk_dummy；保留兜底
      if (typeof window.setMapSelectors === 'function') window.setMapSelectors('town_kent');
      if (typeof window.changeMap === 'function') window.changeMap(true);
    }
    if (typeof window.calcStats === 'function') window.calcStats();
    if (typeof window.updateUI === 'function') window.updateUI();
  }

  function recalc() {
    if (!inTrain()) return;
    if (typeof window.calcStats === 'function') window.calcStats();
    refillTeam();
    spawnTrainingMobs();
    resetDps();
    refreshHud();
  }

  // 開新一輪測試前把全隊 HP/MP 補滿＝等同「回城補滿再進來」，但不用真的跑一趟。
  // 這不會扭曲數字：測的仍是「滿藍起跑、之後真實消耗」那條曲線，只是省掉來回。
  function refillTeam() {
    var i;
    if (player) { player.hp = player.mhp; if (player.mp < player.mmp) player.mp = player.mmp; }
    var allies = (player && player.allies) || [];
    for (i = 0; i < allies.length; i++) { var a = allies[i]; if (!a) continue; a.curHp = a.mhp; if (a.mp < a.mmp) a.mp = a.mmp; }
    var outs = petsOut();
    for (i = 0; i < outs.length; i++) { var p = outs[i]; if (!p) continue; p.hp = petMax(p); if (p.mp < petMmp(p)) p.mp = petMmp(p); }
  }

  function resetDps() { dps = { startTick: (typeof state !== 'undefined' ? state.ticks : 0), perUid: {}, window: [] }; resetSrc(); brkReset(); }

  // ---- 📋 傷害細項（Ping 11-18 14:34）：每一下扣在木人身上的血，照「誰、用什麼打的」分開算 ----------------
  //   作法：訓練怪的 curHp 換成存取器，血量每少一次就記一筆；「用什麼打的」由外層正在跑的函式決定
  //   （普通攻擊、某個技能、共鳴、魔擊、觸發魔法、持續傷害、寵物、召喚物…，最內層優先；5 星大招這類「整段算一招」的鎖住不被內層蓋掉）。
  //   普通攻擊裡面夾帶的武器特效（雙擊、爆破…）沒有自己的函式：用同一段時間戰鬥訊息的【名稱】＋傷害數字對回去。
  //   各列相加＝木人實際掉的血（跟上面的總 DPS 同一個口徑）。
  var brk = null, CTX = [], brkExt = false;   // brkExt：木人場以外借用細項（女神單人練習，afk-finalboss）
  var brkField = false, brkFieldT0 = 0;   // 11-18 Ping：統計頁 DPS 統計點開 ▸ 時，在一般地圖也記細項（全部收起就停）
  function brkOn() { return inTrain() || brkExt || brkField; }
  function brkReset() { brk = { rows: {}, recent: [] }; }
  function whoOf(e) {
    if (!e || e === player) return '你';
    return String(e._allyName || e.n || e.name || e.nick || '傭兵');   // 11-18：跟統計頁 DPS 統計同一個名字
  }
  function petLabel(pet) { var n = ''; try { n = typeof petDisplayName === 'function' ? petDisplayName(pet) : (pet && (pet.name || pet.n)) || ''; } catch (e) { n = ''; } return '寵物' + (n ? '：' + String(n).replace(/<[^>]+>/g, '') : ''); }
  function brkAdd(who, what, d, n) {
    var k = who + '\u0001' + what, r = brk.rows[k] || (brk.rows[k] = { who: who, what: what, dmg: 0, hits: 0 });
    r.dmg += d; r.hits += (n == null ? 1 : n);
    return r;
  }
  function brkHit(d) {
    if (!brk || !(d > 0) || !brkOn()) return;
    var c = null;
    for (var i = CTX.length - 1; i >= 0; i--) { if (CTX[i].sticky) { c = CTX[i]; break; } }
    if (!c) c = CTX[CTX.length - 1] || null;
    var who = c ? c.who : '其他', what = c ? c.what : '其他（周圍效果、無法分類）';
    if (window.__afkChasing && c && c.who === '你' && c.what === '普通攻擊') what = '追擊';   // 巔峰／天賦的追擊＝再跑一次普通攻擊（afk-paragon2 設 __afkChasing）
    brkAdd(who, what, d);
    if (c && c.generic) brk.recent.push({ who: who, what: what, d: d });
  }
  function hookHp(m) {
    if (!m || m.__brkHp) return;
    var v = m.curHp;
    try {
      Object.defineProperty(m, 'curHp', { configurable: true, enumerable: true,
        get: function () { return v; },
        set: function (x) { var o = Number(v), n = Number(x); if (o > n && isFinite(o) && isFinite(n)) { m.__brkDec += o - n; brkHit(o - n); } v = x; } });
      Object.defineProperty(m, '__brkHp', { value: true, enumerable: false });
      Object.defineProperty(m, '__brkDec', { value: 0, writable: true, enumerable: false });
    } catch (e) { /* ignore */ }
  }
  // 包住打人的函式：進去時記「誰、用什麼」，出來時拿掉
  function ctxWrap(name, fn) {
    var o = window[name]; if (typeof o !== 'function' || o.__brk) return;
    var f = function () {
      if (!brkOn() || !brk) return o.apply(this, arguments);
      var c = fn.apply(null, arguments); if (!c) return o.apply(this, arguments);
      CTX.push(c);
      try { return o.apply(this, arguments); } finally { CTX.pop(); }
    };
    f.__brk = true; window[name] = f;
    try { (0, eval)(name + ' = window.' + name); } catch (e) { /* ignore */ }
  }
  function skN(id) { var sk = id && typeof id === 'object' ? id : (DB.skills && DB.skills[id]); return (sk && sk.n) || String(id || '技能'); }
  function P_(what, extra) { return function () { var c = { who: '你', what: typeof what === 'function' ? what.apply(null, arguments) : what }; if (extra) for (var k in extra) c[k] = extra[k]; return c; }; }
  function A_(what, extra) { return function (a) { var args = arguments, c = { who: whoOf(a), what: typeof what === 'function' ? what.apply(null, args) : what }; if (extra) for (var k in extra) c[k] = extra[k]; return c; }; }
  function brkHook() {
    // 玩家
    ctxWrap('playerAttack', P_('普通攻擊', { generic: true }));
    ctxWrap('dualWieldOffhandAttack', P_('副手攻擊', { generic: true }));
    ctxWrap('qiguPlayerAttack', P_('奇古獸攻擊', { generic: true }));
    ctxWrap('castSkillInner', P_(function (id) { return '技能：' + skN(id); }));
    ctxWrap('wandLightArrowProc', P_('共鳴（光箭）'));
    ctxWrap('procMoonburst', P_('月光爆裂'));
    ctxWrap('stormBuffTick', function (sk, free) { return { who: '你', what: free ? '套裝：魔女冰雪暴' : '持續傷害：' + skN(sk) }; });   // 11-20 Ping：魔女 5/5 的冰雪暴原本混在「共鳴（光箭）」裡
    ctxWrap('procMagicStrike', P_('魔擊'));
    ctxWrap('rapidfireProc', P_('連射'));
    ctxWrap('procCounter', P_('反擊'));
    ctxWrap('procIai', P_('居合'));
    ctxWrap('procCombo', P_('連擊'));
    ctxWrap('dragonExtraAttackProc', P_('龍騎士追加攻擊'));
    ctxWrap('dragonStrikeProc', P_('龍的一擊'));
    ctxWrap('dragonSlayStrikeProc', P_('屠龍的一擊'));
    ctxWrap('reboundExtraAttack', P_('反彈追加攻擊'));
    ctxWrap('witchIceLance', P_('魔女冰矛'));
    ctxWrap('bombFlowerExplode', P_('爆炎花'));
    ctxWrap('weaponSpellProc', P_('武器特效魔法'));
    ctxWrap('procWeaponSpell', P_('武器特效魔法'));
    ctxWrap('laiaWandHitProc', P_('武器特效（萊婭魔杖）'));
    ctxWrap('playerAttrMagicProc', P_('屬性附加魔法'));
    ctxWrap('procFreeMagicSkill', P_(function (t, id) { return '觸發魔法：' + skN(id); }));
    ctxWrap('cubeTick', P_('立方'));
    ctxWrap('relicAuraTick', P_('遺物光環'));
    ctxWrap('relicCharmOnHit', P_('遺物特效'));
    ctxWrap('relicFlywingDouble', P_('遺物特效（飛翼連擊）'));
    ctxWrap('illuSummonTick', A_('幻術召喚'));   // 11-18：幻覺召喚物算在主人頭上（傭兵幻術士的召喚原本被記成「你」）
    ctxWrap('__afkAttr5', P_(function (t, inst, w, proc) { var N = { fire: '爆炎流星雨', water: '寒冬冰雪暴', wind: '靈魂風暴', earth: '陷陣岩崩' }; return '5 星屬性大招：' + (N[proc && proc.ele] || '大招'); }, { sticky: true }));
    // 傭兵
    ctxWrap('allyAttackOnce', A_('普通攻擊', { generic: true }));
    ctxWrap('allyComboAttack', A_('連擊', { generic: true }));
    ctxWrap('allyDualWieldOffhandAttack', A_('副手攻擊', { generic: true }));
    ctxWrap('allyQiguAttack', A_('奇古獸攻擊', { generic: true }));
    ctxWrap('allyCastMagic', A_(function (a, sk) { return '技能：' + skN(sk); }));
    ctxWrap('allyCastPhysicalSkill', A_(function (a, sk) { return '技能：' + skN(sk); }));
    ctxWrap('allyCastCrush', A_('技能：粉碎'));
    ctxWrap('allyCastSlaughter', A_('技能：屠殺'));
    ctxWrap('allyCastMpDmg', A_('技能（MP 傷害）'));
    ctxWrap('allyProcLightArrow', A_('共鳴（光箭）'));
    ctxWrap('allyStormTick', A_(function (a, sk, free) { return free ? '套裝：魔女冰雪暴' : '持續傷害：' + skN(sk); }));
    ctxWrap('allyProcMoonburst', A_('月光爆裂'));
    ctxWrap('_allyMagicStrikeHit', A_('魔擊'));
    ctxWrap('allyRapidfire', A_('連射'));
    ctxWrap('allyTripleShot', A_('三重矢'));
    ctxWrap('allyWitchIceLance', A_('魔女冰矛'));
    ctxWrap('allyFlywingDouble', A_('遺物特效（飛翼連擊）'));
    ctxWrap('allyReactCounter', A_('反擊'));
    ctxWrap('allyReactIai', A_('居合'));
    ctxWrap('allyDarkCrit', A_('暗殺爆擊'));
    ctxWrap('allyProcWeaponSpell', A_('武器特效魔法'));
    ctxWrap('allyLaiaWandHitProc', A_('武器特效（萊婭魔杖）'));
    ctxWrap('allyAttrMagicProc', A_('屬性附加魔法'));
    ctxWrap('allyProcFreeMagicSkill', A_(function (a, t, id) { return '觸發魔法：' + skN(typeof t === 'string' ? t : id); }));
    ctxWrap('allyCubeTick', A_('立方'));
    ctxWrap('allyStormTick', A_('暴風'));
    // 寵物、召喚物、持續傷害
    var petN = function (pet) { var n = ''; try { n = typeof petDisplayName === 'function' ? petDisplayName(pet) : (pet && (pet.name || pet.n)) || ''; } catch (e) { n = ''; } return '寵物' + (n ? '：' + String(n).replace(/<[^>]+>/g, '') : ''); };
    ctxWrap('petAttackOnce', function (pet) { return { who: petN(pet), what: '寵物攻擊', generic: true }; });
    ctxWrap('petCastSkill', function (pet) { return { who: petN(pet), what: '寵物技能' }; });
    ['summonAttack', 'summonV2AttackOnce', 'spiritAttackOnce', 'necroSkeletonTick'].forEach(function (n) { ctxWrap(n, function (sm) { return { who: '召喚物' + (sm && sm.n ? '：' + sm.n : ''), what: '召喚物攻擊', generic: true }; }); });
    ctxWrap('processMobStatusTick', function () { return { who: '全隊', what: '持續傷害（毒、灼燒、流血、DoT）' }; });
    // 外掛的追加傷害（標籤卡、遺物事件等走 __afkProc.hitMob）
    var X = window.__afkProc;
    if (X && typeof X.hitMob === 'function' && !X.hitMob.__brk) {
      var oh = X.hitMob;
      X.hitMob = function () { if (!brkOn() || !brk) return oh.apply(this, arguments); var top = CTX[CTX.length - 1]; CTX.push({ who: top ? top.who : '你', what: '裝備追加傷害' + (top ? '（' + top.what + '）' : '') }); try { return oh.apply(this, arguments); } finally { CTX.pop(); } };
      X.hitMob.__brk = true;
    }
    // 遺物武器橋接（遺物特效）
    var B = window.AFK_RELIC_WEAPON_BRIDGE;
    if (B && !B.__brk) {
      B.__brk = true;
      var BN = { allySpellHit: '武器特效魔法', boneBurst: '遺物特效：骨爆', pierceHit: '遺物特效：穿透', magicBurst: '魔爆', dualSpell: '遺物特效：雙重施法', nativeSpellHit: '武器特效魔法' };
      Object.keys(BN).forEach(function (k) {
        if (typeof B[k] !== 'function') return;
        var o = B[k];
        B[k] = function () { if (!brkOn() || !brk) return o.apply(this, arguments); var top = CTX[CTX.length - 1]; CTX.push({ who: top ? top.who : '你', what: BN[k] }); try { return o.apply(this, arguments); } finally { CTX.pop(); } };
      });
    }
    // 戰鬥訊息：普通攻擊裡夾帶的武器特效，用【名稱】＋數字對回去
    var oL = window.logCombat;
    if (typeof oL === 'function' && !oL.__brk) {
      var fL = function (h) {
        try {
          if (brkOn() && brk && brk.recent.length) {
            var txt = String(h).replace(/<[^>]+>/g, '');
            var lab = (txt.match(/【([^】]{1,16})】/) || [])[1];
            if (lab) {
              lab = lab.replace(/^協力·[^·]*·?/, '');
              var nums = (txt.match(/\d[\d,]*/g) || []).map(function (x) { return Number(x.replace(/,/g, '')); });
              if (lab && nums.length) brk.recent.forEach(function (ev) {
                if (ev.moved || lab === ev.who) return;
                if (nums.some(function (n) { return Math.abs(n - ev.d) <= 1; })) {
                  var r = brk.rows[ev.who + '\u0001' + ev.what]; if (r) { r.dmg -= ev.d; r.hits--; }
                  brkAdd(ev.who, ev.what + '・' + lab, ev.d); ev.moved = true;
                }
              });
            }
            brk.recent = [];
          }
        } catch (e) { /* ignore */ }
        return oL.apply(this, arguments);
      };
      fL.__brk = true; window.logCombat = fL;
      try { (0, eval)('logCombat = window.logCombat'); } catch (e) { /* ignore */ }
    }
  }
  function brkTick() {
    if (!brk) return;
    brk.recent = [];
    var mobs = mapState.mobs || [];
    for (var i = 0; i < mobs.length; i++) if (mobs[i] && (mobs[i]._train || (brkExt && mobs[i]._afkBrk) || (brkField && !mobs[i]._dead && !(mobs[i].curHp <= 0)))) hookHp(mobs[i]);
  }
  function brkRowsHtml(elapsedSec) {
    if (!brk) return '<div class="m-train-empty">尚無輸出</div>';
    var tot = 0, by = {}, k, r;
    for (k in brk.rows) { r = brk.rows[k]; if (!(r.dmg > 0)) continue; tot += r.dmg; (by[r.who] = by[r.who] || { dmg: 0, list: [] }); by[r.who].dmg += r.dmg; by[r.who].list.push(r); }
    if (!(tot > 0)) return '<div class="m-train-empty">尚無輸出</div>';
    var whos = Object.keys(by).sort(function (a, b) { return (a === '你' ? -1 : b === '你' ? 1 : 0) || by[b].dmg - by[a].dmg; });
    var html = '';
    whos.forEach(function (w) {
      var g = by[w];
      html += '<div class="m-train-brk-who"><span>' + esc(w) + '</span><span>' + fmt(elapsedSec > 0 ? g.dmg / elapsedSec : 0) + ' /秒・' + (g.dmg / tot * 100).toFixed(1) + '%</span></div>';
      g.list.sort(function (a, b) { return b.dmg - a.dmg; }).forEach(function (x) {
        var pc = x.dmg / tot * 100;
        html += '<div class="m-train-brk-row" title="' + esc(x.what) + '：共 ' + fmt(x.dmg) + '、' + x.hits + ' 下，平均每下 ' + fmt(x.hits ? x.dmg / x.hits : 0) + '">'
          + '<span class="m-train-brk-n">' + esc(x.what) + '</span>'
          + '<span class="m-train-brk-v">' + fmt(elapsedSec > 0 ? x.dmg / elapsedSec : 0) + '<small>' + pc.toFixed(1) + '%</small></span>'
          + '<span class="m-train-brk-t"><i style="width:' + Math.max(1, Math.round(pc)) + '%"></i></span></div>';
      });
    });
    return html + '<div class="m-train-brk-note">各列相加＝木人實際掉的血（平均每秒）。滑過看總量、下數、平均每下。</div>' + (inTrain() ? sealHtml(elapsedSec, tot) : '');   // 封印只在木人場細項顯示（Ping 11-18 17:16）
  }
  // 異常道具封印（merged/anticheat.js）：每一下被打掉的部分記在這裡，細項最下面另外列「少掉的傷害」（Ping 11-18 15:38）
  window.__afkSealTap = function (a, lost, t) {
    if (!brk || !(lost > 0) || !t || !(t._train || t._afkBrk) || !brkOn()) return;
    var c = null, i; for (i = CTX.length - 1; i >= 0; i--) { if (CTX[i].sticky) { c = CTX[i]; break; } } if (!c) c = CTX[CTX.length - 1] || null;
    var w = (a && !a.cls && a.eq) ? petLabel(a) : (c ? c.who : whoOf(a));   // 跟上面細項同一個「誰」（寵物、召喚物打的算牠們）
    brk.seal = brk.seal || {}; brk.seal[w] = (brk.seal[w] || 0) + lost;
  };
  function sealHtml(elapsedSec, tot) {
    var infos = [], SI = window.__afkAcSealInfo;
    if (typeof SI === 'function') try {
      var add = function (e, nm, pet) { var v = SI(e); if (v) infos.push(nm + '身上 ' + v.n + ' 件封印中的道具：造成傷害 −' + Math.round(v.out * 100) + '%' + (pet ? '' : '、受到傷害 +' + Math.round(v.inn * 100) + '%')); };
      add(player, '你');
      (player.allies || []).forEach(function (a) { if (a) add(a, whoOf(a)); });
      (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (pt) { if (pt) add(pt, petLabel(pt), true); });
    } catch (e) { /* ignore */ }
    var S = (brk && brk.seal) || {}, ws = Object.keys(S).filter(function (w) { return S[w] > 0; });
    if (!infos.length && !ws.length) return '<div class="m-train-brk-seal ok">異常道具封印：無（輸出沒有被打折）</div>';
    var h = '<div class="m-train-brk-who seal"><span>⚠ 異常道具封印少掉的傷害</span><span></span></div>';
    infos.forEach(function (t) { h += '<div class="m-train-brk-seal">' + esc(t) + '</div>'; });
    ws.sort(function (a, b) { return (a === '你' ? -1 : b === '你' ? 1 : 0) || S[b] - S[a]; }).forEach(function (w) {
      h += '<div class="m-train-brk-row seal" title="' + esc(w) + ' 被封印打掉的傷害：共 ' + fmt(S[w]) + '">'
        + '<span class="m-train-brk-n">' + esc(w) + '（少掉）</span>'
        + '<span class="m-train-brk-v">−' + fmt(elapsedSec > 0 ? S[w] / elapsedSec : 0) + '<small>' + (tot > 0 ? (S[w] / tot * 100).toFixed(1) : '0') + '%</small></span>'
        + '<span class="m-train-brk-t"><i style="width:' + Math.max(1, Math.min(100, Math.round(tot > 0 ? S[w] / tot * 100 : 0))) + '%"></i></span></div>';
    });
    return h + '<div class="m-train-brk-note">「少掉」不算在上面的合計裡；百分比是跟木人實際掉的血相比。</div>';
  }
  window.__afkTrainBreakdown = function () { return brk; };
  // 統計頁 DPS 統計的細項（afk-dpsdetail）：一般地圖借用同一套記錄。木人場、女神練習進行中時不另外開。
  window.__afkBrkField = {
    on: function () { return brkField; },
    start: function () { if (brkField) return; try { brkHook(); } catch (e) { /* ignore */ } if (!brkExt && !inTrain()) brkReset(); brkField = true; brkFieldT0 = Date.now(); },
    stop: function () { brkField = false; },
    reset: function () { if (brkField && !brkExt && !inTrain()) { brkReset(); brkFieldT0 = Date.now(); } },
    since: function () { return brkFieldT0; },
    rows: function () { return brk ? brk.rows : {}; }
  };
  // 女神單人練習借用（afk-finalboss）：目標要標 _afkBrk
  window.__afkBrkExt = {
    start: function () { try { brkHook(); } catch (e) { /* ignore */ } brkReset(); brkExt = true; },
    stop: function () { brkExt = false; },
    total: function () { var t = 0; if (brk) for (var k in brk.rows) if (brk.rows[k].dmg > 0) t += brk.rows[k].dmg; return t; },
    html: function (sec) { return brkRowsHtml(sec); }
  };

  function showBattleView() {
    var tv = document.getElementById('town-view');
    var bv = document.getElementById('battle-view');
    if (tv && bv) {
      var mapPanel = tv.parentElement;
      bv.classList.remove('hidden');
      var clp = document.getElementById('combat-log-panel'); if (clp) clp.classList.remove('hidden');
      tv.classList.add('hidden'); tv.classList.remove('flex');
      if (mapPanel) mapPanel.classList.remove('flex-1', 'overflow-hidden');
    }
    if (typeof window.applyAreaBackground === 'function') window.applyAreaBackground();   // 立即套木人場背景
    if (typeof window.renderMobs === 'function') window.renderMobs();
    if (typeof window.updateUI === 'function') window.updateUI();
    var mbtn = document.querySelector('#m-nav [data-view="center"]'); if (mbtn) mbtn.click();   // 📱 手機:從設定進木人場時順便切到「戰鬥」分頁(桌機無此鈕→略過),不用再手動切、較順暢。鈕的屬性是 data-view、戰鬥欄的值是 center(見 afk-mobile setView)
  }

  // ---- DPS HUD（浮動面板） ------------------------------------------------
  function openHud() {
    var hud = document.getElementById('m-train-hud');
    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'm-train-hud';
      hud.innerHTML =
        '<div class="m-train-hud-head">🥊 木人場 DPS' +
        '<button id="m-train-hud-min" type="button" title="收合/展開">－</button></div>' +
        '<div id="m-train-hud-body">' +
        '<div id="m-train-total" class="m-train-total"></div>' +
        '<div class="m-train-tabs">' +
        '<button id="m-train-tab-src" type="button" class="m-train-tab" data-view="src">👥 來源</button>' +
        '<button id="m-train-tab-mob" type="button" class="m-train-tab" data-view="mob">🎯 目標</button>' +
        '<button id="m-train-tab-brk" type="button" class="m-train-tab" data-view="brk">📋 細項</button>' +
        '</div>' +
        '<div id="m-train-list" class="m-train-list"></div>' +
        '<div class="m-train-hud-btns">' +
        '<button id="m-train-pick" type="button" class="m-train-btn">⚙ 選怪</button>' +
        '<button id="m-train-recalc" type="button" class="m-train-btn m-train-btn-amber" title="重算角色數值、全隊補滿 HP/MP、DPS 歸零＝乾淨地重測一輪（不用回城）">🔄 重新計算</button>' +
        '<button id="m-train-exit" type="button" class="m-train-btn m-train-btn-red">✖ 離開</button>' +
        '</div></div>';
      document.body.appendChild(hud);
      hud.querySelectorAll('.m-train-tab').forEach(function (b) {
        b.addEventListener('click', function () { hudView = b.getAttribute('data-view'); saveHudView(); refreshHud(); });
      });
      document.getElementById('m-train-pick').addEventListener('click', openPicker);
      document.getElementById('m-train-recalc').addEventListener('click', recalc);
      document.getElementById('m-train-exit').addEventListener('click', exitTraining);
      document.getElementById('m-train-hud-min').addEventListener('click', function () {
        var body = document.getElementById('m-train-hud-body');
        var btn = document.getElementById('m-train-hud-min');
        var hidden = body.style.display === 'none';
        body.style.display = hidden ? '' : 'none';
        btn.textContent = hidden ? '－' : '＋';
      });
      makeHudDraggable(hud);
      restoreHudPos(hud);
      // 手機切到背包/設定視圖時自動隱藏 HUD（換裝不被擋）；回戰鬥視圖再現
      if (typeof MutationObserver === 'function' && !hud._viewObs) {
        hud._viewObs = new MutationObserver(updateHudVisibility);
        hud._viewObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
    }
    updateHudVisibility();
  }
  function closeHud() { var hud = document.getElementById('m-train-hud'); if (hud) hud.style.display = 'none'; }

  // 手機(afk-mobile)在這兩種情況隱藏 HUD；桌機多欄同畫面故不隱藏：
  //   ① 非戰鬥視圖（背包/設定）→ 別擋住換裝
  //   ② 浮動日誌開著 → 日誌面板 z-index 9500 蓋過 HUD(9000)，留著也只是埋在底下的一塊，
  //      而且它就貼在日誌上緣、看起來像破圖
  // ⚠ afk-mobile 的檢視 class 是 mview-left/center/right，「戰鬥」＝mview-center（沒有 mview-battle
  //   這個名字——寫錯的話這裡恆為 true、HUD 在手機上永遠不會出現，畫面上完全看不出是誰把它藏起來）
  function isMobileHidden() {
    var b = document.body;
    if (!b.classList.contains('m-mobile') || b.classList.contains('m-unified')) return false;   // 手機整合版沒有 mview-* 檢視 class
    return !b.classList.contains('mview-center') || b.classList.contains('mlog-open');
  }
  function updateHudVisibility() {
    var hud = document.getElementById('m-train-hud');
    if (!hud) return;
    hud.style.display = (inTrain() && !isMobileHidden()) ? '' : 'none';
  }

  // HUD 可拖曳（抓標題列；收合鈕不觸發）＋位置記憶
  function makeHudDraggable(hud) {
    var head = hud.querySelector('.m-train-hud-head');
    if (!head) return;
    head.style.cursor = 'move';
    var dragging = false, sx, sy, ox, oy;
    head.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.id === 'm-train-hud-min') return;
      dragging = true;
      var r = hud.getBoundingClientRect();
      ox = r.left; oy = r.top; sx = e.clientX; sy = e.clientY;
      hud.style.left = ox + 'px'; hud.style.top = oy + 'px';
      hud.style.right = 'auto'; hud.style.bottom = 'auto'; hud.style.width = r.width + 'px';
      try { head.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    head.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var w = hud.offsetWidth, h = hud.offsetHeight;
      var nx = Math.max(0, Math.min(window.innerWidth - w, ox + (e.clientX - sx)));
      var ny = Math.max(0, Math.min(window.innerHeight - h, oy + (e.clientY - sy)));
      hud.style.left = nx + 'px'; hud.style.top = ny + 'px';
    });
    function end(e) { if (!dragging) return; dragging = false; try { head.releasePointerCapture(e.pointerId); } catch (_) {} saveHudPos(hud); }
    head.addEventListener('pointerup', end);
    head.addEventListener('pointercancel', end);
  }
  function saveHudPos(hud) {
    try { localStorage.setItem(POS_KEY, JSON.stringify({ left: parseInt(hud.style.left, 10), top: parseInt(hud.style.top, 10) })); } catch (e) { /* ignore */ }
  }
  function saveHudView() { try { localStorage.setItem(VIEW_KEY, hudView); } catch (e) { /* ignore */ } }
  function loadHudView() { try { var v = localStorage.getItem(VIEW_KEY); if (v === 'src' || v === 'mob' || v === 'brk') hudView = v; } catch (e) { /* ignore */ } }
  function restoreHudPos(hud) {
    try {
      var raw = localStorage.getItem(POS_KEY); if (!raw) return;
      var p = JSON.parse(raw); if (!p || typeof p.left !== 'number') return;
      var w = HUD_W;   // 寬度一律吃 CSS 常數（長條圖要固定欄寬才對得齊），只記住位置
      hud.style.width = w + 'px';
      hud.style.left = Math.max(0, Math.min(window.innerWidth - w, p.left)) + 'px';
      hud.style.top = Math.max(0, Math.min(window.innerHeight - 60, p.top)) + 'px';
      hud.style.right = 'auto'; hud.style.bottom = 'auto';
    } catch (e) { /* ignore */ }
  }

  function fmt(n) {
    n = Math.round(n);
    if (n >= 1e8) return (n / 1e8).toFixed(2) + '億';
    if (n >= 1e4) return (n / 1e4).toFixed(2) + '萬';
    return String(n);
  }

  function refreshHud() {
    if (!inTrain() || !dps) return;
    updateHudVisibility();
    var totalEl = document.getElementById('m-train-total');
    var listEl = document.getElementById('m-train-list');
    if (!totalEl || !listEl) return;

    var elapsedSec = Math.max(0, (state.ticks - dps.startTick)) * tickMs() / 1000;
    var totalDmg = 0; for (var k in dps.perUid) totalDmg += dps.perUid[k];
    var avgTotal = elapsedSec > 0 ? totalDmg / elapsedSec : 0;
    var winSec = dps.window.length * tickMs() / 1000;
    var winDmg = 0; for (var w = 0; w < dps.window.length; w++) winDmg += dps.window[w];
    var instTotal = winSec > 0 ? winDmg / winSec : 0;

    var modeTag = (worldMode === 'dim') ? '<div class="m-train-mode-tag m-train-mode-mad">🌀 次元裂縫</div>' : (worldMode === 'dream') ? '<div class="m-train-mode-tag">🌙 席琳夢域鏡</div>' : (worldMode === 'mad') ? '<div class="m-train-mode-tag m-train-mode-mad">🔥 瘋狂的席琳世界</div>'
      : (worldMode === 'sherine') ? '<div class="m-train-mode-tag">🔮 席琳的世界</div>' : '';
    if (noMp) modeTag += '<div class="m-train-mode-tag m-train-mode-nomp">💧 MP 不消耗</div>';
    if (solo) modeTag += '<div class="m-train-mode-tag m-train-mode-nomp">🧍 單人（傭兵不進場）</div>';
    if (hpDrop) modeTag += '<div class="m-train-mode-tag m-train-mode-nomp">🩸 怪物會掉血（最低 1 HP）</div>';   // 數字是「無限藍」下的，要標出來免得跟真實消耗的紀錄搞混
    totalEl.innerHTML = modeTag +
      '<div class="m-train-total-inst">即時 <b>' + fmt(instTotal) + '</b> <span>/秒</span></div>' +
      '<div class="m-train-total-avg">平均 ' + fmt(avgTotal) + ' /秒　·　' + elapsedSec.toFixed(0) + ' 秒</div>';

    var tabs = document.querySelectorAll('.m-train-tab');
    for (var t = 0; t < tabs.length; t++) tabs[t].classList.toggle('on', tabs[t].getAttribute('data-view') === hudView);
    listEl.classList.toggle('brk', hudView === 'brk');
    listEl.innerHTML = (hudView === 'mob') ? mobRowsHtml(elapsedSec) : (hudView === 'brk') ? brkRowsHtml(elapsedSec) : srcRowsHtml(elapsedSec);
  }

  // 🎯 目標：每隻訓練怪身上的 DPS（依選怪格 #1~#5 順序列 = 畫面左→右順序，與 spawnTrainingMobs 的擺位一致、不跳）
  function mobRowsHtml(elapsedSec) {
    var rows = '', list = [], i;
    for (i = 0; i < mapState.mobs.length; i++) { if (mapState.mobs[i] && mapState.mobs[i]._train) list.push(mapState.mobs[i]); }
    list.sort(function (a, b) { return (a._slotLabel || 0) - (b._slotLabel || 0); });
    for (i = 0; i < list.length; i++) {
      var m = list[i];
      var avg = elapsedSec > 0 ? (dps.perUid[m.uid] || 0) / elapsedSec : 0;
      rows += '<div class="m-train-row"><span class="m-train-row-name">' + esc(m.n) + ' <span class="m-train-lv">Lv.' + (m.lv || 0) + '</span></span>' +
        '<span class="m-train-row-dps">' + fmt(avg) + '</span></div>';
    }
    return rows || '<div class="m-train-empty">沒有怪</div>';
  }

  // 👥 來源：長條圖＝近 10 秒即時 DPS（跟上方大數字同一個口徑，各列相加≒總量）；滑過/長按看平均
  function srcRowsHtml(elapsedSec) {
    if (!src) return '<div class="m-train-empty">尚無輸出</div>';
    var win = {}, i, k;
    for (i = 0; i < src.window.length; i++) { var w = src.window[i]; for (k in w) win[k] = (win[k] || 0) + w[k]; }
    var winSec = src.window.length * tickMs() / 1000;
    var rows = [];
    for (k in src.cum) {
      var r = src.cum[k];
      rows.push({ name: r.name, kind: r.kind, inst: winSec > 0 ? (win[k] || 0) / winSec : 0, avg: elapsedSec > 0 ? r.dmg / elapsedSec : 0 });
    }
    if (!rows.length) return '<div class="m-train-empty">尚無輸出</div>';
    rows.sort(function (a, b) { return (SRC_ORD[a.kind] - SRC_ORD[b.kind]) || (b.avg - a.avg); });
    var max = 1;
    for (i = 0; i < rows.length; i++) max = Math.max(max, rows[i].inst);
    var html = '';
    for (i = 0; i < rows.length; i++) {
      var row = rows[i], c = SRC_COLOR[row.kind] || SRC_COLOR.other;
      var pct = Math.max(2, Math.round(row.inst / max * 100));
      html += '<div class="m-train-bar" title="' + esc(row.name) + '：即時 ' + fmt(row.inst) + ' /秒・平均 ' + fmt(row.avg) + ' /秒">' +
        '<span class="m-train-bar-n">' + esc(row.name) + '</span>' +
        '<span class="m-train-bar-t"><i class="m-train-bar-f" style="width:' + pct + '%;background:' + c + ';"></i></span>' +
        '<span class="m-train-bar-v" style="color:' + c + ';">' + fmt(row.inst) + '</span></div>';
    }
    return html;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---- 選怪面板（select + input 篩選） ------------------------------------
  function buildSelectOptions(filter, selectedId) {
    filter = (filter || '').trim().toLowerCase();
    var list = MOB_OPTS;
    if (filter) list = list.filter(function (o) { return o.n.toLowerCase().indexOf(filter) >= 0 || o.id.toLowerCase().indexOf(filter) >= 0; });
    var html = '<option value="">（空）</option>';
    var seen = false;
    for (var i = 0; i < list.length && i < 400; i++) {
      var o = list[i];
      if (o.id === selectedId) seen = true;
      html += '<option value="' + o.id + '"' + (o.id === selectedId ? ' selected' : '') + '>' + esc(o.n) + '（Lv.' + o.lv + '）</option>';
    }
    // 篩掉了目前選的也要留著（保持選取）
    if (selectedId && !seen && DB.mobs[selectedId]) {
      html += '<option value="' + selectedId + '" selected>' + esc(DB.mobs[selectedId].n) + '（Lv.' + (DB.mobs[selectedId].lv || 0) + '）</option>';
    }
    return html;
  }

  function openPicker() {
    loadSlots();   // 依當前角色（存檔位）讀回上次選的怪
    var modal = document.getElementById('m-train-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'm-train-modal';
      modal.innerHTML =
        '<div class="m-train-modal-box">' +
        '<div class="m-train-modal-head">🥊 木人場 — 選擇怪物' +
        '<button id="m-train-modal-x" type="button">✕</button></div>' +
        '<div class="m-train-modal-note">選 1~5 隻怪（每隻可不同）。怪打不死、你也打不死，旁邊即時顯示 DPS。可以選單人進場、讓怪物會掉血（最低 1 HP）。<br>每格先在左邊輸入關鍵字篩選，再從右邊下拉選怪。</div>' +
        '<div class="m-train-mode-row"><span>世界模式</span><select id="m-train-mode">' +
        '<option value="normal">一般（無強化）</option>' +
        '<option value="sherine">🔮 席琳的世界</option>' +
        '<option value="mad">🔥 瘋狂的席琳世界</option>' +
        '<option value="dream">🌙 席琳夢域鏡</option>' +
        '<option value="dim">🌀 次元裂縫</option>' +
        '</select></div>' +
        '<label class="m-train-opt-row" title="夢域鏡、次元裂縫才有：一般怪出生時隨機免疫物理或魔法 10 秒。不勾＝不套，數字比較穩。">' +
        '<input type="checkbox" id="m-train-dreamimm"><span>照實戰（夢域鏡一般怪出生 10 秒隨機免疫）</span></label>' +
        '<label class="m-train-opt-row" title="勾起來：玩家／傭兵／寵物的 MP 都不會見底，量的是無限藍的爆發上限。不勾＝真實消耗（想重來一輪按「重新計算」就會補滿）。">' +
        '<input type="checkbox" id="m-train-nomp"><span>MP 不消耗</span></label>' +
        '<label class="m-train-opt-row" title="木人場的怪不會死＝沒有擊殺，骷髏平常靠擊殺喚起。勾起來就直接補到滿，離開木人場時收回。">' +
        '<input type="checkbox" id="m-train-skele"><span>召喚骷髏（死靈之書）</span></label>' +
        '<div id="m-train-skele-hint" class="m-train-opt-hint"></div>' +
        '<label class="m-train-opt-row" title="勾起來：傭兵不進場（寵物、召喚物、城堡護衛照常），只量你自己的輸出。離開木人場後傭兵照常回到隊伍。">' +
        '<input type="checkbox" id="m-train-solo"><span>單人進場（傭兵不進場）</span></label>' +
        '<label class="m-train-opt-row" title="勾起來：怪物用牠真實的 HP，會被打到掉血（看得到斬殺、低血量觸發的效果），但最低鎖在 1 HP、不會死。按「重新計算」補滿。DPS 照樣準確。">' +
        '<input type="checkbox" id="m-train-hpdrop"><span>怪物會掉血（最低 1 HP）</span></label>' +
        '<div id="m-train-rows"></div>' +
        '<div class="m-train-modal-btns">' +
        '<button id="m-train-go" type="button" class="m-train-btn m-train-btn-amber">進入木人場</button>' +
        '<button id="m-train-close" type="button" class="m-train-btn">關閉</button>' +
        '</div></div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) closePicker(); });
      document.getElementById('m-train-modal-x').addEventListener('click', closePicker);
      document.getElementById('m-train-close').addEventListener('click', closePicker);
      document.getElementById('m-train-go').addEventListener('click', function () {
        readSlotsFromUI();
        if (!slots.some(Boolean)) { alert('至少選 1 隻怪。'); return; }
        var msel = document.getElementById('m-train-mode');
        if (msel) worldMode = okMode(msel.value) ? msel.value : 'normal';
        var dik = document.getElementById('m-train-dreamimm'); if (dik) dreamImm = !!dik.checked;
        var nchk = document.getElementById('m-train-nomp');
        if (nchk) noMp = !!nchk.checked;
        var schk = document.getElementById('m-train-skele');
        if (schk) skele = !!schk.checked;
        var solk = document.getElementById('m-train-solo'); if (solk) solo = !!solk.checked;
        var hdk = document.getElementById('m-train-hpdrop'); if (hdk) hpDrop = !!hdk.checked;
        saveSlots();
        enterTraining();
      });
    }
    renderPickerRows();
    var msel0 = document.getElementById('m-train-mode');
    if (msel0) msel0.value = worldMode;
    var nchk0 = document.getElementById('m-train-nomp');
    if (nchk0) nchk0.checked = noMp;
    var schk0 = document.getElementById('m-train-skele');
    if (schk0) schk0.checked = skele;
    var solk0 = document.getElementById('m-train-solo'); if (solk0) solk0.checked = solo;
    var hdk0 = document.getElementById('m-train-hpdrop'); if (hdk0) hdk0.checked = hpDrop;
    var dik0 = document.getElementById('m-train-dreamimm'); if (dik0) dik0.checked = dreamImm;
    // 條件不足時勾了也不會有骷髏出現（核心的 necroBookOnKill 會直接 return）→ 直接說出要補什麼
    var shint = document.getElementById('m-train-skele-hint');
    if (shint) {
      var necroOk = necroReady();
      shint.textContent = necroOk ? '' : '要裝上死靈之書、並在技能欄勾選造屍術的自動施放，骷髏才會出現。';
      shint.style.display = necroOk ? 'none' : '';
    }
    document.getElementById('m-train-go').textContent = inTrain() ? '套用變更' : '進入木人場';
    modal.style.display = 'flex';
  }
  function closePicker() { var m = document.getElementById('m-train-modal'); if (m) m.style.display = 'none'; }

  function renderPickerRows() {
    var box = document.getElementById('m-train-rows');
    if (!box) return;
    var html = '';
    for (var i = 0; i < 5; i++) {
      html += '<div class="m-train-prow" data-idx="' + i + '">' +
        '<span class="m-train-pnum">#' + (i + 1) + '</span>' +
        '<input class="m-train-pfilter" type="text" placeholder="搜尋怪名…" data-idx="' + i + '">' +
        '<select class="m-train-pselect" data-idx="' + i + '">' + buildSelectOptions('', slots[i]) + '</select>' +
        '<button type="button" class="m-train-pclear" data-idx="' + i + '" title="清除這格">✖</button>' +
        '</div>';
    }
    box.innerHTML = html;
    var filters = box.querySelectorAll('.m-train-pfilter');
    filters.forEach(function (inp) {
      inp.addEventListener('input', function () {
        var idx = +inp.getAttribute('data-idx');
        var sel = box.querySelector('.m-train-pselect[data-idx="' + idx + '"]');
        sel.innerHTML = buildSelectOptions(inp.value, slots[idx]);
      });
    });
    var sels = box.querySelectorAll('.m-train-pselect');
    sels.forEach(function (sel) {
      sel.addEventListener('change', function () {
        var idx = +sel.getAttribute('data-idx');
        slots[idx] = sel.value || null;
      });
    });
    // ✖ 快速清除這格：清掉選擇與搜尋字、下拉回「（空）」
    box.querySelectorAll('.m-train-pclear').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = +btn.getAttribute('data-idx');
        slots[idx] = null;
        var inp = box.querySelector('.m-train-pfilter[data-idx="' + idx + '"]');
        var sel = box.querySelector('.m-train-pselect[data-idx="' + idx + '"]');
        if (inp) inp.value = '';
        if (sel) sel.innerHTML = buildSelectOptions('', null);
      });
    });
  }

  function readSlotsFromUI() {
    var box = document.getElementById('m-train-rows'); if (!box) return;
    box.querySelectorAll('.m-train-pselect').forEach(function (sel) {
      var idx = +sel.getAttribute('data-idx');
      slots[idx] = sel.value || null;
    });
  }

  // 各角色（各存檔位）各記一組：key 帶 currentSlot。currentSlot 是 index.html 的 let 全域 → 用裸名
  function slotsKey() { return SLOTS_KEY + '_' + ((typeof currentSlot !== 'undefined') ? currentSlot : 1); }
  function modeKey() { return MODE_KEY + '_' + ((typeof currentSlot !== 'undefined') ? currentSlot : 1); }
  function nompKey() { return NOMP_KEY + '_' + ((typeof currentSlot !== 'undefined') ? currentSlot : 1); }
  function skeleKey() { return SKELE_KEY + '_' + ((typeof currentSlot !== 'undefined') ? currentSlot : 1); }
  function loadSlots() {
    slots = [DEFAULT_MOB, null, null, null, null];
    try {
      var raw = localStorage.getItem(slotsKey());
      if (raw) { var arr = JSON.parse(raw); if (Array.isArray(arr) && arr.length === 5) slots = arr.map(function (x) { return (x && DB.mobs[x]) ? x : null; }); }
    } catch (e) { /* ignore */ }
    if (!slots.some(Boolean)) slots = [DEFAULT_MOB, null, null, null, null];
    worldMode = 'normal';
    try { var m = localStorage.getItem(modeKey()); if (okMode(m)) worldMode = m; dreamImm = localStorage.getItem(DIMM_KEY + '_' + ((typeof currentSlot !== 'undefined') ? currentSlot : 1)) === '1'; } catch (e) { /* ignore */ }
    noMp = false;
    try { noMp = localStorage.getItem(nompKey()) === '1'; } catch (e) { /* ignore */ }
    skele = false;
    try { skele = localStorage.getItem(skeleKey()) === '1'; } catch (e) { /* ignore */ }
    var sn = (typeof currentSlot !== 'undefined') ? currentSlot : 1;
    solo = false; hpDrop = false;
    try { solo = localStorage.getItem(SOLO_KEY + '_' + sn) === '1'; hpDrop = localStorage.getItem(HPDROP_KEY + '_' + sn) === '1'; } catch (e) { /* ignore */ }
  }
  function saveSlots() { try { localStorage.setItem(DIMM_KEY + '_' + ((typeof currentSlot !== 'undefined') ? currentSlot : 1), dreamImm ? '1' : '0'); } catch (e) { /* ignore */ } try { localStorage.setItem(slotsKey(), JSON.stringify(slots)); localStorage.setItem(modeKey(), worldMode); localStorage.setItem(nompKey(), noMp ? '1' : '0'); localStorage.setItem(skeleKey(), skele ? '1' : '0'); var sn = (typeof currentSlot !== 'undefined') ? currentSlot : 1; localStorage.setItem(SOLO_KEY + '_' + sn, solo ? '1' : '0'); localStorage.setItem(HPDROP_KEY + '_' + sn, hpDrop ? '1' : '0'); } catch (e) { /* ignore */ } }

  // ---- 入口：自動化面板「🔌 外掛」列加一顆鈕（沿用 afk-dex 的共用列 id；木人場自成一列、不擠進查詢鈕排） ----
  function injectAutoNav() {
    var panel = document.getElementById('tab-automation');   // v2.6.74 起自動化設定改為遊戲分頁(靜態 DOM,不會被重繪洗掉)
    if (!panel) return false;
    if (document.getElementById('m-afk-nav-train')) return true;
    var row = document.getElementById('m-afk-navrow');
    if (!row) {
      row = document.createElement('div');
      row.id = 'm-afk-navrow';
      row.className = 'bg-slate-800 p-3 rounded-lg border border-slate-700';
      row.innerHTML = '<div class="text-sm text-amber-400 mb-2 border-b border-slate-700 pb-1 font-bold">🔌 外掛</div>' +
        '<div id="m-afk-navrow-btns" style="display:flex;gap:8px;flex-wrap:wrap;"></div>';
      panel.appendChild(row);
    }
    var hdr = row.querySelector('.text-amber-400');   // 防呆:dex/wiki/training 現在建列都用「🔌 外掛」,此改名只為兜「舊快取的 dex/wiki 還寫『外掛 · 查詢』」的情況
    if (hdr) hdr.textContent = '🔌 外掛';
    var b = document.createElement('button');
    b.id = 'm-afk-nav-train'; b.type = 'button';
    b.className = 'btn py-2 text-sm bg-slate-700 hover:bg-slate-600 border-slate-500';
    b.style.width = '100%';
    b.style.marginTop = '8px';
    b.textContent = '🥊 木人場';
    b.addEventListener('click', openPicker);
    row.appendChild(b);   // 掛在 row 底部（btns 排之下）→ 木人場自成一整列
    return true;
  }

  // ---- CSS ---------------------------------------------------------------
  function injectCss() {
    if (document.getElementById('m-train-css')) return;
    var st = document.createElement('style');
    st.id = 'm-train-css';
    st.textContent = [
      '#m-train-hud{position:fixed;bottom:12px;left:10px;z-index:9000;width:' + HUD_W + 'px;background:rgba(15,23,42,.96);border:1px solid #475569;border-radius:10px;color:#e2e8f0;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,.5);}',
      '.m-train-hud-head{display:flex;align-items:center;justify-content:space-between;padding:7px 10px;font-weight:bold;color:#fbbf24;border-bottom:1px solid #334155;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;}',   /* 📱 touch-action:none → 拖曳把手不被瀏覽器當捲動手勢搶走(否則手機拖曳會中途 pointercancel、卡頓);user-select:none → 拖曳不選到標題字 */
      '.m-train-hud-head button{background:none;border:none;color:#94a3b8;font-size:16px;line-height:1;cursor:pointer;padding:0 4px;}',
      '#m-train-hud-body{padding:8px 10px;}',
      '.m-train-total{text-align:center;margin-bottom:8px;}',
      '.m-train-total-inst{font-size:15px;color:#fde68a;}.m-train-total-inst b{font-size:20px;color:#facc15;}.m-train-total-inst span{font-size:12px;color:#94a3b8;}',
      '.m-train-total-avg{font-size:11px;color:#94a3b8;margin-top:2px;}',
      '.m-train-mode-tag{font-size:12px;font-weight:bold;color:#a78bfa;margin-bottom:2px;}',
      '.m-train-mode-mad{color:#f87171;}',
      '.m-train-mode-nomp{color:#7dd3fc;}',
      '.m-train-mode-row{display:flex;align-items:center;gap:8px;padding:0 14px 10px;font-size:13px;color:#cbd5e1;}',
      '.m-train-mode-row span{flex:none;}',
      '.m-train-mode-row select{flex:1;min-width:0;background:#1e293b;border:1px solid #475569;border-radius:6px;color:#e2e8f0;padding:6px 4px;font-size:13px;outline:none;}',
      '.m-train-opt-row{display:flex;align-items:center;gap:8px;padding:0 14px 10px;font-size:13px;color:#cbd5e1;cursor:pointer;user-select:none;}',
      '.m-train-opt-row input{width:16px;height:16px;accent-color:#d97706;flex:none;}',
      '.m-train-opt-hint{padding:0 14px 10px 38px;margin-top:-8px;font-size:12px;color:#fca5a5;line-height:1.4;}',
      '.m-train-tabs{display:flex;gap:4px;margin-bottom:6px;}',
      '.m-train-tab{flex:1;cursor:pointer;border-radius:6px;padding:4px 2px;font-size:11px;background:#1e293b;border:1px solid #334155;color:#94a3b8;white-space:nowrap;}',
      '.m-train-tab.on{background:#334155;border-color:#64748b;color:#e2e8f0;font-weight:bold;}',
      '.m-train-list{display:flex;flex-direction:column;gap:3px;margin-bottom:8px;max-height:186px;overflow-y:auto;}',
      '.m-train-bar{display:flex;align-items:center;gap:5px;}',
      '.m-train-bar-n{flex:none;width:96px;font-size:11px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.m-train-bar-t{flex:1;min-width:0;height:10px;background:#0b1220;border-radius:5px;overflow:hidden;}',
      '.m-train-bar-f{display:block;height:100%;transition:width .3s;}',
      '.m-train-bar-v{flex:none;width:54px;text-align:right;font-size:11px;font-weight:bold;}',
      '.m-train-list.brk{max-height:340px;}',
      '.m-train-brk-who{display:flex;justify-content:space-between;gap:6px;margin-top:4px;padding:2px 6px;border-radius:5px;background:#334155;color:#fde68a;font-size:12px;font-weight:bold;}',
      '.m-train-brk-row{display:grid;grid-template-columns:1fr auto;column-gap:6px;row-gap:1px;padding:1px 2px 2px 8px;}',
      '.m-train-brk-n{font-size:11px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}',
      '.m-train-brk-v{text-align:right;font-size:11px;font-weight:bold;color:#fde68a;white-space:nowrap;}',
      '.m-train-brk-v small{margin-left:4px;color:#94a3b8;font-weight:normal;}',
      '.m-train-brk-t{grid-column:1 / -1;height:5px;background:#0b1220;border-radius:3px;overflow:hidden;}',
      '.m-train-brk-t i{display:block;height:100%;background:#f59e0b;}',
      '.m-train-brk-note{margin-top:6px;font-size:10px;color:#94a3b8;}',
      '.m-train-brk-who.seal{color:#fca5a5;margin-top:8px;}.m-train-brk-row.seal .m-train-brk-v{color:#fca5a5;}.m-train-brk-row.seal .m-train-brk-t i{background:#ef4444;}.m-train-brk-seal{font-size:11px;color:#fcd34d;margin-top:4px;}.m-train-brk-seal.ok{color:#86efac;margin-top:8px;}',
      '.m-train-row{display:flex;justify-content:space-between;align-items:center;gap:6px;background:#1e293b;border:1px solid #334155;border-radius:6px;padding:3px 7px;}',
      '.m-train-row-name{color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.m-train-lv{color:#64748b;font-size:11px;}',
      '.m-train-row-dps{color:#86efac;font-weight:bold;white-space:nowrap;}',
      '.m-train-empty{color:#64748b;text-align:center;padding:4px;}',
      '.m-train-hud-btns{display:flex;gap:5px;}',
      '.m-train-btn{flex:1;cursor:pointer;border-radius:6px;padding:6px 4px;font-size:12px;background:#334155;border:1px solid #475569;color:#e2e8f0;white-space:nowrap;}',
      '.m-train-btn:hover{background:#475569;}',
      '.m-train-btn-amber{background:#b45309;border-color:#d97706;}.m-train-btn-amber:hover{background:#d97706;}',
      '.m-train-btn-red{background:#991b1b;border-color:#dc2626;}.m-train-btn-red:hover{background:#dc2626;}',
      // z-index 要壓過 afk-mobile 的浮動日誌(9500)與底部導覽(9600)：低於它們的話，手機把日誌開著時
      //   這個視窗整個被日誌蓋住、每顆鈕都點不到（只看座標驗不出來，要用 elementFromPoint 才會現形）。
      // 讓位同 afk-mobile 的 B 型彈窗：容器頂端讓開橫幅、底部讓開導覽，內卡再壓 max-height:100%——
      //   只給容器 padding 不夠，內卡比剩餘空間高時 flex 置中會上下均分溢出，下緣照樣鑽到導覽底下。
      '#m-train-modal{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9800;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:14px 14px calc(14px + var(--m-nav-h,0px));}',
      // 卡片本身不捲、只讓「選怪的五列」捲：整張一起捲的話，矮螢幕上「進入木人場」會被捲到看不見的
      //   地方，玩家不會知道要往下拉（元素在、但點下去打到的是遮罩，只量座標驗不出來）。
      '.m-train-modal-box{display:flex;flex-direction:column;width:100%;max-width:460px;max-height:100%;overflow:hidden;background:#0f172a;border:1px solid #475569;border-radius:12px;color:#e2e8f0;}',
      '.m-train-modal-box>*{flex:none;}',
      '.m-train-modal-box>#m-train-rows{flex:1 1 auto;min-height:0;overflow-y:auto;}',
      '.m-train-modal-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;font-size:16px;font-weight:bold;color:#fbbf24;border-bottom:1px solid #334155;}',
      '.m-train-modal-head button{background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;}',
      '.m-train-modal-note{padding:10px 14px;font-size:12px;color:#94a3b8;line-height:1.5;}',
      '#m-train-rows{padding:0 14px 6px;display:flex;flex-direction:column;gap:8px;}',
      '.m-train-prow{display:flex;align-items:center;gap:6px;}',
      '.m-train-pnum{color:#64748b;font-size:13px;width:24px;flex:none;}',
      '.m-train-pfilter{flex:1;min-width:0;background:#1e293b;border:1px solid #475569;border-radius:6px;color:#e2e8f0;padding:6px 8px;font-size:13px;outline:none;}',
      '.m-train-pselect{flex:1.4;min-width:0;background:#1e293b;border:1px solid #475569;border-radius:6px;color:#e2e8f0;padding:6px 4px;font-size:13px;outline:none;}',
      '.m-train-pclear{flex:none;width:30px;height:30px;border-radius:6px;background:#3f1d1d;border:1px solid #7f1d1d;color:#fca5a5;font-size:13px;line-height:1;cursor:pointer;padding:0;touch-action:manipulation;}.m-train-pclear:hover{background:#7f1d1d;color:#fee2e2;}',
      '.m-train-modal-btns{display:flex;gap:8px;padding:12px 14px;}',
      // 底部讓開自製導覽列：一律讀 afk-mobile 實測的 --m-nav-h，不要寫死px——實機 iPhone 的導覽含
      //   home 條安全區會比視窗模擬高一截，寫死的值在模擬器剛好過、到手機上就把最下面那排鈕壓掉。
      '@media (max-width:640px){#m-train-hud{top:auto;bottom:calc(10px + var(--m-nav-h,0px));right:6px;left:6px;width:auto;}.m-train-list{max-height:120px;}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // ---- 初始化 ------------------------------------------------------------
  function init() {
    if (!ready()) { console.warn('[AFK-training] 缺必要全域，停用'); return; }
    loadHudView();
    buildMobOpts();
    injectCss();
    // 核心 hook（tick/killMob/killPlayer 的包裝）在載入時即已安裝 → 此處即可視為就緒
    console.log('[AFK-training] hooks OK');
    // 入口按鈕：自動化面板可能晚於外掛才建立 → 重試注入（best-effort，不影響核心功能）
    var tries = 0;
    (function tryInject() {
      if (injectAutoNav()) return;
      if (++tries < 40) setTimeout(tryInject, 500);
      else console.warn('[AFK-training] 找不到 tab-automation，入口未注入（其餘功能仍可用）');
    })();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-training.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-junkmgr.js */
/* ============================================================================
 * afk-junkmgr.js — 廢品標記管理（自動化分頁「🔌 外掛」列，木人場按鈕下方）
 *
 * 為什麼需要：玩家標一件廢品時，core 的 toggleJunk 會把該物品的完整簽章寫進 player.junkPrefs，
 *   之後**掉到同樣的東西就自動標成廢品**（js/08 gainItem）。這份名單是隱形的——遊戲內看不到、
 *   也刪不掉（只能等它再掉出來、手動取消那一件），誤標過一次就會一直被靜靜標記賣掉。
 *   本外掛就是那份名單的檢視／搜尋／刪除介面，外加一鍵全清。
 *
 * 清單＝player.junkPrefs，一列＝一種標記（itemSig 完整簽章：同 id 但強化值／祝福／遠古／屬性
 *   不同者各自一列）。刪除一列＝刪記憶＋把背包內同簽章的廢品標記一起取消，與 core toggleJunk
 *   的「取消標記」等價，含規則標記的豁免處理（_ruleJunk → _userKeep）。
 *
 * ⚠ 刻意不列「自動販賣規則標記的物品」（_ruleJunk，只寫 i.junk、不寫 junkPrefs）：那是規則的產物，
 *   在這裡刪掉下一輪又會被 applyAutoSellRules 重標，看起來像刪不掉；要停那些請改規則本身。
 *
 * 效能：標記可能上千筆 → 清單走虛擬捲動（只建視窗內約 20 列 DOM）、搜尋 debounce、
 *   名稱 HTML 依簽章快取（同一簽章只算一次 getItemFullName）。
 * 不跳動：刪除後不重設捲動位置——記住視窗頂端「存活下來的那一列」，重建後把它捲回原本的位置。
 * 橫幅：彈窗自己讓開非官方轉載橫幅（top/max-height 吃 --orig-bar-h，開啟當下先 AFK_BANNER.remeasure()）。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-junkmgr.js">。缺核心函式 → warn 後安靜停用。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('junkmgr')) return;

  var ROW_H = 46;      // 列高固定＝虛擬捲動的前提（名稱單行、超出以 … 收尾）
  var OVERSCAN = 6;    // 視窗上下各多畫幾列，快速滑動時不會露白
  var TYPE_ORDER = { wpn: 0, arm: 1, acc: 2 };

  var rows = [];       // 全部標記（已排序）：{ sig, html, plain, icon }
  var view = [];       // 目前搜尋條件下顯示的子集（rows 的參照）
  var sel = Object.create(null);   // 已勾選的簽章
  var nameCache = Object.create(null);   // sig → { html, plain, icon, order }（名稱不會變，跨重建共用）
  var lastStart = -1, lastEnd = -1, rafPend = false, searchTimer = 0, layer = null;

  // ⚠ DB 是 `const DB`(全域語彙環境),不是 window 屬性 → 只能用裸識別字判斷,不可寫 window.DB
  function ready() {
    return ['itemSig', 'getItemFullName', 'getIconUrl', 'renderTabs'].every(function (n) { return typeof window[n] === 'function'; })
      && typeof DB !== 'undefined' && !!DB.items;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function loaded() { try { return !!(player && player.cls); } catch (e) { return false; } }   // player 同 DB：`let player`，不是 window 屬性

  // ---- 簽章 → 假物件（讓 core 的 getItemFullName/getIconUrl 直接吃）-------
  //   itemSig 格式：id|en|bless(0/B/C)|anc(0/A/字串)|attr|seteff[|attrMagic[@星]]
  function sigToItem(sig) {
    var p = String(sig).split('|');
    var it = { id: p[0], en: Number(p[1]) || 0, cnt: 1 };
    if (p[2] === 'B') it.bless = true; else if (p[2] === 'C') it.bless = 'cursed';
    if (p[3] === 'A') it.anc = true; else if (p[3] && p[3] !== '0') it.anc = p[3];
    if (p[4]) it.attr = p[4];
    if (p[5]) it.seteff = p[5];
    if (p[6]) {
      var am = p[6].split('@');
      it.attrMagic = am[0];
      it.attrMagicStar = Number(am[1]) || 1;
    }
    return it;
  }

  function infoOf(sig) {
    var c = nameCache[sig];
    if (c) return c;
    var it = sigToItem(sig);
    var d = DB.items[it.id];
    var html, plain;
    try { html = getItemFullName(it); } catch (e) { html = ''; }
    if (!d || !html) {   // 上游移除過的舊物品：仍列出來讓玩家清得掉
      html = '<span class="m-junk-unknown">未知的物品（' + esc(it.id) + '）</span>';
      plain = '未知的物品 ' + it.id;
    } else {
      plain = html.replace(/<[^>]*>/g, '');
    }
    var icon = '';
    try { icon = d ? getIconUrl(d) : ''; } catch (e) {}
    c = nameCache[sig] = {
      html: html,
      plain: (plain + ' ' + it.id).toLowerCase(),
      icon: icon,
      order: [(d && TYPE_ORDER[d.type] != null) ? TYPE_ORDER[d.type] : 3, (d && d.n) || it.id, it.en]
    };
    return c;
  }

  // ---- 資料重建（O(標記數)）-----------------------------------------------
  function rebuild() {
    var prefs = (player.junkPrefs = player.junkPrefs || {});
    var seen = Object.create(null);
    rows = [];
    Object.keys(prefs).forEach(function (s) {
      if (!prefs[s] || seen[s]) return;
      seen[s] = 1;
      rows.push({ sig: s });
    });
    rows.forEach(function (r) {
      var c = infoOf(r.sig);
      r.html = c.html; r.plain = c.plain; r.icon = c.icon; r.order = c.order;
    });
    rows.sort(function (a, b) {
      if (a.order[0] !== b.order[0]) return a.order[0] - b.order[0];
      if (a.order[1] !== b.order[1]) return String(a.order[1]).localeCompare(String(b.order[1]), 'zh-Hant');
      return a.order[2] - b.order[2];
    });
    for (var k in sel) if (!seen[k]) delete sel[k];   // 已不存在的簽章不留在勾選集
    applyFilter();
  }

  function applyFilter() {
    var q = (document.getElementById('m-junk-search') || {}).value || '';
    q = q.trim().toLowerCase();
    view = q ? rows.filter(function (r) { return r.plain.indexOf(q) >= 0; }) : rows.slice();
  }

  // ---- 虛擬捲動 -----------------------------------------------------------
  function renderWindow(force) {
    var list = document.getElementById('m-junk-list');
    var vp = document.getElementById('m-junk-view');
    if (!list || !vp) return;
    var total = view.length;
    if (!total) {
      list.style.height = 'auto';
      list.innerHTML = '<div class="m-junk-empty">' + (rows.length ? '沒有符合搜尋的標記。' : '目前沒有任何廢品標記。') + '</div>';
      lastStart = lastEnd = -1;
      return;
    }
    list.style.height = (total * ROW_H) + 'px';
    var start = Math.max(0, Math.floor(vp.scrollTop / ROW_H) - OVERSCAN);
    var end = Math.min(total, Math.ceil((vp.scrollTop + vp.clientHeight) / ROW_H) + OVERSCAN);
    if (!force && start === lastStart && end === lastEnd) return;
    lastStart = start; lastEnd = end;
    var h = '';
    for (var i = start; i < end; i++) {
      var r = view[i];
      h += '<div class="m-junk-row' + (sel[r.sig] ? ' on' : '') + '" data-i="' + i + '" style="top:' + (i * ROW_H) + 'px">'
        + '<span class="m-junk-cb"></span>'
        + (r.icon ? '<img class="m-junk-ic" src="' + esc(r.icon) + '" onerror="this.style.visibility=\'hidden\'">' : '<span class="m-junk-ic"></span>')
        + '<span class="m-junk-nm">' + r.html + '</span>'
        + '</div>';
    }
    list.innerHTML = h;
  }

  function selCount() { var n = 0; for (var k in sel) n++; return n; }

  function refreshCounts() {
    var sub = document.getElementById('m-junk-sub');
    if (sub) sub.textContent = '共 ' + rows.length + ' 種標記' + (view.length !== rows.length ? '（顯示 ' + view.length + ' 種）' : '') + '・已選 ' + selCount() + ' 種';
    var del = document.getElementById('m-junk-del');
    if (del) { var n = selCount(); del.disabled = !n; del.textContent = n ? ('🗑️ 刪除選取（' + n + '）') : '🗑️ 刪除選取'; }
  }

  // ---- 刪除（記憶＋背包標記一起清）----------------------------------------
  //   與 core toggleJunk 的「取消標記」等價：規則標記的物品要記玩家意圖（_userKeep），
  //   否則 applyAutoSellRules 下一輪又把它標回廢品。
  function unmarkSigs(sigMap) {
    var prefs = (player.junkPrefs = player.junkPrefs || {});
    for (var k in sigMap) delete prefs[k];
    (player.inv || []).forEach(function (i) {
      if (!i.junk || !sigMap[itemSig(i)]) return;
      i.junk = false;
      if (i._ruleJunk) { i._userKeep = true; i._ruleJunk = false; delete i.junkSince; delete i._autoSellQty; }
    });
  }

  function commit(msg) {
    try { if (typeof saveGame === 'function' && loaded()) saveGame(); } catch (e) {}
    try { renderTabs(true); } catch (e) {}
    if (msg && typeof logSys === 'function') logSys('<span class="text-amber-300">' + msg + '</span>');
  }

  // 刪除後維持捲動位置：記住視窗頂端第一列「不會被刪掉」的簽章，重建後把它捲回同一個位置。
  function deleteSelected() {
    var n = selCount();
    if (!n) return;
    var vp = document.getElementById('m-junk-view');
    var top = vp ? vp.scrollTop : 0;
    var firstIdx = Math.floor(top / ROW_H), delta = top - firstIdx * ROW_H, anchor = null;
    for (var i = firstIdx; i < view.length; i++) { if (!sel[view[i].sig]) { anchor = view[i].sig; break; } }
    var doomed = sel;
    sel = Object.create(null);
    unmarkSigs(doomed);
    rebuild();
    if (vp) {
      var ni = -1;
      if (anchor) for (var j = 0; j < view.length; j++) if (view[j].sig === anchor) { ni = j; break; }
      var want = (ni >= 0) ? (ni * ROW_H + delta) : top;
      vp.scrollTop = Math.max(0, Math.min(want, Math.max(0, view.length * ROW_H - vp.clientHeight)));
    }
    renderWindow(true);
    refreshCounts();
    commit('已刪除 ' + n + ' 種廢品標記（含背包內同款物品的標記）。');
  }

  function clearAll() {
    if (!rows.length) { alert('目前沒有任何廢品標記。'); return; }
    var n = rows.length;
    AFK_UI.confirm({
      title: '清除全部廢品標記',
      message: '將取消全部 ' + n + ' 種廢品標記，以後掉到這些東西不會再自動標成廢品；背包裡同款的廢品標記也會一起取消。\n\n此動作無法復原，要繼續嗎？',
      okText: '全部清除', danger: true,
      onOk: function () {
        var all = Object.create(null);
        rows.forEach(function (r) { all[r.sig] = 1; });
        sel = Object.create(null);
        unmarkSigs(all);
        var vp = document.getElementById('m-junk-view');
        if (vp) vp.scrollTop = 0;
        rebuild();
        renderWindow(true);
        refreshCounts();
        commit('已清除全部 ' + n + ' 種廢品標記。');
      }
    });
  }

  // ---- 彈窗 ---------------------------------------------------------------
  function build() {
    var m = document.createElement('div');
    m.id = 'm-junk-modal';
    m.innerHTML =
      '<div class="m-junk-box">' +
        '<div class="m-junk-head">🗑️ 廢品標記管理<button id="m-junk-x" type="button">✕</button></div>' +
        '<div class="m-junk-tools">' +
          '<input id="m-junk-search" type="search" placeholder="搜尋名稱…" autocomplete="off">' +
          '<button id="m-junk-selall" class="m-junk-btn" type="button">全選</button>' +
          '<button id="m-junk-selnone" class="m-junk-btn" type="button">取消選取</button>' +
        '</div>' +
        '<div id="m-junk-sub" class="m-junk-sub"></div>' +
        '<div id="m-junk-view"><div id="m-junk-list"></div></div>' +
        '<div class="m-junk-foot">' +
          '<button id="m-junk-clearall" class="m-junk-btn m-junk-btn-red" type="button">🧹 清除全部標記</button>' +
          '<button id="m-junk-del" class="m-junk-btn m-junk-btn-red" type="button" disabled>🗑️ 刪除選取</button>' +
          '<button id="m-junk-close" class="m-junk-btn" type="button">關閉</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);

    m.addEventListener('click', function (e) { if (e.target === m) close(); });   // 點背景關閉
    document.getElementById('m-junk-x').addEventListener('click', close);
    document.getElementById('m-junk-close').addEventListener('click', close);
    document.getElementById('m-junk-del').addEventListener('click', deleteSelected);
    document.getElementById('m-junk-clearall').addEventListener('click', clearAll);

    document.getElementById('m-junk-selall').addEventListener('click', function () {
      view.forEach(function (r) { sel[r.sig] = 1; });
      renderWindow(true); refreshCounts();
    });
    document.getElementById('m-junk-selnone').addEventListener('click', function () {
      sel = Object.create(null);
      renderWindow(true); refreshCounts();
    });

    var s = document.getElementById('m-junk-search');
    s.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        var vp = document.getElementById('m-junk-view');
        if (vp) vp.scrollTop = 0;   // 換搜尋條件＝換一份清單，回到頂端（不是「刪除後跳動」那種非預期位移）
        applyFilter();
        renderWindow(true);
        refreshCounts();
      }, 150);
    });

    // 整列可點＝切換勾選（委派，不逐列掛 listener；只改自己那列的 class → 不重排、不跳動）
    var listEl = document.getElementById('m-junk-list');
    listEl.addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('.m-junk-row') : null;
      if (!row) return;
      var r = view[+row.dataset.i];
      if (!r) return;
      if (sel[r.sig]) { delete sel[r.sig]; row.classList.remove('on'); }
      else { sel[r.sig] = 1; row.classList.add('on'); }
      refreshCounts();
    });

    document.getElementById('m-junk-view').addEventListener('scroll', function () {
      if (rafPend) return;
      rafPend = true;
      requestAnimationFrame(function () { rafPend = false; renderWindow(false); });
    }, { passive: true });

    window.addEventListener('resize', function () { if (isOpen()) renderWindow(true); });
  }

  function isOpen() { var m = document.getElementById('m-junk-modal'); return !!m && m.style.display === 'flex'; }

  function open() {
    if (!loaded()) { alert('請先載入角色，再管理廢品標記。'); return; }
    if (!document.getElementById('m-junk-modal')) build();
    try { if (window.AFK_BANNER) AFK_BANNER.remeasure(); } catch (e) {}   // 開啟當下重量橫幅 → --orig-bar-h 一定是最新的
    sel = Object.create(null);
    var s = document.getElementById('m-junk-search'); if (s) s.value = '';
    var vp = document.getElementById('m-junk-view'); if (vp) vp.scrollTop = 0;
    rebuild();
    document.getElementById('m-junk-modal').style.display = 'flex';
    lastStart = lastEnd = -1;
    renderWindow(true);
    refreshCounts();
    layer = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(doClose) : null;   // 手機返回鍵 / ESC 可關
  }
  function close() { if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else doClose(); }
  function doClose() {
    layer = null;
    var m = document.getElementById('m-junk-modal');
    if (m) m.style.display = 'none';
  }

  // ---- 入口：自動化面板「🔌 外掛」列，木人場按鈕下方 ----------------------
  function injectAutoNav() {
    var panel = document.getElementById('tab-automation');
    if (!panel) return false;
    if (document.getElementById('m-afk-nav-junkmgr')) return true;
    var row = document.getElementById('m-afk-navrow');
    if (!row) {   // 木人場/查詢外掛都被關掉時這列還不存在 → 自己建（欄位與 afk-training 一致）
      row = document.createElement('div');
      row.id = 'm-afk-navrow';
      row.className = 'bg-slate-800 p-3 rounded-lg border border-slate-700';
      row.innerHTML = '<div class="text-sm text-amber-400 mb-2 border-b border-slate-700 pb-1 font-bold">🔌 外掛</div>' +
        '<div id="m-afk-navrow-btns" style="display:flex;gap:8px;flex-wrap:wrap;"></div>';
      panel.appendChild(row);
    }
    var b = document.createElement('button');
    b.id = 'm-afk-nav-junkmgr'; b.type = 'button';
    b.className = 'btn py-2 text-sm bg-slate-700 hover:bg-slate-600 border-slate-500';
    b.style.width = '100%';
    b.style.marginTop = '8px';
    b.textContent = '🗑️ 廢品標記管理';
    b.addEventListener('click', open);
    var train = document.getElementById('m-afk-nav-train');
    if (train) train.insertAdjacentElement('afterend', b);   // 指定排在木人場下方（不靠載入順序）
    else row.appendChild(b);
    return true;
  }

  function injectCss() {
    if (document.getElementById('m-junk-css')) return;
    var st = document.createElement('style');
    st.id = 'm-junk-css';
    st.textContent = [
      /* 讓開非官方轉載橫幅：整個 overlay 從橫幅底下開始，卡片高度也跟著扣掉 */
      /* z-index 9800：要壓過手機底部導覽列(9600)與浮動日誌(9500)，否則手機上彈窗下半截被它們蓋住；
         仍低於 AFK_UI 的 alert/confirm(10000/10001)，「清除全部」的確認框才會疊在本視窗之上 */
      '#m-junk-modal{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9800;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:14px;}',
      '.m-junk-box{width:100%;max-width:560px;max-height:calc((100dvh - var(--orig-bar-h,0px)) * .9);display:flex;flex-direction:column;overflow:hidden;background:#0f172a;border:1px solid #475569;border-radius:12px;color:#e2e8f0;box-shadow:0 20px 60px rgba(0,0,0,.6);}',
      '.m-junk-head{flex:none;display:flex;align-items:center;justify-content:space-between;padding:12px 14px;font-size:16px;font-weight:bold;color:#fbbf24;border-bottom:1px solid #334155;}',
      '.m-junk-head button{background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;padding:0 4px;}',
      '.m-junk-tools{flex:none;display:flex;gap:6px;padding:10px 14px 6px;}',
      '#m-junk-search{flex:1;min-width:0;background:#1e293b;border:1px solid #475569;border-radius:6px;color:#e2e8f0;padding:7px 9px;font-size:13px;outline:none;font-family:inherit;}',
      '#m-junk-search:focus{border-color:#d97706;}',
      '.m-junk-sub{flex:none;padding:4px 14px 8px;font-size:12px;color:#64748b;}',
      '#m-junk-view{flex:1;min-height:120px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;border-top:1px solid #1e293b;border-bottom:1px solid #1e293b;background:#0b1220;}',
      '#m-junk-list{position:relative;width:100%;}',
      '.m-junk-row{position:absolute;left:0;right:0;height:' + ROW_H + 'px;display:flex;align-items:center;gap:8px;padding:0 12px;box-sizing:border-box;border-bottom:1px solid #1e293b;cursor:pointer;user-select:none;-webkit-user-select:none;}',
      '.m-junk-row:hover{background:#152034;}',
      '.m-junk-row.on{background:#3b2a08;}',
      '.m-junk-cb{flex:none;width:17px;height:17px;border:1px solid #64748b;border-radius:4px;background:#0f172a;position:relative;}',
      '.m-junk-row.on .m-junk-cb{background:#b45309;border-color:#d97706;}',
      '.m-junk-row.on .m-junk-cb::after{content:"✓";position:absolute;left:2px;top:-2px;font-size:14px;color:#fff;font-weight:bold;}',
      '.m-junk-ic{flex:none;width:24px;height:24px;object-fit:contain;}',
      '.m-junk-nm{flex:1;min-width:0;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.m-junk-unknown{color:#94a3b8;font-style:italic;}',
      '.m-junk-empty{padding:26px 14px;text-align:center;color:#64748b;font-size:13px;}',
      '.m-junk-foot{flex:none;display:flex;gap:8px;padding:10px 14px;}',
      '.m-junk-btn{flex:1;cursor:pointer;border-radius:6px;padding:8px 6px;font-size:13px;background:#334155;border:1px solid #475569;color:#e2e8f0;white-space:nowrap;font-family:inherit;}',
      '.m-junk-btn:hover{background:#475569;}',
      '.m-junk-tools .m-junk-btn{flex:none;padding:7px 10px;font-size:12px;}',
      '.m-junk-btn-red{background:#991b1b;border-color:#dc2626;}.m-junk-btn-red:hover{background:#dc2626;}',
      '.m-junk-btn:disabled{opacity:.45;cursor:default;background:#334155;}',
      '@media (max-width:640px){.m-junk-box{max-width:none;max-height:calc((100dvh - var(--orig-bar-h,0px)) * .94);}.m-junk-tools,.m-junk-foot{padding-left:10px;padding-right:10px;}.m-junk-btn{padding:9px 4px;}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  function init() {
    if (!ready()) { console.warn('[AFK-junkmgr] 缺必要核心函式，停用'); return; }
    injectCss();
    console.log('[AFK-junkmgr] hooks OK');
    var tries = 0;
    (function tryInject() {
      if (injectAutoNav()) return;
      if (++tries < 40) setTimeout(tryInject, 500);
      else console.warn('[AFK-junkmgr] 找不到 tab-automation，入口未注入');
    })();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-junkmgr.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mercguard.js */
/* ============================================================================
 * afk-mercguard.js — 傭兵招募被擋下時跳彈窗（原版只寫系統日誌，玩家看不到）
 *
 * 為什麼需要（2026-07-25 玩家回報）：核心 toggleAlly 擋下招募時只 logSys 一行紅字，
 *   而且下一行馬上被「遊戲進度已儲存。」推走 → 玩家盯著召喚視窗只會看到「點了沒反應」。
 *   踩到的實例：該角色正擔任自己的安塔瑞斯助戰者（換另一隻角色去招募就正常，極難自己想到）。
 *   另一種同樣安靜的是「協力傭兵已達上限」（非王族 3 名、王族 3＋魅力/15）。
 *
 * 做法：不重刻任何擋下條件（必漏、必分歧）——招募期間暫時包住 logSys 收集訊息，
 *   事後比對「傭兵數有沒有增加」；沒增加就把**核心自己吐的那句紅字原文**丟進彈窗。
 *   上游改文案或新增擋下條件，這裡自動跟著變。
 *
 * 刻意「不」在召喚清單那幾列加註記（使用者決定：版面乾淨優先）——列上照舊只有召喚鈕，
 *   點下去才用彈窗說明原因。每列都掛一段理由會把窄畫面的列撐成三四行。
 *
 * 掛接：只包 toggleAlly（全域函式）。缺它就 warn 後停用。
 * ========================================================================== */
(function () {
  'use strict';

  function enabled() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('mercguard'); }

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'mercguard', name: '傭兵招募擋下提示', def: true, group: '遊戲介面',
      desc: '傭兵召喚點了沒反應時，跳視窗說明原因'
    });
  }

  function strip(html) {
    return String(html == null ? '' : html).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').trim();
  }
  //   純告知用單鈕彈窗:直接呼叫 alert——afk-ui 已把 window.alert 接管成自製彈窗(手機也吃返回鍵關閉);
  //   不用 AFK_UI.confirm,那是二選一的框、會多一顆沒有意義的「取消」。
  function popup(msg) { try { alert(msg); } catch (e) {} }

  function wrapToggle() {
    var orig = window.toggleAlly;
    window.toggleAlly = function (slotN) {
      if (!enabled() || typeof isAllyActive !== 'function') return orig.apply(this, arguments);
      var wasActive = false;
      try { wasActive = isAllyActive(slotN); } catch (e) {}
      if (wasActive) return orig.apply(this, arguments);   // 解散不管
      var before = (player && player.allies) ? player.allies.length : 0;
      var caught = [];
      var _log = window.logSys;
      if (typeof _log === 'function') {
        window.logSys = function (msg) { caught.push(msg); return _log.apply(this, arguments); };
      }
      try {
        return orig.apply(this, arguments);
      } finally {
        if (typeof _log === 'function') window.logSys = _log;
        var after = (player && player.allies) ? player.allies.length : 0;
        if (after === before) {   // 沒招募成功 → 把核心自己給的理由推到玩家面前
          var reason = '';
          for (var i = caught.length - 1; i >= 0; i--) {
            if (/text-red-400/.test(String(caught[i]))) { reason = strip(caught[i]); break; }
          }
          if (reason) popup(reason);
        }
      }
    };
  }

  function init() {
    if (typeof window.toggleAlly !== 'function') {
      console.warn('[AFK-mercguard] 缺 toggleAlly，停用');
      return;
    }
    wrapToggle();
    console.log('[AFK-mercguard] hooks OK');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-mercguard.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-squadsync.js */
/* ============================================================================
 * afk-squadsync.js — 傭兵的技能清單變了，隊伍面板的下拉要跟著重建
 *
 * 為什麼需要（2026-08-07 玩家回報「傭兵裝了遺物卻選不到寒冰尖刺」）：
 *   資料層其實一直是對的——法師戴上「古代法師的隨手小抄」後，回村時 refreshAllyOnce 會用
 *   來源存檔重建傭兵快照，ally.skills 確實多了 sk_frost_spike，_allySkillOptions() 重新產
 *   一次也會列出「寒冰尖刺」。卡住的是畫面：js/10 renderSquadPanel 的 skill 分頁重建簽章
 *   （sigSkill）只由「存檔位:名字:倒地:等級」＋妖精屬性組成，**技能清單不在裡面** →
 *   傭兵在隊上期間換了授予技能的裝備、或學了新魔法，下拉永遠停在招募當下那份清單。
 *   玩家只能靠傭兵升級／倒地／解雇重招（讓簽章碰巧變動）才會看到，極難自己想到。
 *
 * 上游踩過同一個坑並只補了一半：js/10:2609 的 v3.8.5 把 elfEle 加進簽章，理由一字不差
 *   （「重建快照時名字/等級都沒變 → 簽章不動 → 技能下拉停在舊清單」）。這支補完剩下的。
 *
 * 做法：包 renderSquadPanel，畫之前比一份便宜的技能簽章，變了就把 _squadSigSkill 清空，
 *   原函式自己會重建 skill 分頁（連帶「自動維持」勾選列也一起更新）。
 *   ⚠️ 刻意不用 skills.join()：那串上百字元、而 renderSquadPanel 每幀都跑。改用
 *   「技能數 ＋ 授予技能 id」——數量變涵蓋「學新魔法／戴上授予裝備」，授予 id 變涵蓋
 *   「換成另一件同樣給一招的裝備」（數量剛好不變的情況）。
 *
 * 為什麼不改成「每次都重建」：v3.2.74 把簽章拆成 team/skill 兩份，就是為了讓戰鬥中寵物
 *   掉血不去重建 skill 分頁——重建會把玩家正拉開的下拉選單關掉。所以這裡只在真的變動時重建。
 *
 * 掛接：只包 renderSquadPanel（全域函式）。缺它就 warn 後停用。
 * ========================================================================== */
(function () {
    'use strict';

    if (window.AFK_TOGGLES) AFK_TOGGLES.register({
        id: 'squadsync', name: '傭兵技能清單即時更新', group: '遊戲介面', def: true,
        desc: '傭兵換了裝備或學了新魔法，隊伍面板的技能下拉才會跟著更新'
    });

    if (typeof window.renderSquadPanel !== 'function') {
        console.warn('[AFK-squadsync] 找不到 renderSquadPanel，停用（遊戲照常運作）。');
        return;
    }
    if (window.renderSquadPanel.__afkSquadSync) { console.log('[AFK-squadsync] hooks OK'); return; }   // 冪等：重複載入不疊包

    function skillSig() {
        var list = (typeof player !== 'undefined' && player && player.allies) || [];
        var out = '';
        for (var i = 0; i < list.length; i++) {
            var a = list[i];
            if (!a) continue;
            out += a._slot + ':' + ((a.skills && a.skills.length) || 0) + ':' + ((a.grantedSkills || []).join('.')) + '|';
        }
        return out;
    }

    var _lastSig = null;
    var _orig = window.renderSquadPanel;
    window.renderSquadPanel = function () {
        if (!window.AFK_TOGGLES || AFK_TOGGLES.enabled('squadsync')) {
            try {
                var sig = skillSig();
                if (_lastSig !== null && sig !== _lastSig) _squadSigSkill = '';
                _lastSig = sig;
            } catch (e) { /* 上游改了簽章變數名 → 維持原本行為，不擋畫面 */ }
        }
        return _orig.apply(this, arguments);
    };
    window.renderSquadPanel.__afkSquadSync = true;

    console.log('[AFK-squadsync] hooks OK — 傭兵技能清單變動會即時反映到隊伍面板。');
})();

}catch(e){try{console.error("[pack] afk-squadsync.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-ancdrop.js */
/* ============================================================================
 * afk-ancdrop.js — 遠古系裝備的來源與傳承
 *   來源①金卡怪掉落　②（已停用）「該分類收集滿」後的非擊殺取得　③製作／精煉把本體的詞綴帶到成品
 *   ⚠ 2026-10-28 玩家指定：遠古系只能打怪取得 → 來源② 關閉（NON_KILL_OK＝false），製作／試煉面板的「✦遠古」標記一併不顯示。
 *
 * 為什麼做得起來：遠古系在遊戲裡是「絕版」而不是「不存在」——物品的 anc 欄位、四階
 *   效果(js/08 applyAncStats)、名稱前綴配色、道具說明、背包排序、堆疊簽章、廢品標記
 *   全都還在，只有「產生」那一步被上游關掉了：js/07 rollAffixesNew 恆回 anc:false
 *   （註解說改由象牙塔碧恩取得，但那三張賦予卷軸早已標成 noUse＝無用途）。
 *   全 repo 沒有任何地方會把 anc 設成 true → 玩家手上的遠古裝備都是舊存檔遺產。
 *   所以這支只補「來源」一件事，其餘全部沿用核心既有支援。
 *
 * 規則（①② 兩個來源共用同一套機率與階級，都以「與祝福相同的機率」擲、四階各 25%；
 *       ③ 不擲骰，見下方「來源③」那段）：
 *   ① 擊殺掉落——該怪的卡片收集冊已開到金階(cardDexTier>=3)。
 *   ② 非擊殺取得（製作、兌換、任務獎勵…）——**該物品自己所屬的裝備收集冊分類已全收集**
 *      (js/16 equipCatComplete)。分類全收集本來就有永久加成(EQUIP_CAT_BONUS)，玩家早就在
 *      追這件事，這是第二層獎勵。
 *      ⭐ 條件寫成「不是打怪掉的」而不是逐條列來源（製作、職業試煉、50 級試煉、傭兵試煉…）：
 *        逐條掛鉤漏掉一條就會出現「原版兌換會出遠古、外掛批次兌換不會」這種說不清的不一致，
 *        而每次上游加新兌換都要再補一條。通則只有一句話，玩家也記得住。
 *   ⭐ 機率不自己訂死，直接用核心傳進 rollAffixesNew 的第一參 baseChance
 *   （js/08 gainItem 給的是「一般怪 1%、頭目 10%、製作 10%、其餘來源 1%」）→ 上游哪天調整
 *   祝福率，這裡自動跟著，不必兩邊各記一份數字。席琳倍率是原函式內部算的、拿不到，故不套用。
 *
 * ⚠️ 要認「正在產生的那件東西」，所以另包 gainItem 記下當下的 id：rollAffixesNew 自己不知道
 *   在替哪件東西擲。核心自動補製的中間物走的是「不附詞綴」的路（forceNormal），本來就不會
 *   進到這裡，不必另外排除。
 *
 * 掛接：包 rollAffixesNew（核心決定「這件掉落品要不要祝福」的唯一入口）。
 *   ⭐ 只包這一個點就涵蓋全部路徑——一般掉落(js/08 gainItem)、血盟/攻城掉寶(js/04)、
 *   以及離線結算（afk-offline 是 1:1 重放核心 killMob，走同一條路）→ 不會有
 *   「線上有、離線沒有」的分歧。gainItem 拿到 anc 之後，顯示/計算/堆疊/廢品全自理。
 *
 * 🚨 為什麼「沒開金卡就一次骰都不擲」：掉落亂數是 committed RNG（lootRng 吃存檔內的
 *   player.lootSeq 遞增序號，防存讀檔重抽）。多消耗一個序號會改變**之後所有掉落**的結果，
 *   所以判斷順序必須是「先確認已金卡，才呼叫 lootRng」——否則光是裝了這支外掛，
 *   沒開任何金卡的玩家掉落序列也會整個位移。命中後才擲第二次（決定階級），同理。
 *
 * 🚨 怪名要先過 CARD_DROP_ALIAS：變身鏈（玉藻/九尾→殺生石、安塔瑞斯後續階）的卡掛在
 *   鏈根那隻名下，直接拿 mob.n 去查 cardDex 會查不到 → 打倒最終階時安靜失效。
 *
 * ⚠️ 同步上游時要看一眼：若上游哪天自己恢復遠古掉落，會與本外掛疊加。
 * ========================================================================== */
(function () {
    'use strict';

    // 階級權重（總和 100）。true＝基礎「遠古」，其餘為 js/08 ancName 認得的變體 key。
    var TIER_WEIGHTS = [[true, 25], ['eternal', 25], ['immortal', 25], ['primordial', 25]];

    if (window.AFK_TOGGLES) AFK_TOGGLES.register({
        id: 'ancdrop', name: '遠古系裝備', group: '遊戲玩法', def: true,
        desc: '金卡怪掉落的遺物、傳說裝備有機會帶遠古系詞綴（只能打怪取得；一般裝備打怪只會帶祝福）；拿帶詞綴的裝備去製作或精煉也會保留'
    });

    if (typeof window.rollAffixesNew !== 'function') {
        console.warn('[AFK-ancdrop] 找不到 rollAffixesNew，遠古掉落停用（遊戲照常運作）。');
        return;
    }
    if (window.rollAffixesNew.__afkAncDrop) { console.log('[AFK-ancdrop] hooks OK'); return; }   // 冪等：重複載入不疊包

    function enabled() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('ancdrop'); }

    function pickTier(r) {
        var acc = 0, total = 0, i;
        for (i = 0; i < TIER_WEIGHTS.length; i++) total += TIER_WEIGHTS[i][1];
        var x = r * total;
        for (i = 0; i < TIER_WEIGHTS.length; i++) { acc += TIER_WEIGHTS[i][1]; if (x < acc) return TIER_WEIGHTS[i][0]; }
        return true;
    }

    // 這次掉落的來源怪是否已開金卡（不是擊殺掉落＝商店/製作/兌換時，_lootMobInfo 為 null）
    function goldCardMob() {
        var mi = (typeof _lootMobInfo !== 'undefined') ? _lootMobInfo : null;
        if (!mi || !mi.n || typeof cardDexTier !== 'function') return null;
        var nm = (typeof CARD_DROP_ALIAS !== 'undefined' && CARD_DROP_ALIAS[mi.n]) || mi.n;
        return cardDexTier(nm) >= 3 ? mi : null;
    }

    // ── 來源②：非擊殺取得，且該物品自己的分類已全收集 ──────────────────
    // ⚠️ EQUIP_ITEM_CAT / equipCatComplete 在核心是 const/function 宣告＝不在 window 上，用裸名讀
    function catDone(id) {
        if (!id || typeof EQUIP_ITEM_CAT === 'undefined' || typeof equipCatComplete !== 'function') return false;
        var ck = EQUIP_ITEM_CAT[id];
        try { return !!ck && equipCatComplete(ck); } catch (e) { return false; }
    }
    var _gainId = null;   // gainItem 執行期間＝正在產生的物品 id

    // 「是不是打怪掉的」問核心的掉落來源上下文：擊殺期間 _lootMobInfo 有值，且 killMob 的 finally
    // 會清掉（核心註解寫明是為了不外洩到兌換/任務），所以 null＝非擊殺。離線走 afk-offline 1:1
    // 重放 killMob，一樣有值。
    // ⚠️ 這個判斷成立的前提是「發掉落的路徑都會設 _lootMobInfo」。上游那套統計式離線結算
    //   (js/27) 不設，但它自 v3.7.94 起已被上游從 index.html 移除、我方也沒載入；
    //   哪天它被加回來，這裡要一起重驗（否則離線掉落會被當成非擊殺、繞過金卡條件）——
    //   docs/offline.md 的「js/27 加回來要重測」清單裡有列。
    var NON_KILL_OK = false;   // 遠古系只能打怪取得（玩家 2026-10-28）
    function nonKillAncOk() {
        if (!NON_KILL_OK) return false;
        if (typeof _lootMobInfo !== 'undefined' && _lootMobInfo) return false;
        return catDone(_gainId);
    }

    if (typeof window.gainItem === 'function' && !window.gainItem.__afkAncDrop) {
        var _origGain = window.gainItem;
        window.gainItem = function (id) {
            var prev = _gainId;
            _gainId = id;
            try { return _origGain.apply(this, arguments); } finally { _gainId = prev; }
        };
        window.gainItem.__afkAncDrop = true;
    }

    // ── 來源③：製作／精煉時，把被當成本體吃掉的那件裝備的詞綴帶到成品 ──────
    // 上游只替**祝福**開了這條旁路（js/14 consumeMaterialById 累加 _craftBlessCount → doCraft
    //   讓前幾件成品強制祝福），遠古系沒有 → 成品是 gainItem 全新生的、anc 空的。於是
    //   「太初 祝福的 冰之女王的耳環 Lv0」精煉成 Lv1 後**祝福留著、太初不見**（玩家回報，已重現）。
    //   遠古系在我方是上面兩個來源的正常產出、不是絕版遺產，升級就蒸發＝逼玩家永遠停在 Lv0。
    // 範圍＝**配方裡 cnt=1 的裝備類材料**（全掃 103 條符合）。刻意不限縮成「id 帶 _0/_1 的升級鏈」
    //   （那只有 36 條）——武官雙手劍→真．冥皇執行劍、黑暗鋼爪→銀光鋼爪…語意一樣是升級，
    //   漏掉會生出「耳環會留、其他不留」的不一致；而這遊戲沒有「拿裝備純粹湊數」的配方，
    //   放寬到 103 條不會變成洗詞綴管道。
    // 🚨 要watch**整條遞迴展開**的配方，不能只看最上層那一層：doCraft 缺中間物時會先跑 ensureMaterial
    //   自動補製（js/14:1122），本體是在那裡面被吃掉的。只 watch 最上層＝「冰之女王的耳環 Lv0 一次做到
    //   Lv8」時，被吃掉的是 Lv0（在 ensureMaterial 裡）而最上層只 watch 到 Lv7 → 認不到、太初蒸發；
    //   一階一階手動做卻會保留（每次的本體都在最上層）——**同一件事做法不同結果不同**，玩家回報的正是這個。
    //   祝福沒事是因為上游的 _craftBlessCount 是全域計數、ensureMaterial 那幾層也照樣累加。
    // 中間物是 ensureMaterial 用 forceNormal 生的白板、不會走 rollAffixesNew → _carry 不會在半路被消費掉，
    //   一路留到最後那幾件成品，與祝福同口徑（吃到幾件帶詞綴的本體，前幾件成品就帶）。
    // 🚨 **四種詞綴平級、不可「取較高階」**：applyAncStats(js/08) 是永恆傷害+4／不朽命中+4／
    //   太初魔傷+2＝三種風格不是三個等級，TIER_WEIGHTS 也各 25%。別被 ancientSortRank(js/10)
    //   的名字騙了，那支只是背包**排序**用（第一版就是這樣寫成比大小的）。比大小的後果是
    //   玩家的太初被隨機換成永恆＝詞綴照樣被洗掉，正是這段要防的事。
    var _watch = null;   // 本次製作要盯的「本體」id 清單；null＝不在製作中
    var _carry = [];     // 這次實際吃掉的本體身上的遠古系詞綴（依消耗順序）

    function isGear(id) {
        if (typeof DB === 'undefined' || !DB.items) return false;
        var d = DB.items[id];
        return !!d && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc');
    }
    // 該 id 目前在背包＋倉庫的所有堆疊：uid → { cnt, anc }
    function snapStacks(id) {
        var m = {}, i, it;
        try {
            var inv = (typeof player !== 'undefined' && player && player.inv) || [];
            for (i = 0; i < inv.length; i++) { it = inv[i]; if (it && it.id === id && it.uid != null) m[it.uid] = { cnt: it.cnt || 1, anc: it.anc || false }; }
        } catch (e) {}
        try {
            var w = (typeof loadWarehouse === 'function') ? loadWarehouse() : null;
            var wi = (w && w.items) || [];
            // ⚠ 背包與倉庫可能出現同一個 uid（玩家存檔實際存在這種損壞）→ 前綴分開記，不要互相蓋掉
            for (i = 0; i < wi.length; i++) { it = wi[i]; if (it && it.id === id && it.uid != null) m['w:' + it.uid] = { cnt: it.cnt || 1, anc: it.anc || false }; }
        } catch (e) {}
        return m;
    }
    // 認「實際被吃掉的是哪幾件」用 diff，**刻意不複製核心那套白板/低強化優先的挑選排序**
    //   （js/14:1025 與 whConsumeId 各一份，權重含 en/anc/bless/attr/seteff）——照抄等於多一份
    //   會跟上游走鐘的規則；diff 則是上游怎麼挑、我們就怎麼認。
    if (typeof window.consumeMaterialById === 'function' && !window.consumeMaterialById.__afkAncDrop) {
        var _origConsume = window.consumeMaterialById;
        window.consumeMaterialById = function (id) {
            if (!_watch || !enabled() || _watch.indexOf(id) < 0) return _origConsume.apply(this, arguments);
            var before = snapStacks(id);
            var ret = _origConsume.apply(this, arguments);
            try {
                var after = snapStacks(id);
                for (var k in before) {
                    var b = before[k], a = after[k];
                    var gone = b.cnt - (a ? a.cnt : 0);
                    if (gone <= 0 || !b.anc) continue;
                    for (var i = 0; i < gone; i++) _carry.push(b.anc);
                }
            } catch (e) {}
            return ret;
        };
        window.consumeMaterialById.__afkAncDrop = true;
    }
    // 展開配方樹收集「這次可能被吃掉的本體」。⚠️ RECIPE_BY_RESULT 是核心 let 宣告＝不在 window 上，用裸名讀
    function collectWatch(rc, out, depth) {
        if (!rc || !rc.req || depth > 24) return;   // depth 上限比照 js/14 ensureMaterial，兼防配方成環
        for (var i = 0; i < rc.req.length; i++) {
            var q = rc.req[i];
            if (!q || !q.id) continue;
            if (q.cnt === 1 && isGear(q.id) && out.indexOf(q.id) < 0) out.push(q.id);   // cnt=1 的裝備類＝本體
            var sub = (typeof RECIPE_BY_RESULT !== 'undefined' && RECIPE_BY_RESULT) ? RECIPE_BY_RESULT[q.id] : null;
            if (sub) collectWatch(sub, out, depth + 1);   // 這個材料自己也是做出來的 → ensureMaterial 會往下吃
        }
    }
    if (typeof window.doCraft === 'function' && !window.doCraft.__afkAncDrop) {
        var _origCraft = window.doCraft;
        window.doCraft = function (npcId, recipeIdx) {
            if (!enabled() || typeof CRAFT_RECIPES === 'undefined') return _origCraft.apply(this, arguments);
            var prevW = _watch, prevC = _carry;
            try {
                var rc = CRAFT_RECIPES[npcId] && CRAFT_RECIPES[npcId][recipeIdx];
                var ids = [];
                try { if (typeof RECIPE_BY_RESULT === 'undefined' || !RECIPE_BY_RESULT) buildRecipeIndex(); } catch (e) {}
                collectWatch(rc, ids, 0);
                _watch = ids; _carry = [];
                return _origCraft.apply(this, arguments);
            } finally { _watch = prevW; _carry = prevC; }
        };
        window.doCraft.__afkAncDrop = true;
    }

    var _origRoll = window.rollAffixesNew;
    window.rollAffixesNew = function (baseChance) {
        var r = _origRoll.apply(this, arguments);
        try {
            // 來源③ 傳承優先：材料本體帶什麼、成品就是什麼。
            //   ⭐ 有傳承就**直接回傳、不擲骰** —— 同檔頭那條「先確認條件才動 lootRng」的紀律：
            //   骰了也會被蓋掉，卻白白吃掉一個 committed RNG 序號、位移之後的掉落。
            //   一次做多件時「件數對件數」發（同祝福）：吃掉幾件帶詞綴的本體，前幾件成品就帶。
            if (enabled() && r && _watch && _carry.length) { r.anc = _carry.shift(); return r; }
            // 玩家 11-11 18:52：白裝（遺物、傳說以外）打怪只掉祝福系，遠古系、屬性只有遺物（與傳說）才會掉——降低廢品
            var _gd = _gainId && DB.items[_gainId];
            if (r && typeof _lootMobInfo !== 'undefined' && _lootMobInfo && !(_gd && (_gd.relic || _gd.legend))) { r.anc = false; r.attr = false; return r; }
            if (enabled() && r && !r.anc && (goldCardMob() || nonKillAncOk())) {   // ⚠️ 先問條件，確定要抽了才動 lootRng（見檔頭）
                var p = Number(baseChance);
                if (!Number.isFinite(p)) p = 0.01;             // 無參呼叫（js/04 血盟掉寶）＝核心預設值
                p = Math.max(0, Math.min(1, p));
                if (p > 0 && lootRng('ancq') < p) r.anc = pickTier(lootRng('anct'));
            }
        } catch (e) { /* 任何意外都當作沒這功能：掉落絕不可因此壞掉 */ }
        return r;
    };
    window.rollAffixesNew.__afkAncDrop = true;

    // 收集冊頁首補一句——玩家正是在這裡決定「卡片要用在哪隻怪」，不講他不會知道金卡多了這個用途。
    if (typeof window.renderCardBook === 'function') {
        var _origBook = window.renderCardBook;
        window.renderCardBook = function () {
            var ret = _origBook.apply(this, arguments);
            if (enabled()) {
                try {
                    var host = document.getElementById('card-book-body');
                    var head = host && host.firstElementChild;
                    if (head && !host.querySelector('.afk-ancdrop-note')) {
                        head.insertAdjacentHTML('afterend',
                            '<div class="afk-ancdrop-note c-ancient text-sm mb-3">收集到金卡的怪，掉落的遺物、傳說裝備有機會帶遠古系詞綴（一般裝備打怪只會帶祝福）。</div>');
                    }
                } catch (e) { /* 說明沒插上不影響功能本體 */ }
            }
            return ret;
        };
    }

    // 裝備收集冊：玩家在這裡決定「要不要把這一類收滿」，不講他不會知道收滿還有這個用途。
    if (typeof window.renderEquipBook === 'function') {
        var _origEqBook = window.renderEquipBook;
        window.renderEquipBook = function () {
            var ret = _origEqBook.apply(this, arguments);
            if (enabled()) {
                try {
                    var host = document.getElementById('equip-book-body');
                    var head = host && host.firstElementChild;
                    var done = typeof _equipBookCat !== 'undefined' && typeof equipCatComplete === 'function' && equipCatComplete(_equipBookCat);
                    if (head && !host.querySelector('.afk-ancdrop-eqnote')) {
                        head.insertAdjacentHTML('afterend', '<div class="afk-ancdrop-eqnote c-ancient text-sm mb-3">'
                            + (done ? '已收集完成：製作或兌換到的這類裝備，有機會是遠古系。' : '收集完成後，製作或兌換到的這類裝備有機會是遠古系。') + '</div>');
                    }
                } catch (e) { /* 說明沒插上不影響功能本體 */ }
            }
            return ret;
        };
    }

    // 製作面板：在「已收集滿」的配方旁標一下，玩家才知道這條做下去可能出遠古（craftActionHtml 是五個製作 NPC 共用的那一段）
    if (typeof window.craftActionHtml === 'function' && !window.craftActionHtml.__afkAncDrop) {
        var _origAct = window.craftActionHtml;
        window.craftActionHtml = function (npcId, idx) {
            var html = _origAct.apply(this, arguments);
            try {
                if (!enabled() || !NON_KILL_OK) return html;
                var rc = (typeof CRAFT_RECIPES !== 'undefined' && CRAFT_RECIPES[npcId]) ? CRAFT_RECIPES[npcId][idx] : null;
                if (rc && catDone(rc.result)) {
                    // 塞進最外層 <div> 的開頭當第一個子元素；比對不到就原樣返回（上游改了結構＝這個標記自己消失，製作照常）
                    html = html.replace(/^(\s*<div\b[^>]*>)/,
                        '$1<span class="c-ancient text-xs font-bold self-center" title="這個分類已收集完成，做出來有機會帶遠古系詞綴">✦遠古</span>');
                }
            } catch (e) { /* 標記沒加上不影響製作本體 */ }
            return html;
        };
        window.craftActionHtml.__afkAncDrop = true;
    }

    // 試煉面板：跟製作面板同一個道理——玩家站在這裡決定要不要換，不標他不會知道這一件可能出遠古。
    //   三個面板（職業 15/30/45、50 級、傭兵專屬）獎勵的寫法有兩種：前兩者包在
    //   <b class="text-sky-300">名稱</b> 裡，傭兵那份是「獎勵：甲、乙」的純文字 → 兩種各配一個錨點。
    //   錨不到就原樣返回（上游改寫法＝標記自己消失，面板照常用），與製作面板那個標記同一種失效方式。
    var ANC_TAG = '<span class="c-ancient text-xs font-bold" title="這個分類已收集完成，兌換到的有機會帶遠古系詞綴">✦遠古</span>';
    var _trialIds = null;
    function trialRewardIds() {   // 三個面板共用一份：多帶幾個不相干的 id 無害（是靠名字比對到才標）
        if (_trialIds) return _trialIds;
        var out = [];
        try { for (var k in TRIAL_Q) (TRIAL_Q[k].rewards || []).forEach(function (id) { out.push(id); }); } catch (e) {}
        try { for (var c in TRIAL_50_CFG) (TRIAL_50_CFG[c].rewards || []).forEach(function (r) { out.push(r.id || r); }); } catch (e) {}
        return (_trialIds = out);
    }
    function markTrialRewards(html) {
        if (!enabled() || !NON_KILL_OK || typeof html !== 'string' || !html) return html;
        try {
            var names = {}, any = false;
            trialRewardIds().forEach(function (id) {
                var d = DB.items[id];
                if (d && d.n && !names[d.n] && catDone(id)) { names[d.n] = 1; any = true; }
            });
            if (!any) return html;
            for (var nm in names) {
                var b = '<b class="text-sky-300">' + nm + '</b>';
                if (html.indexOf(b) >= 0) html = html.split(b).join(b + ANC_TAG);
            }
            html = html.replace(/(獎勵：)([^<]+)(<\/div>)/g, function (m, head, list, tail) {
                return head + list.split('、').map(function (s) { return names[s] ? s + ANC_TAG : s; }).join('、') + tail;
            });
        } catch (e) { /* 標記沒加上不影響面板 */ }
        return html;
    }
    ['trialQHTML', 'build50TrialHTML'].forEach(function (fn) {
        if (typeof window[fn] !== 'function' || window[fn].__afkAncDrop) return;
        var o = window[fn];
        window[fn] = function () { return markTrialRewards(o.apply(this, arguments)); };
        window[fn].__afkAncDrop = true;
    });
    // 傭兵專屬任務面板是直接寫 div.innerHTML、不回傳字串 → 跑完再就地改寫。
    // 面板上的按鈕全是 inline onclick，重寫 innerHTML 不會弄丟事件。
    if (typeof window.renderAllyQuestManager === 'function' && !window.renderAllyQuestManager.__afkAncDrop) {
        var _origAllyQ = window.renderAllyQuestManager;
        window.renderAllyQuestManager = function (div) {
            var ret = _origAllyQ.apply(this, arguments);
            try {
                if (div && div.innerHTML) {
                    var next = markTrialRewards(div.innerHTML);
                    if (next !== div.innerHTML) div.innerHTML = next;
                }
            } catch (e) { /* 同上 */ }
            return ret;
        };
        window.renderAllyQuestManager.__afkAncDrop = true;
    }

    console.log('[AFK-ancdrop] hooks OK — 金卡怪掉落可帶遠古系詞綴（只能打怪取得）。');
})();

}catch(e){try{console.error("[pack] afk-ancdrop.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relicaffix.js */
/* ============================================================================
 * afk-relicaffix.js — 重複的遺物會帶詞綴（祝福／遠古系／屬性）
 *
 * 規則：這件遺物**以前拿過**（遺物收集冊已收錄）→ 之後每一件各自獨立擲三次：
 *   ・祝福   50% → 祝福的（不出詛咒的）
 *   ・遠古系 50% → 遠古／永恆／不朽／太初 各 25%
 *   ・屬性   50% → 4 元素 × 5 階＝20 種各 5%，**僅武器遺物**
 * 第一件永遠是白板（＝圖鑑收藏照舊，重複的才有驚喜）。
 *
 * 為什麼要核心補丁：js/08 gainItem 的詞綴分支寫死 `!isRelic(d)`，而那是全遊戲產生詞綴的
 *   唯一入口。從外面包 gainItem 攔不到——等它跑完，物品已依「白板簽章」併進既有那一疊、
 *   掉落訊息也印完了，事後改會改到整疊。故補一個 `window.__afkRelicAffix(d, id)` 鉤子
 *   （apply-core-patches 補丁 11，比照補丁 2 的 __afkTradRollEn）；沒載這支外掛＝原版。
 *
 * 🚨 「第二件」不能在鉤子裡問遺物收集冊 —— gainItem 是先 registerRelicObtained(id)（js/08:105）
 *   才走到詞綴段，鉤子裡 relicDexHas(id) 永遠已經是 true，第一件就會中。所以另外包一層
 *   gainItem，在呼叫原函式**之前**記下當時的收錄狀態。
 *
 * 🚨 屬性只能給武器遺物 —— js/13 loadGame 會把非武器身上的 attr 清掉（v3.0.77 改版的清理）。
 *   給防具/飾品上屬性＝當下看得到、重開就人間蒸發，而且不報錯。
 *
 * 🚨 先確認條件才擲骰 —— 掉落亂數是 committed RNG（lootRng 吃存檔內 player.lootSeq 遞增序號，
 *   防存讀檔重抽），多消耗一個序號會改變**之後所有掉落**。判斷順序必須是「先確認是重複的遺物，
 *   才呼叫 lootRng」，否則光是裝了這支，第一次撿遺物的玩家掉落序列就整個位移。
 *
 * 涵蓋範圍＝所有走 gainItem 的遺物取得（怪物專屬掉落、玩家 NPC 的獨立遺物判定、離線結算——
 *   afk-offline 是 1:1 重放核心 killMob，同一條路 → 線上離線不會分歧）。潘朵拉遺物布告欄用
 *   forceNormal=true 呼叫（且本來就排除已持有的），維持白板，核心補丁那一行已擋掉。
 *
 * 顯示/堆疊/存檔全部沿用核心：getItemFullName 自動加彩色前綴、getItemColor 讓遺物維持海藍名、
 *   itemSig 已含 bless/anc/attr → 帶詞綴的遺物自己一疊，不會跟白板那疊混在一起。
 *   （圖示光暈仍是遺物海藍光：核心 getGlowClass 遺物優先，刻意不改——那是遺物的身分標記。）
 * ========================================================================== */
(function () {
    'use strict';

    var AFFIX_CHANCE = 0.5;   // 祝福／遠古系／屬性各自獨立的附加機率（三者互不排擠）
    var ANC_TIERS = [true, 'eternal', 'immortal', 'primordial'];   // true＝基礎「遠古」；其餘為 js/08 ancName 認得的變體 key。四種平級不是四個等級（見 applyAncStats）
    var ATTR_ELES = ['fr', 'wa', 'wi', 'ea'];   // ATTR_AFFIX 的元素字首（火/水/風/地）
    var ATTR_TIERS = 5;

    if (window.AFK_TOGGLES) AFK_TOGGLES.register({
        id: 'relicaffix', name: '重複遺物帶詞綴', group: '遊戲玩法', def: true,
        desc: '已經收錄進遺物收集冊的遺物，之後再打到的每一件都有機會帶祝福、遠古系或屬性（屬性只出現在武器遺物）'
    });

    function enabled() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('relicaffix'); }

    // 這次 gainItem「開始之前」該遺物是否已收錄；null＝現在不在 gainItem 裡
    var _dupRelic = false;

    function pick(arr, r) { return arr[Math.min(arr.length - 1, Math.floor(r * arr.length))]; }

    window.__afkRelicAffix = function (d, id) {
        if (!enabled() || !_dupRelic) return null;
        if (typeof window.__afkKillLoot === 'function' && !window.__afkKillLoot()) return null;   // 祝福／遠古只能打怪取得（玩家 2026-10-28）：兌換、抽獎拿到的重複遺物不帶詞綴
        if (!d || !d.relic) return null;
        if (d.type !== 'wpn' && d.type !== 'arm' && d.type !== 'acc') return null;   // 蛋等 type:'etc' 的遺物：核心本來就不給詞綴
        if (d.isArrow) return null;   // 箭矢比照核心詞綴分支排除
        try {
            var out = { bless: false, anc: false, attr: false };
            if (lootRng('relicb') < AFFIX_CHANCE) out.bless = true;
            if (lootRng('relica') < AFFIX_CHANCE) out.anc = pick(ANC_TIERS, lootRng('relicat'));
            // 屬性只能存在於武器：給防具/飾品會被 loadGame 清掉（見檔頭）
            if (d.type === 'wpn' && lootRng('relicx') < AFFIX_CHANCE) {
                out.attr = pick(ATTR_ELES, lootRng('relicxe')) + (1 + Math.min(ATTR_TIERS - 1, Math.floor(lootRng('relicxt') * ATTR_TIERS)));
            }
            return out;
        } catch (e) { return null; }   // 任何意外都當作沒這功能：掉落絕不可因此壞掉
    };

    // ⚠️ 缺任何一支就整支停用並印 warn，不可「安靜地永遠不觸發」——這支外掛沒中詞綴時本來就長得跟
    //   原版一模一樣，靠玩家或畫面看不出差別；上游哪天改掉 relicDexHas，沒有這道檢查就會變成
    //   「console 照印 hooks OK、功能其實整支死掉」，而且 smoke 也驗不到（它只看有沒有印 hooks OK）。
    var missing = ['gainItem', 'relicDexHas', 'lootRng'].filter(function (n) { return typeof window[n] !== 'function'; });
    if (missing.length) {
        console.warn('[AFK-relicaffix] 缺少核心函式（' + missing.join(',') + '），重複遺物詞綴停用（遊戲照常運作）。');
        delete window.__afkRelicAffix;
        return;
    }

    // 記下「這件遺物在本次取得之前有沒有收錄過」。gainItem 內部會先 registerRelicObtained，
    // 所以只有在這裡（呼叫原函式之前）問得到真正的答案。
    if (!window.gainItem.__afkRelicAffix) {
        var _origGain = window.gainItem;
        window.gainItem = function (id) {
            var prev = _dupRelic;
            try {
                var d = DB.items[id];
                _dupRelic = !!(d && d.relic && relicDexHas(id));
            } catch (e) { _dupRelic = false; }
            try { return _origGain.apply(this, arguments); } finally { _dupRelic = prev; }
        };
        window.gainItem.__afkRelicAffix = true;
    }

    // 遺物收集冊頁首補一句——玩家正是在這裡看到「這隻已經收了」，不講他不會知道再打還有意義。
    if (typeof window.renderRelicBook === 'function' && !window.renderRelicBook.__afkRelicAffix) {
        var _origBook = window.renderRelicBook;
        window.renderRelicBook = function () {
            var ret = _origBook.apply(this, arguments);
            if (enabled()) {
                try {
                    var host = document.getElementById('relic-book-body');
                    var head = host && host.firstElementChild;
                    if (head && !host.querySelector('.afk-relicaffix-note')) {
                        head.insertAdjacentHTML('afterend',
                            '<div class="afk-relicaffix-note c-relic text-sm mb-3">已收錄的遺物再打到，有機會帶祝福、遠古系或屬性。</div>');
                    }
                } catch (e) { /* 說明沒插上不影響功能本體 */ }
            }
            return ret;
        };
        window.renderRelicBook.__afkRelicAffix = true;
    }

    console.log('[AFK-relicaffix] hooks OK — 已收錄的遺物再取得時可帶祝福／遠古系／屬性詞綴。');
})();

}catch(e){try{console.error("[pack] afk-relicaffix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relicbatch.js */
/* ==========================================================================
 * afk-relicbatch.js — 遺物整理:重複的一次清掉,可以賣金幣或回收換龍鑽
 *
 * 玩家要什麼:「有了更好的遺物,一般的想賣掉換鑽石」。而遺物特別容易堆——它們幾乎都
 *   `noEnhance`、`gachaWeight 0`,只會越打越多;afk-relicaffix 上線後同一件遺物的每個詞綴
 *   組合各自一疊(itemSig 含 bless/anc/attr,js/01),武器最多 210 種組合 → 疊數逼近件數。
 *   真實存檔實測:一位角色背包 187 件遺物 91 疊,而那還是詞綴上線前的存檔。
 *
 * 🚨 每個遺物 id 一定會自動保留最好的 1 件(寫死,不做成選項)。
 *   原因不是保護玩家的收藏,是**布告欄搜尋的抽獎池看的是「你現在背包和身上有沒有」**
 *   (`_ownedRelicIds` 讀 player.inv + player.eq,js/24:1704——不看圖鑑也不看倉庫)。
 *   某個 id 全部清掉 → 它回到抽獎池 → 變成「花一堆遺物換一次搜尋、搜回剛剛丟掉的那件」。
 *   所以清單上直接把那一件標成「保留」且不可選,玩家看得到自己留了什麼。
 *
 * 定價:回收 3 顆龍鑽/件,白板與三詞綴同價。
 *   為什麼是 3(實測,別憑感覺改):唯一的鑽石出口是遺物布告欄搜尋 100 鑽/次、3 欄 × 24h 冷卻
 *   → 每天最多花 300 鑽;龍鑽收購 NPC 實測給 ~80 鑽/天(5 份真實存檔 × 各 2 萬位模擬;
 *   afk-buyercompat 上線後又 +33~47%)。重度玩家掉 16.67 件遺物/天 → 3 顆/件 = 50 鑽/天
 *   = NPC 管道的 0.63×、每日上限的 17%:是有感的被動保底,但蓋不過 NPC。
 *   5 顆/件會變成 83 鑽/天 → 直接打平 NPC,那條管道就沒意義了,所以 3 是唯一站得住的整數。
 * ❌ 刻意不依詞綴數階梯定價:詞綴是我方外掛自己加的,拿它當定價基礎＝用自己的規則替自己的
 *   規則背書,而且會變成「洗詞綴賺鑽」的誘因。金幣那邊已經有核心的 ×10 了(getSellPrice)。
 *
 * 賣金幣走核心 getSellPrice(js/10:1811),我們一個數字都沒定:定價 30% × 每種詞綴 ×10。
 *   所以帶詞綴的賣金幣遠比換鑽划算(三詞綴 300 萬金 vs 3 顆鑽),白板才適合回收——
 *   這個取捨是核心既有的定價造成的,面板把兩個數字並排讓玩家自己挑。
 *
 * 🚨 龍鑽在潘朵拉那份**跨角色共用資料**(js/24,與角色存檔不同份)。動了就要對帳:
 *   加鑽 → 消耗物品 → 存檔;任何一步失敗就整串退回去(含把鑽石扣回來)。順序照 afk-dograce:
 *   **先加鑽**,萬一中途整個分頁掛掉,玩家是「拿了鑽石但東西還在」而不是「東西沒了什麼都沒拿」。
 *
 * 不做逐件「換龍鑽」按鈕:那顆會長在 js/10 openModal 的 `#modal-actions`,而那正是
 *   afk-sellguard 存在的理由(手機點兩下裝備、第二下落在販賣鈕上,實測賣掉過玩家的斗篷);
 *   何況疊數逼近件數時逐件按等於要按幾百次,根本沒解決玩家的痛點。
 *
 * 2026-11-01:合成過的 +N、第二詞綴、昇華、至高的支配(衍生 id「基底~r…」)也列進來,跟基底遺物同一組。
 * 2026-11-01 05:20 修正(玩家:強化過的遺物還是賣不掉):保留只看「基底 id 本身」的那幾件——衍生 id 是另一個 id,
 *   留著它擋不住布告欄抽獎池(_ownedRelicIds 比的是完整 id),所以 +N 那幾件不再被當成保留品,都可以選。
 *   但「全選」「只選白板」不會勾到強化過的,要自己一件一件點;確認視窗另外寫出其中幾件是強化過的。
 *
 * 優雅降級:缺 player / DB / isRelic / getSellPrice 就 console.warn 後安靜停用。
 *   龍鑽 API(pandoraGetSharedDiamonds / pandoraAdjustSharedDiamonds)不在時**只收起換鑽那顆鈕**,
 *   賣金幣照常可用。
 * 掛接:遺物收集冊頁首 ＋ 自動化分頁的「🔌 外掛」列;排在 afk-relicaffix 之後(它也包
 *   renderRelicBook,我方後包＝在最外層,插入點不會被它的說明行擠掉)。
 * ========================================================================== */
(function () {
  'use strict';

  var DIA_PER_RELIC = 3;   // 舊定價；afk-relicsell 載入時改用商人收購價（+0＝500、每 +1 多 100，最高 +15）
  var diaOf = function (id) { try { return window.__afkRelicSell ? window.__afkRelicSell.price(id) : DIA_PER_RELIC; } catch (e) { return DIA_PER_RELIC; } };
  var KEEP_PER_ID = 1;     // 每個遺物 id 至少留幾件(寫死,不做選項;原因見檔頭)

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'relicbatch', name: '遺物整理', group: '遊戲介面', def: true,
      desc: '重複的遺物一次清掉，可以賣金幣或回收換龍鑽；每個遺物一定會留最好的一件'
    });
  }
  function on() {
    try { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('relicbatch'); } catch (e) { return true; }
  }

  // ── 小工具 ────────────────────────────────────────────────
  // ⚠️ player 是 js/01 的 `let player`、DB 是 `const DB`——都不在 window 上,一律裸名 + typeof 探
  function P() { return (typeof player !== 'undefined') ? player : null; }
  function ITEMS() { try { return DB.items; } catch (e) { return null; } }
  function loaded() { var p = P(); return !!(p && p.cls); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // 2026-11-01（玩家：有詞條的遺物也要能一起賣）：合成過的 +N、第二詞綴、昇華、至高的支配（afk-relicplus 的衍生 id「基底~r…」）
  //   也列進來，跟同一件基底遺物放在同一組；「每件遺物自動留最好的 1 件」照舊（+N、昇華越高越好）。原本 +N 遺物整個不列入。
  function baseIdOf(id) { return String(id || '').split('~')[0]; }
  function isRelicId(id) {
    try { var d = ITEMS()[id], b = ITEMS()[baseIdOf(id)]; return !!(d && b && typeof isRelic === 'function' && isRelic(b)); } catch (e) { return false; }
  }
  function plusInfo(id) {
    var m = /~r(\d{1,2})(?:~((?:relic_|wpn_)[a-z0-9_]+))?(?:~a(\d))?(?:~e(\d))?/.exec(String(id || ''));
    return m ? { n: +m[1], fx: !!m[2], asc: m[3] != null ? +m[3] : null, evo: m[4] != null ? +m[4] : null } : null;
  }
  function fullNameHtml(it) {
    try {
      var h = getItemFullName(it);
      return String(h).replace(/\s*\(\d+\)\s*(<\/[^>]+>)?\s*$/, '$1');   // 核心全名尾巴帶整疊數量,數量我們自己顯示
    } catch (e) {}
    try { return esc(ITEMS()[it.id].n); } catch (e) { return esc(it.id); }
  }
  function iconOf(d) { try { return getIconUrl(d); } catch (e) { return (d && d.img) || ''; } }

  // 詞綴分數:三種各算 1(白板 0 ～ 三詞綴 3)。用來決定「保留哪一件」與清單排序。
  function affixScore(it) {
    var s = 0;
    if (it.bless === true) s++;
    if (it.anc) s++;
    if (it.attr) s++;
    var pi = plusInfo(it.id);   // +N／第二詞綴／昇華／至高的支配：排在白板與一般詞綴前面（保留的是最好的那件）
    if (pi) s += 10 * pi.n + (pi.fx ? 5 : 0) + (pi.asc != null ? 200 + 20 * pi.asc : 0) + (pi.evo != null ? 300 : 0);
    return s;
  }
  function variantKey(it) {
    return (it.id && it.id.indexOf('~') > 0 ? it.id + '#' : '') + (it.bless === true ? 'B' : '') + '|' + (it.anc || '') + '|' + (it.attr || '') + '|' + (Math.floor(Number(it.en) || 0));
  }
  function affixPills(it) {
    var out = '';
    if (it.bless === true) out += '<i class="rb-pill rb-pill-bless">祝福</i>';
    if (it.anc) out += '<i class="rb-pill rb-pill-anc">遠古系</i>';
    if (it.attr) out += '<i class="rb-pill rb-pill-attr">屬性</i>';
    return out;
  }
  function sellPriceOf(it) { try { return Math.max(0, Math.floor(getSellPrice(it) || 0)); } catch (e) { return 0; } }
  function entryCnt(it) {
    var n = Math.floor(Number(it && it.cnt));
    return (isFinite(n) && n >= 1) ? n : 1;
  }

  function warehouseItems() {
    try {
      if (typeof loadWarehouse !== 'function') return [];
      var w = loadWarehouse();
      return (w && Array.isArray(w.items)) ? w.items : [];
    } catch (e) { return []; }
  }

  // ── 龍鑽(潘朵拉共用資料) ──────────────────────────────────
  function diaReady() {
    return typeof window.pandoraGetSharedDiamonds === 'function' && typeof window.pandoraAdjustSharedDiamonds === 'function';
  }
  function diaBalance() {
    if (!diaReady()) return 0;
    var n = Number(window.pandoraGetSharedDiamonds());
    return isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  }
  function diaAdjust(delta) {
    if (!diaReady()) return { ok: false, error: '龍之鑽石系統未就緒。' };
    var r = window.pandoraAdjustSharedDiamonds(delta) || {};
    if (r.ok) return { ok: true };
    return { ok: false, error: r.error || (r.busy ? '共用資料忙碌中，請稍後再試。' : '龍之鑽石異動失敗。') };
  }
  // 動過共用鑽石就得確認角色存檔真的落盤,否則兩份資料不同步。saveGame 回非 true 一律當沒成功。
  function persistOk() {
    try { return typeof saveGame === 'function' && saveGame() === true; }
    catch (e) { console.warn('[AFK-relicbatch] saveGame failed', e); return false; }
  }

  // ── 掃描:把背包＋倉庫的遺物依 id 分組、組內依詞綴分列 ──────
  var groups = [];      // [{ id, def, name, icon, total, locked, keepKey, variants:[...] , expanded }]
  var sel = Object.create(null);   // rowKey('id::variantKey') -> 要整理幾件(true = 全部;舊寫法相容)
  // 2026-11-28 玩家建議:每列可以設數量,不必整列全賣;「全選／只選白板」可以每種另外多留 N 件
  var KEEPN_KEY = 'afk.relicbatch.keepN';
  var keepN = 0;
  try { keepN = Math.max(0, Math.min(999, parseInt(localStorage.getItem(KEEPN_KEY), 10) || 0)); } catch (e) {}
  var filter = 'avail';
  var search = '';

  function scan() {
    var p = P(), items = ITEMS();
    groups = [];
    if (!p || !items) return;
    var byId = Object.create(null);

    function add(it, source) {
      if (!it || !it.id || !isRelicId(it.id)) return;
      if (it.lock) { (byId[baseIdOf(it.id)] = byId[baseIdOf(it.id)] || newGroup(baseIdOf(it.id))).locked += entryCnt(it); return; }   // 上鎖的只計數、不列入
      var gid = baseIdOf(it.id), g = byId[gid] = byId[gid] || newGroup(gid);
      var k = variantKey(it);
      var v = g.vmap[k];
      if (!v) {
        v = g.vmap[k] = { key: k, sample: it, cnt: 0, inv: 0, wh: 0, score: affixScore(it), gold: sellPriceOf(it), plus: String(it.id).indexOf('~') > 0 };
        g.variants.push(v);
      }
      var n = entryCnt(it);
      v.cnt += n;
      if (source === 'warehouse') v.wh += n; else v.inv += n;
      g.total += n;
    }
    function newGroup(id) {
      var d = items[id];
      return { id: id, def: d, name: (d && d.n) || id, icon: iconOf(d), total: 0, locked: 0, vmap: Object.create(null), variants: [], keepKey: null, expanded: false };
    }

    (Array.isArray(p.inv) ? p.inv : []).forEach(function (it) { add(it, 'inventory'); });
    warehouseItems().forEach(function (it) { add(it, 'warehouse'); });

    for (var id in byId) {
      var g = byId[id];
      if (!g.total) continue;                         // 只有上鎖的 → 整組不列
      g.variants.sort(function (a, b) {               // 好的排前面:詞綴多 → 賣價高 → key 穩定
        return (b.score - a.score) || (b.gold - a.gold) || (a.key < b.key ? -1 : 1);
      });
      // 自動保留最好的那一件「基底 id」遺物(+N 等衍生 id 不算:留著它擋不住抽獎池,見檔頭)
      var baseV = g.variants.filter(function (v) { return !v.plus; });
      g.keepKey = baseV.length ? baseV[0].key : null;
      g.variants.forEach(function (v) { v.avail = v.cnt - (v.key === g.keepKey ? KEEP_PER_ID : 0); });
      g.availTotal = g.variants.reduce(function (s, v) { return s + Math.max(0, v.avail); }, 0);
      delete g.vmap;
      groups.push(g);
    }
    groups.sort(function (a, b) { return (b.availTotal - a.availTotal) || (a.name < b.name ? -1 : 1); });
  }

  function rowKey(gid, vkey) { return gid + '::' + vkey; }
  function visibleGroups() {
    var q = search.trim();
    return groups.filter(function (g) {
      if (q && String(g.name).indexOf(q) < 0) return false;
      if (filter === 'all') return true;
      if (filter === 'avail') return g.availTotal > 0;
      if (filter === 'plain') return g.variants.some(function (v) { return v.score === 0 && v.avail > 0; });
      if (filter === 'affix') return g.variants.some(function (v) { return v.score > 0 && v.avail > 0; });
      return true;
    });
  }
  function selectableRows(g) {
    return g.variants.filter(function (v) { return v.avail > 0; });
  }
  // 這一列實際要整理幾件(沒選 → 0;超過可整理件數就壓回去)
  function qtyOf(g, v) {
    if (!(v.avail > 0)) return 0;
    var q = sel[rowKey(g.id, v.key)];
    if (!q) return 0;
    if (q === true) return v.avail;
    q = Math.floor(Number(q) || 0);
    return Math.max(0, Math.min(v.avail, q));
  }
  // 全選／只選白板:pick(v) 決定哪些列要勾;每種遺物從最好的開始先多留 keepN 件,剩下的才選進去
  function pickRows(pick) {
    visibleGroups().forEach(function (g) {
      var left = keepN;
      selectableRows(g).forEach(function (v) {   // variants 已依「好的排前面」排序
        if (!pick(v)) return;
        var skip = Math.min(left, v.avail);
        left -= skip;
        var q = v.avail - skip;
        var k = rowKey(g.id, v.key);
        if (q > 0) sel[k] = q; else delete sel[k];
      });
    });
  }
  function selTotals() {
    var n = 0, gold = 0, dia = 0, plus = 0;
    groups.forEach(function (g) {
      g.variants.forEach(function (v) {
        var q = qtyOf(g, v);
        if (q > 0) { n += q; gold += q * v.gold; dia += q * diaOf(v.sample && v.sample.id); if (v.plus) plus += q; }
      });
    });
    return { n: n, gold: gold, dia: dia, plus: plus };
  }

  // ── 版面 ──────────────────────────────────────────────────
  var layer = null, searchTimer = null;

  function build() {
    var m = document.createElement('div');
    m.id = 'rb-modal';
    m.innerHTML =
      '<div class="rb-box">' +
        '<div class="rb-head">' +
          '<div class="rb-title">🏺 遺物整理</div>' +
          '<div class="rb-bal" id="rb-bal"></div>' +
          '<button id="rb-x" class="rb-x" type="button" aria-label="關閉">✕</button>' +
        '</div>' +
        '<div class="rb-tools">' +
          '<input id="rb-search" class="rb-search" type="search" placeholder="搜尋遺物名稱…" autocomplete="off">' +
          '<div class="rb-chips" id="rb-chips">' +
            '<button class="rb-chip is-on" data-f="avail" type="button">可整理</button>' +
            '<button class="rb-chip" data-f="plain" type="button">白板</button>' +
            '<button class="rb-chip" data-f="affix" type="button">有詞綴</button>' +
            '<button class="rb-chip" data-f="all" type="button">全部</button>' +
          '</div>' +
        '</div>' +
        '<div class="rb-note">每個遺物會自動留最好的 1 件（未強化的），標「保留」的那列不會被清掉。強化過的（+N、昇華）可以賣，但「全選」不會勾到，要自己點。選取後可以用 －／＋ 調整這一列要整理幾件。</div>' +
        '<div class="rb-acts">' +
          '<button id="rb-all" class="rb-mini" type="button">全選</button>' +
          '<button id="rb-plain" class="rb-mini" type="button">只選白板</button>' +
          '<button id="rb-none" class="rb-mini" type="button">取消選取</button>' +
          '<label class="rb-keepn" title="按「全選」「只選白板」時，每種遺物除了自動保留的那 1 件，再從最好的開始多留這麼多件">' +
            '每種多留 <input id="rb-keepn" class="rb-num" type="number" min="0" max="999" step="1" inputmode="numeric" value="' + keepN + '"> 件' +
          '</label>' +
        '</div>' +
        '<div id="rb-list" class="rb-list"></div>' +
        '<div class="rb-foot">' +
          '<div class="rb-sum" id="rb-sum"></div>' +
          '<div class="rb-btns">' +
            '<button id="rb-sell" class="rb-go rb-go-gold" type="button" disabled>賣出換金幣</button>' +
            '<button id="rb-dia" class="rb-go rb-go-dia" type="button" disabled>回收換龍鑽</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);

    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    document.getElementById('rb-x').addEventListener('click', close);
    document.getElementById('rb-sell').addEventListener('click', function () { runAction('gold'); });
    document.getElementById('rb-dia').addEventListener('click', function () { runAction('dia'); });

    document.getElementById('rb-all').addEventListener('click', function () {
      pickRows(function (v) { return !v.plus; });   // 強化過的要自己點
      render();
    });
    document.getElementById('rb-plain').addEventListener('click', function () {
      sel = Object.create(null);
      pickRows(function (v) { return v.score === 0 && !v.plus; });
      render();
    });
    var kn = document.getElementById('rb-keepn');
    kn.addEventListener('change', function () {
      keepN = Math.max(0, Math.min(999, Math.floor(Number(kn.value) || 0)));
      kn.value = keepN;
      try { localStorage.setItem(KEEPN_KEY, String(keepN)); } catch (e) {}
    });
    document.getElementById('rb-none').addEventListener('click', function () { sel = Object.create(null); render(); });

    document.getElementById('rb-chips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.rb-chip') : null;
      if (!b) return;
      filter = b.dataset.f;
      render();
    });

    var s = document.getElementById('rb-search');
    s.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        search = s.value || '';
        var lv = document.getElementById('rb-list'); if (lv) lv.scrollTop = 0;
        render();
      }, 150);
    });

    // 事件委派:展開/收合整組、切換單列勾選
    document.getElementById('rb-list').addEventListener('click', function (e) {
      var head = e.target.closest ? e.target.closest('.rb-g-head') : null;
      if (head) {
        var g0 = groups.filter(function (x) { return x.id === head.dataset.id; })[0];
        if (g0) { g0.expanded = !g0.expanded; render(); }
        return;
      }
      var row = e.target.closest ? e.target.closest('.rb-v[data-k]') : null;
      if (!row) return;
      var k = row.dataset.k;
      var qb = e.target.closest('[data-q]');
      if (qb || e.target.closest('.rb-q')) {   // 數量控制:不切換勾選
        if (!qb) return;
        var av = Number(row.dataset.av) || 0;
        var cur = sel[k] === true ? av : Math.floor(Number(sel[k]) || 0);
        var op = qb.dataset.q;
        var nq = op === 'all' ? av : op === '+' ? cur + 1 : cur - 1;
        nq = Math.max(1, Math.min(av, nq));
        sel[k] = nq;
        render();
        return;
      }
      if (sel[k]) delete sel[k]; else sel[k] = true;
      render();
    });
    // 直接打數字(按 Enter 或離開輸入框才生效,避免打到一半畫面重畫)
    document.getElementById('rb-list').addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp || !inp.classList || !inp.classList.contains('rb-qin')) return;
      var row = inp.closest('.rb-v[data-k]');
      if (!row) return;
      var av = Number(row.dataset.av) || 0;
      var nq = Math.floor(Number(inp.value) || 0);
      if (nq <= 0) delete sel[row.dataset.k];
      else sel[row.dataset.k] = Math.min(av, nq);
      render();
    });
    document.getElementById('rb-list').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.classList && e.target.classList.contains('rb-qin')) e.target.blur();
    });
  }

  function render() {
    var host = document.getElementById('rb-list');
    if (!host) return;
    var chips = document.querySelectorAll('#rb-chips .rb-chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('is-on', chips[i].dataset.f === filter);

    var vis = visibleGroups();
    if (!vis.length) {
      host.innerHTML = '<div class="rb-empty">' +
        (groups.length ? '沒有符合的遺物。' : '背包和倉庫裡沒有可整理的遺物。') + '</div>';
    } else {
      host.innerHTML = vis.map(renderGroup).join('');
    }

    var t = selTotals();
    var sum = document.getElementById('rb-sum');
    if (sum) {
      sum.innerHTML = t.n
        ? '已選 <b>' + t.n + '</b> 件　<span class="rb-gold">💰 ' + t.gold.toLocaleString() + '</span>　<span class="rb-dia">🔷 ' + t.dia + '</span>'
        : '<span class="rb-dim">點一列來選取</span>';
    }
    var bd = document.getElementById('rb-dia'), bs = document.getElementById('rb-sell');
    if (bs) bs.disabled = !t.n;
    if (bd) { bd.disabled = !t.n; bd.style.display = diaReady() ? '' : 'none'; }
    var bal = document.getElementById('rb-bal');
    if (bal) bal.innerHTML = diaReady() ? '🔷 <b>' + diaBalance().toLocaleString() + '</b>' : '';
  }

  function renderGroup(g) {
    var picked = selectableRows(g).reduce(function (s, v) { return s + qtyOf(g, v); }, 0);
    var head =
      '<div class="rb-g-head' + (g.expanded ? ' is-open' : '') + '" data-id="' + esc(g.id) + '">' +
        '<img class="rb-ico" src="' + esc(g.icon) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<div class="rb-g-main">' +
          '<div class="rb-g-name">' + esc(g.name) + '</div>' +
          '<div class="rb-g-sub">共 ' + g.total + ' 件' +
            (g.availTotal ? '　可整理 <b>' + g.availTotal + '</b>' : '　<span class="rb-dim">只有保留的那件</span>') +
            (g.locked ? '　<span class="rb-lockdim">🔒 ' + g.locked + '</span>' : '') +
          '</div>' +
        '</div>' +
        (picked ? '<span class="rb-count">已選 ' + picked + '</span>' : '') +
        '<span class="rb-caret">' + (g.expanded ? '▾' : '▸') + '</span>' +
      '</div>';
    if (!g.expanded) return '<div class="rb-g">' + head + '</div>';

    var rows = g.variants.map(function (v) {
      var keep = (v.key === g.keepKey);
      var k = rowKey(g.id, v.key);
      var q = qtyOf(g, v);
      var isSel = q > 0;
      var srcTxt = [];
      if (v.inv) srcTxt.push('背包 ' + v.inv);
      if (v.wh) srcTxt.push('倉庫 ' + v.wh);
      return '<div class="rb-v' + (isSel ? ' is-sel' : '') + (v.avail > 0 ? '' : ' is-keep') + '"' +
             (v.avail > 0 ? ' data-k="' + esc(k) + '" data-av="' + v.avail + '"' : '') + '>' +
        '<span class="rb-ck' + (isSel ? ' on' : '') + '">' + (v.avail > 0 ? (isSel ? '✓' : '') : '🔒') + '</span>' +
        '<span class="rb-v-name">' + fullNameHtml(v.sample) + affixPills(v.sample) + '</span>' +
        '<span class="rb-v-src">' + esc(srcTxt.join('・')) + '</span>' +
        (isSel && v.avail > 1
          ? '<span class="rb-q">' +
              '<button class="rb-qb" type="button" data-q="-"' + (q <= 1 ? ' disabled' : '') + '>－</button>' +
              '<input class="rb-qin rb-num" type="number" min="1" max="' + v.avail + '" step="1" inputmode="numeric" value="' + q + '">' +
              '<button class="rb-qb" type="button" data-q="+"' + (q >= v.avail ? ' disabled' : '') + '>＋</button>' +
              '<button class="rb-qb rb-qall" type="button" data-q="all"' + (q >= v.avail ? ' disabled' : '') + '>全部</button>' +
            '</span>'
          : '') +
        '<span class="rb-v-n">' +
          (keep && v.cnt > v.avail ? '<i class="rb-pill rb-pill-keep">保留 1</i>' : '') +
          (v.avail > 0 ? (isSel && v.avail > 1 ? '/ ' : '') + '<b>' + v.avail + '</b> 件' : '') +
        '</span>' +
        // 整列都被保留(avail 0)就不印價格——那是「拿不到的錢」,寫出來只會誤導
        (v.avail > 0
          ? '<span class="rb-v-price"><i class="rb-gold">💰 ' + (v.gold * (q || v.avail)).toLocaleString() + '</i>' +
            (diaReady() ? '<i class="rb-dia">🔷 ' + ((q || v.avail) * diaOf(v.sample && v.sample.id)) + '</i>' : '') + '</span>'
          : '<span class="rb-v-price"></span>') +
      '</div>';
    }).join('');
    return '<div class="rb-g is-open">' + head + '<div class="rb-vs">' + rows + '</div></div>';
  }

  // ── 執行 ──────────────────────────────────────────────────
  // 依「目前選取」重新從實際資料取件(不用畫面上的快照),回傳 { ok, taken, gold, restore }
  function consumeSelected() {
    var p = P();
    if (!p || !Array.isArray(p.inv)) return { ok: false, error: '角色資料尚未就緒。' };

    var want = Object.create(null);   // id\0vkey -> 還要拿幾件
    var goldSum = 0, takenTotal = 0;
    groups.forEach(function (g) {
      g.variants.forEach(function (v) {
        var q = qtyOf(g, v);
        if (q > 0) want[rowKey(g.id, v.key)] = q;
      });
    });

    var invSnap = p.inv.map(function (it) { return it; });
    var invCnt = p.inv.map(entryCnt);
    var whBefore = null;

    // 背包
    var removeInv = [];
    for (var i = 0; i < p.inv.length; i++) {
      var it = p.inv[i];
      if (!it || it.lock || !isRelicId(it.id)) continue;
      var k = rowKey(baseIdOf(it.id), variantKey(it));
      if (!want[k]) continue;
      var take = Math.min(entryCnt(it), want[k]);
      if (take <= 0) continue;
      want[k] -= take; takenTotal += take; goldSum += take * sellPriceOf(it);
      var left = entryCnt(it) - take;
      if (left <= 0) removeInv.push(it); else it.cnt = left;
    }
    if (removeInv.length) p.inv = p.inv.filter(function (x) { return removeInv.indexOf(x) < 0; });

    // 倉庫(整份讀出→改→寫回,失敗就整串放棄)
    var needWh = false;
    for (var kk in want) { if (want[kk] > 0) { needWh = true; break; } }
    if (needWh) {
      var w = null;
      try { w = (typeof loadWarehouse === 'function') ? loadWarehouse() : null; } catch (e) {}
      if (!w || !Array.isArray(w.items)) { restoreInv(); return { ok: false, error: '讀不到倉庫資料，請重開視窗再試。' }; }
      whBefore = JSON.parse(JSON.stringify(w));
      var removeWh = [];
      for (var j = 0; j < w.items.length; j++) {
        var wi = w.items[j];
        if (!wi || wi.lock || !isRelicId(wi.id)) continue;
        var wk = rowKey(baseIdOf(wi.id), variantKey(wi));
        if (!want[wk]) continue;
        var wtake = Math.min(entryCnt(wi), want[wk]);
        if (wtake <= 0) continue;
        want[wk] -= wtake; takenTotal += wtake; goldSum += wtake * sellPriceOf(wi);
        var wleft = entryCnt(wi) - wtake;
        if (wleft <= 0) removeWh.push(wi); else wi.cnt = wleft;
      }
      if (removeWh.length) w.items = w.items.filter(function (x) { return removeWh.indexOf(x) < 0; });
      var okw = false;
      try { okw = (typeof saveWarehouse === 'function') && saveWarehouse(w) !== false; } catch (e) { okw = false; }
      if (!okw) { restoreInv(); return { ok: false, error: '倉庫寫入失敗，什麼都沒有變動。' }; }
    }

    function restoreInv() {
      p.inv = invSnap;
      for (var z = 0; z < invSnap.length; z++) invSnap[z].cnt = invCnt[z];
    }
    function restoreAll() {
      restoreInv();
      if (whBefore) {
        try { if (typeof loadWarehouse === 'function') loadWarehouse(); } catch (e) {}   // 先重讀,讓 js/12 的 uid 快照跟上(同 js/24 的回滾註解)
        try { if (typeof saveWarehouse === 'function') saveWarehouse(whBefore); } catch (e) {}
      }
    }
    return { ok: true, taken: takenTotal, gold: goldSum, restore: restoreAll };
  }

  function runAction(mode) {
    if (!loaded()) return;
    var t = selTotals();
    if (!t.n) return;
    if (mode === 'dia' && !diaReady()) return;

    var msg = mode === 'dia'
      ? '回收 ' + t.n + ' 件遺物，換 ' + t.dia + ' 顆龍之鑽石？'
      : '賣出 ' + t.n + ' 件遺物，換 ' + t.gold.toLocaleString() + ' 金幣？';
    if (t.plus) msg += '\n其中 ' + t.plus + ' 件是強化過的遺物（+N／第二詞綴／昇華）。';
    var go = function () { doAction(mode); };
    if (window.AFK_UI && typeof AFK_UI.confirm === 'function') {
      AFK_UI.confirm({ title: mode === 'dia' ? '回收換龍鑽' : '賣出換金幣', message: msg + '\n交出去就拿不回來。', okText: '確定', cancelText: '取消', danger: true, onOk: go });
    } else if (typeof confirm === 'function') {
      if (confirm(msg + ' 交出去就拿不回來。')) go();
    } else { go(); }
  }

  function doAction(mode) {
    var t = selTotals();
    var p = P();
    if (!p || !t.n) return;

    // 🚨 先加鑽再消耗:萬一中途整個分頁掛掉,玩家是「拿了鑽石但東西還在」,而不是「東西沒了卻什麼都沒拿」。
    var diaGiven = 0;
    if (mode === 'dia') {
      var r = diaAdjust(t.dia);
      if (!r.ok) { toast(r.error || '龍之鑽石異動失敗。', true); return; }
      diaGiven = t.dia;
    }

    var res = consumeSelected();
    if (!res.ok) {
      if (diaGiven) diaAdjust(-diaGiven);
      toast(res.error || '整理失敗，什麼都沒有變動。', true);
      return;
    }

    var goldBefore = Math.max(0, Math.floor(Number(p.gold) || 0));
    if (mode === 'gold') p.gold = goldBefore + res.gold;

    if (!persistOk()) {   // 存檔沒落盤 → 整串退回去(鑽石也要扣回來,否則兩份資料不同步)
      if (mode === 'gold') p.gold = goldBefore;
      res.restore();
      if (diaGiven) diaAdjust(-diaGiven);
      toast('存檔失敗，什麼都沒有變動。', true);
      return;
    }

    sel = Object.create(null);
    try { if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
    toast(mode === 'dia'
      ? '整理了 ' + res.taken + ' 件遺物，獲得龍之鑽石 × ' + diaGiven + '。'
      : '整理了 ' + res.taken + ' 件遺物，獲得 ' + res.gold.toLocaleString() + ' 金幣。');
    scan();
    render();
  }

  function toast(text, bad) {
    try {
      if (typeof logSys === 'function') {
        logSys('<span class="' + (bad ? 'text-red-400' : 'text-amber-300') + '">' + esc(text) + '</span>');
        return;
      }
    } catch (e) {}
    try { console.log('[AFK-relicbatch] ' + text); } catch (e) {}
  }

  // ── 開關視窗 ──────────────────────────────────────────────
  function open() {
    if (!on()) return;
    if (!loaded()) return;
    if (!document.getElementById('rb-modal')) { injectCss(); build(); }
    try { if (window.AFK_BANNER) AFK_BANNER.remeasure(); } catch (e) {}
    sel = Object.create(null); filter = 'avail'; search = '';
    var s = document.getElementById('rb-search'); if (s) s.value = '';
    var lv = document.getElementById('rb-list'); if (lv) lv.scrollTop = 0;
    scan();
    document.getElementById('rb-modal').style.display = 'flex';
    render();
    layer = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(doClose) : null;   // 手機返回鍵 / ESC 可關
  }
  function close() { if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else doClose(); }
  function doClose() {
    layer = null;
    var m = document.getElementById('rb-modal');
    if (m) m.style.display = 'none';
  }

  // ── 入口 ①:遺物收集冊頁首 ────────────────────────────────
  function hookRelicBook() {
    if (typeof window.renderRelicBook !== 'function' || window.renderRelicBook.__afkRelicBatch) return false;
    var orig = window.renderRelicBook;
    window.renderRelicBook = function () {
      var ret = orig.apply(this, arguments);
      if (on()) {
        try {
          var host = document.getElementById('relic-book-body');
          if (host && !host.querySelector('#rb-open')) {
            var b = document.createElement('button');
            b.id = 'rb-open'; b.type = 'button'; b.className = 'rb-open';
            b.innerHTML = '🧹 整理重複遺物';
            b.addEventListener('click', open);
            host.insertBefore(b, host.firstChild);
          }
        } catch (e) { /* 入口沒插上不影響功能本體 */ }
      }
      return ret;
    };
    window.renderRelicBook.__afkRelicBatch = true;
    return true;
  }

  // ── 入口 ②:自動化分頁的「🔌 外掛」列(沿用 afk-training / afk-dex 的共用列) ──
  function injectAutoNav() {
    var panel = document.getElementById('tab-automation');
    if (!panel) return false;
    if (document.getElementById('m-afk-nav-relicbatch')) return true;
    var row = document.getElementById('m-afk-navrow');
    if (!row) {
      row = document.createElement('div');
      row.id = 'm-afk-navrow';
      row.className = 'bg-slate-800 p-3 rounded-lg border border-slate-700';
      row.innerHTML = '<div class="text-sm text-amber-400 mb-2 border-b border-slate-700 pb-1 font-bold">🔌 外掛</div>' +
        '<div id="m-afk-navrow-btns" style="display:flex;gap:8px;flex-wrap:wrap;"></div>';
      panel.appendChild(row);
    }
    var b = document.createElement('button');
    b.id = 'm-afk-nav-relicbatch'; b.type = 'button';
    b.className = 'btn py-2 text-sm bg-slate-700 hover:bg-slate-600 border-slate-500';
    b.style.width = '100%'; b.style.marginTop = '8px';
    b.textContent = '🏺 遺物整理';
    b.addEventListener('click', open);
    row.appendChild(b);
    return true;
  }

  // ── CSS ───────────────────────────────────────────────────
  function injectCss() {
    if (document.getElementById('rb-css')) return;
    var st = document.createElement('style');
    st.id = 'rb-css';
    st.textContent = [
      /* 遺物收集冊頁首那顆入口鈕 */
      '.rb-open{display:block;width:100%;margin:0 0 12px;padding:9px 12px;border:1px solid #0e7490;border-radius:9px;',
      '  background:linear-gradient(135deg,#0b3b4f,#0e5a70);color:#a5f3fc;font-weight:800;font-size:14px;cursor:pointer;',
      '  font-family:inherit;transition:filter .12s;}',
      '.rb-open:hover{filter:brightness(1.18)}',
      /* 視窗外框:頂端讓開橫幅(--orig-bar-h 由 afk-banner 量;沒人設時 0 剛好正確) */
      '#rb-modal{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9700;background:rgba(2,6,23,.72);',
      '  display:none;align-items:center;justify-content:center;padding:14px;}',
      '.rb-box{width:min(720px,96vw);display:flex;flex-direction:column;',
      '  height:min(calc((100vh - var(--orig-bar-h,0px) - var(--m-nav-h,0px)) * .92),820px);',
      '  height:min(calc((100dvh - var(--orig-bar-h,0px) - var(--m-nav-h,0px)) * .92),820px);',
      '  background:#0b1220;border:2px solid #0e7490;border-radius:14px;overflow:hidden;',
      '  box-shadow:0 22px 60px rgba(0,0,0,.75);color:#e2e8f0;font-family:inherit;}',
      /* 標題列:沿用遺物收集冊的藍 */
      '.rb-head{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:11px 14px;',
      '  border-bottom:1px solid #155e75;background:linear-gradient(to bottom,#0b2e40,#08222e);}',
      '.rb-title{flex:1;min-width:0;font-size:17px;font-weight:900;color:#38bdf8;',
      '  text-shadow:0 0 6px rgba(56,189,248,.55);letter-spacing:.02em;}',
      '.rb-bal{flex:0 0 auto;font-size:13px;color:#a5f3fc;}',
      '.rb-x{flex:0 0 auto;width:30px;height:30px;border:1px solid #475569;border-radius:7px;background:#1e293b;',
      '  color:#cbd5e1;font-size:14px;line-height:1;cursor:pointer;padding:0;font-family:inherit;}',
      '.rb-x:hover{background:#334155}',
      /* 工具列 */
      '.rb-tools{flex:0 0 auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px 8px;}',
      '.rb-search{flex:1;min-width:150px;box-sizing:border-box;background:#0f172a;border:1px solid #334155;',
      '  color:#e2e8f0;border-radius:8px;padding:8px 11px;font-size:15px;font-family:inherit;}',
      '.rb-search:focus{outline:none;border-color:#0e7490}',
      '.rb-chips{display:flex;gap:5px;flex-wrap:wrap}',
      '.rb-chip{padding:6px 11px;border:1px solid #334155;border-radius:999px;background:#0f172a;color:#94a3b8;',
      '  font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;transition:all .12s;}',
      '.rb-chip:hover{border-color:#475569;color:#cbd5e1}',
      '.rb-chip.is-on{background:#0e7490;border-color:#22d3ee;color:#ecfeff}',
      '.rb-note{flex:0 0 auto;padding:0 14px 8px;font-size:12px;color:#7dd3fc;}',
      '.rb-acts{flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0 14px 9px;border-bottom:1px solid #1e293b;}',
      '.rb-mini{padding:5px 10px;border:1px solid #475569;border-radius:7px;background:#1e293b;color:#cbd5e1;',
      '  font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;}',
      '.rb-mini:hover{background:#334155}',
      /* 清單 */
      '.rb-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:9px 10px;}',
      '.rb-empty{padding:44px 16px;text-align:center;color:#64748b;font-size:13px;}',
      '.rb-g{margin-bottom:6px;border:1px solid #1e293b;border-radius:10px;background:#0f172a;overflow:hidden;}',
      '.rb-g.is-open{border-color:#155e75}',
      '.rb-g-head{display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer;transition:background .12s;}',
      '.rb-g-head:hover{background:#14203a}',
      '.rb-ico{flex:0 0 auto;width:38px;height:38px;object-fit:contain;}',
      '.rb-g-main{flex:1;min-width:0}',
      '.rb-g-name{font-size:14px;font-weight:800;color:#38bdf8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.rb-g-sub{font-size:11.5px;color:#94a3b8;margin-top:1px}',
      '.rb-g-sub b{color:#e2e8f0}',
      '.rb-count{flex:0 0 auto;font-size:11px;font-weight:800;color:#0b1220;background:#22d3ee;border-radius:999px;padding:2px 8px;}',
      '.rb-caret{flex:0 0 auto;color:#64748b;font-size:13px;width:12px;text-align:center}',
      '.rb-vs{border-top:1px solid #1e293b;background:#0b1220;padding:4px}',
      /* 詞綴列 */
      '.rb-v{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:8px;cursor:pointer;',
      '  border:1px solid transparent;transition:background .1s,border-color .1s;}',
      '.rb-v:hover{background:#14203a}',
      '.rb-v.is-sel{background:#0c3a45;border-color:#22d3ee}',
      '.rb-v.is-keep{cursor:default;opacity:.62}',
      '.rb-v.is-keep:hover{background:transparent}',
      '.rb-ck{flex:0 0 auto;width:19px;height:19px;border:1px solid #475569;border-radius:5px;background:#0f172a;',
      '  display:flex;align-items:center;justify-content:center;font-size:12px;color:#0b1220;font-weight:900;}',
      '.rb-ck.on{background:#22d3ee;border-color:#22d3ee}',
      '.rb-v-name{flex:1;min-width:0;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.rb-v-src{flex:0 0 auto;font-size:10.5px;color:#64748b;white-space:nowrap}',
      '.rb-v-n{flex:0 0 auto;font-size:11.5px;color:#94a3b8;white-space:nowrap}',
      '.rb-v-n b{color:#e2e8f0;font-size:12.5px}',
      '.rb-v-price{flex:0 0 auto;display:flex;flex-direction:column;align-items:flex-end;gap:1px;font-size:10.5px;font-style:normal;min-width:66px}',
      '.rb-v-price i{font-style:normal}',
      /* 數量 */
      '.rb-q{flex:0 0 auto;display:inline-flex;align-items:center;gap:3px;cursor:default}',
      '.rb-qb{min-width:24px;height:24px;padding:0 6px;border-radius:6px;border:1px solid #155e75;background:#0f2a36;',
      '  color:#a5f3fc;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;}',
      '.rb-qb:disabled{opacity:.35;cursor:default}',
      '.rb-qb:not(:disabled):hover{background:#164e63}',
      '.rb-num{width:46px;height:24px;padding:0 4px;border-radius:6px;border:1px solid #334155;background:#0b1220;',
      '  color:#f8fafc;font-size:12px;text-align:center;font-family:inherit;-moz-appearance:textfield;}',
      '.rb-num::-webkit-inner-spin-button,.rb-num::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}',
      '.rb-keepn{display:inline-flex;align-items:center;gap:4px;margin-left:auto;font-size:11.5px;color:#94a3b8;white-space:nowrap}',
      '.rb-gold{color:#fbbf24;font-style:normal}',
      '.rb-dia{color:#67e8f9;font-style:normal}',
      '.rb-dim{color:#64748b}',
      '.rb-lockdim{color:#94a3b8}',
      /* 詞綴小標 */
      '.rb-pill{display:inline-block;margin-left:4px;padding:0 5px;border-radius:4px;font-size:9.5px;font-style:normal;',
      '  font-weight:800;line-height:15px;vertical-align:middle;}',
      '.rb-pill-bless{background:#1e3a8a;color:#bfdbfe}',
      '.rb-pill-anc{background:#4c1d95;color:#ddd6fe}',
      '.rb-pill-attr{background:#065f46;color:#a7f3d0}',
      '.rb-pill-keep{background:#334155;color:#e2e8f0;margin:0 5px 0 0}',
      /* 底部 */
      '.rb-foot{flex:0 0 auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;',
      '  border-top:1px solid #155e75;background:#0a1729;}',
      '.rb-sum{flex:1;min-width:130px;font-size:13px;color:#cbd5e1}',
      '.rb-sum b{color:#f8fafc;font-size:15px}',
      '.rb-btns{display:flex;gap:8px}',
      '.rb-go{padding:9px 15px;border-radius:9px;border:1px solid;font-size:13.5px;font-weight:800;',
      '  cursor:pointer;font-family:inherit;transition:filter .12s;}',
      '.rb-go:disabled{opacity:.38;cursor:not-allowed}',
      '.rb-go:not(:disabled):hover{filter:brightness(1.16)}',
      '.rb-go-gold{border-color:#b45309;background:linear-gradient(135deg,#78350f,#b45309);color:#fef3c7}',
      '.rb-go-dia{border-color:#0891b2;background:linear-gradient(135deg,#0e5a70,#0891b2);color:#ecfeff}',
      /* 手機 */
      '@media(max-width:760px){',
      '  #rb-modal{padding:0}',
      '  .rb-box{width:100vw;border-radius:0;border-left:0;border-right:0;',
      '    height:calc(100vh - var(--orig-bar-h,0px) - var(--m-nav-h,0px));',
      '    height:calc(100dvh - var(--orig-bar-h,0px) - var(--m-nav-h,0px));}',
      '  .rb-v-src{display:none}',
      '  .rb-v{flex-wrap:wrap}',
      '  .rb-q{order:9;flex-basis:100%;justify-content:flex-end;margin-top:2px}',
      '  .rb-title{font-size:16px}',
      '  .rb-go{flex:1;padding:11px 10px}',
      '  .rb-btns{width:100%}',
      '}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  // ── 起動 ──────────────────────────────────────────────────
  function init() {
    if (typeof isRelic !== 'function' || typeof getSellPrice !== 'function' || !ITEMS()) {
      console.warn('[AFK-relicbatch] 缺少 isRelic / getSellPrice / DB，遺物整理停用（遊戲照常運作）。');
      return;
    }
    injectCss();
    var okBook = hookRelicBook();
    var tries = 0;
    var t = setInterval(function () {
      var okNav = injectAutoNav();
      if (okNav || ++tries > 40) clearInterval(t);
    }, 250);
    injectAutoNav();
    window.AFK_RELICBATCH = { open: open, close: close, groups: function () { scan(); return groups; } };
    console.log('[AFK-relicbatch] hooks OK — 遺物整理（賣金幣／回收換龍鑽 ' + DIA_PER_RELIC + ' 顆・每個遺物自動留 ' + KEEP_PER_ID + ' 件）'
      + (okBook ? '' : '・收集冊入口未掛上'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-relicbatch.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-stackdot.js */
/* ============================================================================
 * afk-stackdot.js — 可疊層的中毒／灼燒（玩家 2026-10-21 指定）
 *
 * 核心的中毒、灼燒每隻怪同時只能有一個；遺物規格需要「中毒疊 N 層」「灼燒疊 N 層」，
 * 所以另做一套跟出血一樣「一層一筆」的機制，跟核心原本的中毒／灼燒並存、互不影響。
 *
 * 規則（docs/relic-ascension-spec.md）：
 *   ‧上限 20 層；規格有寫「疊 N 層」才能疊，沒寫的永遠只有 1 層（呼叫時不給層數＝1 層）
 *   ‧滿層後再施加：移除最舊的一層、補上新的一層（同出血）
 *   ‧每秒結算一次，所有層加總；同樣受「持續傷害每秒最多扣最大 HP 1%」的上限（__afkDotCap）
 *
 * 給其他外掛呼叫：
 *   window.__afkStackDot.apply(mob, 'poison' | 'burn', 每秒傷害, 持續秒數, 最多幾層, 施加者)
 *   window.__afkStackDot.layers(mob, 'poison')   // 目前層數
 * ========================================================================== */
(function () {
  'use strict';
  var MAX = 20;
  var NAME = { poison: '中毒', burn: '灼燒' };
  var apply = function (m, kind, dps, durSec, maxLayers, src) {
    if (!m || m._dead || !NAME[kind] || !(dps > 0)) return 0;
    var cap = Math.max(1, Math.min(MAX, Math.floor(Number(maxLayers) || 1)));
    var st = m._afkStack || (m._afkStack = {});
    var arr = st[kind] || (st[kind] = []);
    st[kind + 'Cap'] = Math.max(cap, st[kind + 'Cap'] || 0);   // 多來源共用：取曾出現過的最高上限（同出血）
    while (arr.length >= st[kind + 'Cap']) arr.shift();
    arr.push({ dps: Math.max(1, Math.floor(dps)), ticksLeft: Math.max(1, Math.round((Number(durSec) || 8) * 10)) });
    st[kind + 'Src'] = src || 'player';
    return arr.length;
  };
  var layers = function (m, kind) { return (m && m._afkStack && m._afkStack[kind]) ? m._afkStack[kind].length : 0; };
  var process = function (m, i) {
    var st = m && m._afkStack; if (!st) return false;
    var t = (typeof state !== 'undefined' && state) ? state.ticks : 0;
    for (var kind in NAME) {
      var arr = st[kind]; if (!arr || !arr.length) continue;
      var sum = 0;
      for (var k = arr.length - 1; k >= 0; k--) { arr[k].ticksLeft--; if (t % 10 === 0) sum += arr[k].dps; if (arr[k].ticksLeft <= 0) arr.splice(k, 1); }
      if (!arr.length) st[kind + 'Cap'] = 0;
      if (sum > 0) {
        if (typeof window.__afkDotCap === 'function') sum = window.__afkDotCap(m, sum);
        if (sum > 0) {
          if(window.AFK_CARD_COMBAT)sum=window.AFK_CARD_COMBAT.damage(window.AFK_CARD_COMBAT.sourceActor(st[kind + 'Src']),m,sum,{kind:'dot',dotCapped:true}); m.curHp -= sum; m.justHit /* card-combat:stack-dot */ = kind === 'burn' ? 'fire' : 'magic';
          try { mobWake(m); } catch (e) {}
          try { if (typeof _dpsCreditDot === 'function') _dpsCreditDot(st[kind + 'Src'], sum); } catch (e) {}
          try { if (!state.ff) logCombat('<span class="' + getMobColor(m.lv) + '">' + m.n + '</span> 受到' + NAME[kind] + '傷害 ' + sum + ' 點（' + (arr.length || 1) + ' 層）。', 'dot'); } catch (e) {}
          if (m.curHp <= 0) { killMob(i); return true; }
        }
      }
    }
    return false;
  };
  if (typeof window.processMobStatusTick === 'function') {
    var oProc = window.processMobStatusTick;
    window.processMobStatusTick = function (m, i) {
      var dead = oProc.apply(this, arguments);
      if (dead) return dead;
      try { return process(m, i) || false; } catch (e) { return false; }
    };
  }
  window.__afkStackDot = { apply: apply, layers: layers, MAX: MAX };
  console.log('[AFK-stackdot] 已啟用：可疊層中毒／灼燒（上限 20 層）');
})();

}catch(e){try{console.error("[pack] afk-stackdot.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
