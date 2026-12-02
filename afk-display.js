var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Keep projectile motion on transform/opacity; preserve native timing/geometry. */
(function () {
    'use strict';var __pi=__P.e(3321);try{
    var T = window.AFK_TOGGLES, frames = new WeakMap();
    window.__afkProjectileFrame = function (el, x, y, width, height, flip, src) {var __pi=__P.e(3320);try{
        if (T && !T.enabled('perf-render')) {
            if (frames.has(el)) { el.style.transform = flip ? 'scaleX(-1)' : ''; el.style.willChange = ''; frames.delete(el); }
            return false;
        }
        var previous = frames.get(el);
        if (!previous) {
            previous = {}; frames.set(el, previous);
            el.style.left = '0px'; el.style.top = '0px';
            // A short-lived hint only on active projectiles, never all sprites.
            el.style.willChange = 'transform';
        }
        if (previous.width !== width) { el.style.width = width + 'px'; previous.width = width; }
        if (previous.height !== height) { el.style.height = height + 'px'; previous.height = height; }
        var transform = 'translate3d(' + x + 'px,' + y + 'px,0)' + (flip ? ' scaleX(-1)' : '');
        if (previous.transform !== transform) { el.style.transform = transform; previous.transform = transform; }
        if (src && previous.src !== src) { if (el.src !== src) el.src = src; previous.src = src; }
        return true;
    }finally{__P.x(__pi)}};
}finally{__P.x(__pi)}})();
