var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());// ===== 可拖曳共用倉庫視窗（資料操作沿用 js/12-npc-quests.js）=====
(function () {var __pi=__P.e(2171);try{
    let drag = null;
    function el(id) { return document.getElementById(id); }

    window.warehouseWindowIsOpen = function () {var __pi=__P.e(2164);try{
        const win = el('warehouse-window');
        return !!win && !win.classList.contains('hidden');
    }finally{__P.x(__pi)}};

    window.openWarehouseWindow = function () {var __pi=__P.e(2165);try{
        const win = el('warehouse-window');
        const content = el('warehouse-window-content');
        if (!win || !content) return;
        win.classList.remove('hidden');
        win.setAttribute('aria-hidden', 'false');
        if (typeof renderWarehouseNPC === 'function') renderWarehouseNPC(content);
    }finally{__P.x(__pi)}};

    window.closeWarehouseWindow = function () {var __pi=__P.e(2166);try{
        const win = el('warehouse-window');
        if (!win) return;
        win.classList.add('hidden');
        win.setAttribute('aria-hidden', 'true');
    }finally{__P.x(__pi)}};

    function init() {var __pi=__P.e(2170);try{
        const frame = el('warehouse-window-frame');
        const handle = el('warehouse-window-drag');
        const close = el('warehouse-window-close');
        if (!frame || !handle || !close) return;
        close.onclick = closeWarehouseWindow;

        handle.addEventListener('pointerdown', function (event) {var __pi=__P.e(2167);try{
            if (document.body.classList.contains('m-unified')) return;
            if (event.target.closest('button, input, select')) return;
            const rect = frame.getBoundingClientRect();
            drag = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top };
            handle.setPointerCapture(event.pointerId);
            // 🗑️ 移除 classList.add('is-dragging')：三份樣式表(style/floating-ui/tailwind-built)皆無此選擇器、亦無任何 JS 讀取 → 純無效果的狀態標記。
            event.preventDefault();
        }finally{__P.x(__pi)}});
        handle.addEventListener('pointermove', function (event) {var __pi=__P.e(2168);try{
            if (!drag || drag.id !== event.pointerId) return;
            const maxX = Math.max(0, innerWidth - frame.offsetWidth);
            const maxY = Math.max(0, innerHeight - frame.offsetHeight);
            frame.style.left = Math.max(0, Math.min(maxX, event.clientX - drag.dx)) + 'px';
            frame.style.top = Math.max(0, Math.min(maxY, event.clientY - drag.dy)) + 'px';
            frame.style.transform = 'none';
        }finally{__P.x(__pi)}});
        function stop(event) {var __pi=__P.e(2169);try{
            if (!drag || drag.id !== event.pointerId) return;
            drag = null;   // 🗑️ 同上：原 classList.remove('is-dragging') 一併移除
        }finally{__P.x(__pi)}}
        handle.addEventListener('pointerup', stop);
        handle.addEventListener('pointercancel', stop);
    }finally{__P.x(__pi)}}

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
}finally{__P.x(__pi)}})();
