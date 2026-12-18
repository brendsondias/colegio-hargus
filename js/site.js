(function(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var routes = {
    "home": "Colégio Hargus | Escola particular em Goiânia/GO",
    "medio": "Ensino Médio em Goiânia | Colégio Hargus",
    "infantil": "Educação Infantil em Goiânia | Colégio Hargus",
    "fundamental-1": "Fundamental I em Goiânia | Colégio Hargus",
    "fundamental-2": "Fundamental II em Goiânia | Colégio Hargus",
    "escola": "A Escola | Colégio Hargus, Goiânia/GO",
    "material": "Material Didático | Colégio Hargus",
    "matriculas": "Matrículas | Colégio Hargus, Goiânia/GO",
    "contato": "Contato e visita | Colégio Hargus, Goiânia/GO",
    "familia": "Área da Família | Colégio Hargus"
  };
  var paths = {
    "home": "/", "escola": "/a-escola/", "material": "/material-didatico/", "infantil": "/educacao-infantil/",
    "fundamental-1": "/fundamental-1/", "fundamental-2": "/fundamental-2/",
    "medio": "/ensino-medio/", "matriculas": "/matriculas/",
    "contato": "/contato/", "familia": "/area-da-familia/"
  };
  var header = document.getElementById("header");
  var menuBtn = document.getElementById("menuBtn");
  var menuLabel = document.getElementById("menuLabel");
  var menu = document.getElementById("menu");
  var fabWrap = document.getElementById("fabWrap");
  var fabBtn = document.getElementById("fabBtn");
  var fabActions = document.getElementById("fabActions");
  var current = null;
  var scribble = {active:false, leaving:false, target:null, swapped:false, drawn:0, phase:"in", etapa:null, raf:0, startedAt:0, token:0, path:null, pausedVideos:[]};

  /* buttons on a dark background get .on-dark, so their hover fill
     (css: "flow" hover) is light instead of navy-on-navy */
  function markDarkButtons(){
    /* the section's text colour tells: light text means a dark background */
    document.querySelectorAll(".btn").forEach(function(btn){
      var m = getComputedStyle(btn.parentElement).color.match(/([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
      var dark = !!m && (0.2126*m[1] + 0.7152*m[2] + 0.0722*m[3]) > 160;
      btn.classList.toggle("on-dark", dark);
    });
  }
  markDarkButtons();

  /* strip */
  var strip = document.getElementById("strip");
  function syncStrip(){
    var h = document.body.classList.contains("has-strip") ? strip.offsetHeight : 0;
    document.documentElement.style.setProperty("--strip-h", h + "px");
  }
  syncStrip();
  window.addEventListener("resize", syncStrip);
  document.getElementById("stripClose").addEventListener("click", function(){
    strip.style.display = "none";
    document.body.classList.remove("has-strip");
    syncStrip();
    onScroll();
  });


  /* hero choreography starts once the logo has landed (or right away without intro) */
  function playHero(){
    var hero = document.getElementById("korowaHero");
    if(hero) hero.classList.add("hero-play");
  }

  /* intro: atom alone, opens into the full signature, name retracts, atom
     grows back and flies to the navbar while a circular mask expanding from
     the atom reveals the page. ~4.2s total, one slow breath; tap skips straight to the hero.
     The clock starts only once the screen is stable: CSS holds every piece at
     its first keyframe (clean paper, atom invisible) from the very first
     paint, and JS arms the phases after the signature fonts are in, the
     geometry is measured and two frames have painted, so the atom never
     blinks in at full size, freezes through page init or jumps mid-fade.
     Choreography and timings below are the approved ones, unchanged. */
  (function(){
    var overlay = document.getElementById("introOverlay");
    var veil = document.getElementById("introVeil");
    var logo = document.getElementById("introLogo");
    var name = document.getElementById("introName");
    var nameIn = name ? name.querySelector(".intro-name-in") : null;
    var navMark = document.getElementById("navLogoMark");
    var root = document.documentElement;
    if(!overlay || !veil || !logo || !name || !nameIn || !navMark || !root.classList.contains("intro")){ playHero(); return; }
    var done = false, started = false, timers = [], raf = 0;
    function finish(){
      if(done) return; done = true;
      timers.forEach(clearTimeout);
      if(raf) cancelAnimationFrame(raf);
      root.classList.remove("intro", "intro-play", "intro-lock");
      if(overlay.parentNode) overlay.parentNode.removeChild(overlay);
      playHero();
    }
    if(!logo.animate){ finish(); return; }
    root.classList.add("intro-lock");
    window.scrollTo(0, 0);
    overlay.addEventListener("pointerdown", finish);
    window.addEventListener("resize", finish);
    /* arming is capped below; if it somehow stalls, skip to the page instead
       of holding a blank screen */
    timers.push(setTimeout(function(){ if(!started) finish(); }, 2200));
    var EASE_OUT = "cubic-bezier(.28,.88,.36,1)";
    var EASE_IO = "cubic-bezier(.52,0,.28,1)";
    /* all geometry measured once, before the clock starts: no layout reads
       (and no forced reflow) in the middle of the movement */
    var lock = null, flight = null, phase1 = [];
    var fontsSettled = false, measuredWithFonts = false;
    function measure(){
      var atomW = logo.offsetWidth;
      var fontPx = parseFloat(window.getComputedStyle(name).fontSize) || 32;
      /* three-line lockup: the atom stands as tall as the name block
         (COLÉGIO .52em over two .92em lines), same proportion as the logo */
      var smallAtom = fontPx * 2.39;
      var gap = fontPx * .16;
      var nameW = name.offsetWidth;
      var total = smallAtom + gap + nameW;
      var cx = window.innerWidth / 2;
      name.style.left = (cx - total / 2 + smallAtom + gap).toFixed(1) + "px";
      lock = {
        dx: (-total / 2 + smallAtom / 2),
        scale: smallAtom / atomW
      };
      /* the atom's layout box is centered and its CSS start state only scales
         around that center, so the rect center is the flight origin and
         offsetWidth the unscaled size */
      var from = logo.getBoundingClientRect();
      var to = navMark.getBoundingClientRect();
      var fx = to.left + to.width / 2, fy = to.top + to.height / 2;
      flight = {
        dx: fx - (from.left + from.width / 2),
        dy: fy - (from.top + from.height / 2),
        ratio: to.width / atomW,
        maxR: Math.max(
          Math.hypot(fx, fy), Math.hypot(window.innerWidth - fx, fy),
          Math.hypot(fx, window.innerHeight - fy),
          Math.hypot(window.innerWidth - fx, window.innerHeight - fy)) + 60
      };
      measuredWithFonts = fontsSettled;
    }
    function start(){
      if(done || started) return; started = true;
      timers.push(setTimeout(finish, 4650));
      /* phase 1 (0-920ms) was created paused during arming; playing it is
         the only work on this frame */
      phase1.forEach(function(a){ a.play(); });
      schedulePhases();
      function schedulePhases(){
      /* phase 2 (900-1690ms): atom shrinks and slides left, the name is born
         from behind it, unmasked left to right; then the signature holds,
         fully legible, until phase 3 */
      timers.push(setTimeout(function(){
        if(done) return;
        /* fonts landed after the cap but before the name appears: re-measure
           while the name is still hidden, so the signature stays centered */
        if(!measuredWithFonts && fontsSettled) measure();
        var l = lock;
        logo.animate([
          {transform:"translate(0px,0px) scale(1)"},
          {transform:"translate(" + l.dx.toFixed(1) + "px,0px) scale(" + l.scale.toFixed(4) + ")"}
        ], {duration:720, easing:EASE_IO, fill:"both"});
        name.animate([
          {opacity:1, clipPath:"inset(0 100% 0 0)"},
          {opacity:1, clipPath:"inset(0 0% 0 0)"}
        ], {duration:680, delay:150, easing:EASE_OUT, fill:"both"});
        nameIn.animate([
          {transform:"translateX(-34px)", opacity:0},
          {transform:"translateX(0px)", opacity:1}
        ], {duration:680, delay:150, easing:EASE_OUT, fill:"both"});
      }, 900));
      /* phase 3 (2700-3280ms): after holding the signature legible for ~1s,
         the name retracts back into the atom and the atom grows again to its
         highlight size, recentering */
      timers.push(setTimeout(function(){
        if(done || !lock) return;
        name.animate([
          {opacity:1, clipPath:"inset(0 0% 0 0)"},
          {opacity:1, clipPath:"inset(0 100% 0 0)", offset:.82},
          {opacity:0, clipPath:"inset(0 100% 0 0)"}
        ], {duration:500, easing:EASE_IO, fill:"both"});
        nameIn.animate([
          {transform:"translateX(0px)", opacity:1},
          {transform:"translateX(-34px)", opacity:0}
        ], {duration:500, easing:EASE_IO, fill:"both"});
        logo.animate([
          {transform:"translate(" + lock.dx.toFixed(1) + "px,0px) scale(" + lock.scale.toFixed(4) + ")"},
          {transform:"translate(0px,0px) scale(1)"}
        ], {duration:560, delay:60, easing:EASE_OUT, fill:"both"});
      }, 2700));
      /* phase 4 (3260-4200ms): the atom flies to its exact navbar spot,
         shrinking to final size and rolling one full turn counter-clockwise
         (the direction of travel) on the same easing, so the spin decelerates
         with the flight and it lands aligned and still; meanwhile the veil
         opens as a circle expanding from the atom, revealing the page */
      timers.push(setTimeout(function(){
        if(done) return;
        var DUR = 940;
        logo.animate([
          {transform:"translate(0px,0px) scale(1) rotate(0deg)"},
          {transform:"translate(" + flight.dx.toFixed(1) + "px," + flight.dy.toFixed(1) + "px) scale(" + flight.ratio.toFixed(4) + ") rotate(-360deg)"}
        ], {duration:DUR, easing:"cubic-bezier(.48,.02,.22,1)", fill:"both"});
        var maskOK = !!(window.CSS && CSS.supports &&
          (CSS.supports("mask-image", "radial-gradient(circle, transparent 0, #000 1px)") ||
           CSS.supports("-webkit-mask-image", "radial-gradient(circle, transparent 0, #000 1px)")));
        if(maskOK){
          var maxR = flight.maxR;
          var t0 = performance.now();
          var step = function(now){
            if(done) return;
            var t = Math.min(1, (now - t0) / DUR);
            var prog = t * t * (3 - 2 * t); /* smoothstep: the circle opens and settles gently */
            var r = 8 + (maxR - 8) * prog;
            var rect = logo.getBoundingClientRect();
            var cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
            var m = "radial-gradient(circle " + r.toFixed(1) + "px at " +
              cx.toFixed(1) + "px " + cy.toFixed(1) +
              "px, transparent 0, transparent " + r.toFixed(1) + "px, #000 " +
              (r + 1).toFixed(1) + "px)";
            veil.style.webkitMaskImage = m;
            veil.style.maskImage = m;
            if(t < 1) raf = requestAnimationFrame(step);
          };
          raf = requestAnimationFrame(step);
        } else {
          veil.animate([
            {backgroundColor:"rgba(250,247,240,1)"},
            {backgroundColor:"rgba(250,247,240,0)"}
          ], {duration:820, delay:80, easing:EASE_OUT, fill:"both"});
        }
        timers.push(setTimeout(finish, DUR + 40));
      }, 3260));
      }
    }
    /* arm: signature fonts in (capped, so a slow font never holds the splash),
       geometry measured, then two painted frames of the stable paper screen
       before the first movement */
    function arm(){
      if(done || started) return;
      measure();
      /* CSS clocks (strip, header, hero zoom, safety) and the paused phase 1
         animations are created now, while the paper screen is stable, so
         their style/layout/raster cost lands before the first movement and
         the atom layer commits while still invisible. The CSS delays are
         seconds long, so starting them two frames ahead of the JS phases
         changes nothing visible. */
      root.classList.add("intro-play");
      phase1.push(logo.animate([
        {transform:"translate(0px,0px) scale(.52) rotate(-7deg)", opacity:0},
        {transform:"translate(0px,0px) scale(.9) rotate(-2deg)", opacity:1, offset:.45},
        {transform:"translate(0px,0px) scale(1) rotate(0deg)", opacity:1, offset:.72},
        {transform:"translate(0px,0px) scale(1.018) rotate(0deg)", opacity:1, offset:.88},
        {transform:"translate(0px,0px) scale(1) rotate(0deg)", opacity:1}
      ], {duration:920, easing:EASE_OUT, fill:"both"}));
      var spins = [-16, 12, -8];
      logo.querySelectorAll(".orbit").forEach(function(g, i){
        phase1.push(g.animate([{transform:"rotate(" + spins[i] + "deg)"}, {transform:"rotate(0deg)"}],
          {duration:1020, easing:EASE_OUT, fill:"both"}));
      });
      var nucleus = logo.querySelector(".nucleus");
      if(nucleus) phase1.push(nucleus.animate([
        {transform:"scale(.3)"}, {transform:"scale(1.18)", offset:.6}, {transform:"scale(1)"}
      ], {duration:920, easing:EASE_OUT, fill:"both"}));
      phase1.forEach(function(a){ a.pause(); });
      requestAnimationFrame(function(){ requestAnimationFrame(start); });
    }
    var fontsReady = (document.fonts && document.fonts.load)
      ? Promise.all([
          document.fonts.load('italic 700 64px "Barlow Semi Condensed"'),
          document.fonts.load('700 44px "Bricolage Grotesque"'),
          document.fonts.load('600 16px "Inter"')
        ].map(function(p){ return p.catch(function(){}); }))
      : Promise.resolve();
    fontsReady.then(function(){ fontsSettled = true; });
    /* hero photos decode here too, while the paper screen is stable: left
       alone, the browser decodes both 1920px images on the main thread in
       the first movement frame, when the hero zoom layer first rasters */
    var heroReady = Promise.all(
      Array.prototype.map.call(document.querySelectorAll(".kh-media img"), function(img){
        return img.decode ? img.decode().catch(function(){}) : Promise.resolve();
      }));
    Promise.race([
      Promise.all([fontsReady, heroReady]),
      new Promise(function(resolve){ setTimeout(resolve, 550); })
    ]).then(arm, arm);
  })();

  var khScroll = document.getElementById("khScroll");
  if(khScroll) khScroll.addEventListener("click", function(){
    var target = document.getElementById("homeHero");
    if(target) target.scrollIntoView({behavior: reduced ? "auto" : "smooth"});
  });

  /* header state + floating contact button: header stays glued to the top,
     transparent over the first screen and solid white once that first part has
     passed (on the home, when the manifesto block reaches the header; on inner
     pages, after a short scroll), back to transparent at the top. The button
     follows the same moment on the home. */
  function onScroll(){
    var threshold = 60;
    if(current === "home"){
      var manifesto = document.getElementById("homeHero");
      threshold = manifesto
        ? manifesto.getBoundingClientRect().top + window.scrollY - header.offsetHeight - 1
        : window.innerHeight * 0.88;
    }
    var headThreshold = threshold;
    if(current === "home" && khPin && khHero){
      /* the hero stops being pinned and starts sliding up under the header:
         go solid right there, so the photo and the title never run behind
         a transparent bar */
      var pinLen = khPin.offsetHeight - khHero.offsetHeight;
      var pinEnd = khPin.getBoundingClientRect().top + window.scrollY + pinLen;
      if(pinLen > 0) headThreshold = Math.min(threshold, pinEnd);
    }
    header.classList.toggle("scrolled", window.scrollY > headThreshold);
    var barThreshold = current === "home" ? threshold : 180;
    var barShown = window.scrollY > barThreshold;
    document.body.classList.toggle("bar-shown", barShown);
    if(fabWrap && "inert" in fabWrap) fabWrap.inert = !barShown && !fabWrap.classList.contains("open");
    if(window.scrollY <= barThreshold) closeFab();
    updateTimeline();
    updateHeroTint();
  }
  window.addEventListener("scroll", onScroll, {passive:true});
  window.addEventListener("resize", onScroll);

  /* photographic hero, Korowa scroll effect: the hero is pinned inside
     .kh-pin for the first stretch of scroll; during it, a navy overlay
     (#0A1F44, the manifesto colour) gradually tints only the photo
     background behind the students, who sit above it as a cut-out layer
     and stay natural. Texts and card do not move or fade. After the pinned
     stretch the hero scrolls up 1:1 and the solid navy manifesto rises
     below it, fusing by colour. Reversible. The overlay goes to 0.8 so
     the background reads as navy while the photo still shows through. */
  var khPin = document.getElementById("khPin");
  var khHero = document.getElementById("korowaHero");
  var khTint = document.getElementById("khTint");
  var khTicking = false;
  if(khHero){
    var khLetters = khHero.querySelectorAll(".kh-line .ch"), khDone = 0;
    khHero.addEventListener("animationend", function(e){
      if(e.animationName === "khWrite" && ++khDone >= khLetters.length) khHero.classList.add("kh-written");
    });
  }
  /* slow zoom on the photo (centred on the students) that follows the
     scroll and stops once the hero has left the screen: 16% at most on
     a computer, 25% on phones/tablets, where the students fill less of
     the screen */
  var khMedia = khHero ? khHero.querySelector(".kh-media") : null;
  var khZoomLast = -1;
  /* when the mouse/tilt effect is on, the zoom is not a layer of its own:
     it goes into the same transform as each photo layer (khZoomHook), so
     the phone only moves one set of layers. Zoom on its own layer plus
     the moving layers inside it made phones (Android) drop pieces of the
     page while scrolling. */
  var khZoomS = 1, khZoomHook = null;
  function applyHeroZoom(){
    if(!khMedia || reduced) return;
    var end = khPin ? khPin.offsetTop + khPin.offsetHeight : khHero.offsetHeight;
    var z = Math.max(0, Math.min(1, window.scrollY / Math.max(1, end)));
    var zMax = window.matchMedia("(max-width: 900px)").matches ? 0.25 : 0.16;
    var s = (1 + zMax * z).toFixed(4);
    if(s === khZoomLast) return;
    khZoomLast = s;
    if(khZoomHook){
      khMedia.style.transform = "";
      khZoomS = +s;
      khZoomHook();
      return;
    }
    khMedia.style.transform = s === "1.0000" ? "" : "scale(" + s + ")";
  }
  function applyHeroTint(){
    khTicking = false;
    applyHeroZoom();
    if(!khTint || !khHero) return;
    if(reduced || current !== "home"){
      khTint.style.opacity = "0";
      khHero.style.setProperty("--kh-t", "0");
      document.body.classList.remove("hero-dark");
      return;
    }
    var pinDist = khPin ? khPin.offsetHeight - khHero.offsetHeight : 0;
    if(!(pinDist > 0)) pinDist = (window.innerHeight || 1) * 0.32;
    var p = Math.max(0, Math.min(1, window.scrollY / pinDist));
    khTint.style.opacity = (p * 0.8).toFixed(3);
    khHero.style.setProperty("--kh-t", p.toFixed(3));
    document.body.classList.toggle("hero-dark", p > 0.5);
  }
  function updateHeroTint(){
    if(khTicking) return;
    khTicking = true;
    requestAnimationFrame(applyHeroTint);
  }
  window.addEventListener("resize", updateHeroTint);

  /* parallax on the home hero (idea from the Korowa reference site).
     Three depths follow a "look" direction with a soft lag: the photo
     background moves most, the cut-out students a little, and the title
     block drifts slightly the other way.
     - Desktop with a mouse (from 1024px): the direction is the pointer.
     - Android phones and tablets: the direction is how the device is
       tilted, measured from the way the person is holding it (that pose
       is the centre and slowly re-centres, so lying down or standing up
       makes no difference). iPhone is left out on purpose: Safari only
       gives the tilt after a system permission prompt, which would be
       odd on a school site, so there the hero stays still.
     The background swaps to a version with the students removed
     (assets/demo-hero-*-fundo.webp, filled from the wall and plant
     around them) so no "ghost" edge shows when the layers part. It is
     fetched only where the effect will run, and swapped in only once
     decoded, so a slow connection never shows the empty wall. Both photo
     layers share one scale, big enough to hide the edges while moving,
     so the cut-out stays exactly on top of its place. */
  (function(){
    var bgImg = document.getElementById("khImg");
    var bgSource = bgImg && bgImg.parentNode.querySelector("source");
    var fgImg = khHero ? khHero.querySelector(".kh-fg") : null;
    var stage = document.getElementById("khStage");
    if(!khHero || !bgImg || !fgImg || !stage || reduced || !window.matchMedia) return;
    var mqMouse = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
    var mqTouch = window.matchMedia("(hover: none) and (pointer: coarse)");
    var mqSmall = window.matchMedia("(max-width: 900px)");
    /* tilt on phones is off (16/12/2026): together with the scroll zoom it
       made Android phones drop pieces of the page; the zoom stays */
    var canTilt = false;
    var PLATE_DESKTOP = "/assets/demo-hero-desktop-fundo.webp";
    var PLATE_PHONE = "/assets/demo-hero-celular-fundo.webp";
    var origSrc = bgImg.getAttribute("src");
    var origSrcset = bgSource ? bgSource.getAttribute("srcset") : null;
    var mode = "", plates = {}, on = false, inView = true, raf = 0;
    var BG = 14, FG = 5, TXT = 4, EASE = 0.075, scale = 1.04;
    var tx = 0, ty = 0, cx = 0, cy = 0, zoomDy = 0;
    function paint(){
      /* the scroll zoom, around the same point .kh-media uses (72% down,
         88% on phones), then the mouse/tilt shift and the edge scale */
      var z = khZoomS > 1 ? "translate(0," + zoomDy + "px) scale(" + khZoomS + ") translate(0," + (-zoomDy) + "px) " : "";
      bgImg.style.transform = z + "translate3d(" + (-cx * BG).toFixed(2) + "px," + (-cy * BG).toFixed(2) + "px,0) scale(" + scale + ")";
      fgImg.style.transform = z + "translate3d(" + (-cx * FG).toFixed(2) + "px," + (-cy * FG).toFixed(2) + "px,0) scale(" + scale + ")";
      stage.style.transform = "translate3d(" + (cx * TXT).toFixed(2) + "px," + (cy * TXT).toFixed(2) + "px,0)";
    }
    function measure(){
      var box = khHero.getBoundingClientRect();
      var side = Math.min(box.width || window.innerWidth, box.height || window.innerHeight) || 600;
      scale = (1 + 2 * (BG + 2) / side).toFixed(4);
      zoomDy = Math.round(((mqSmall.matches ? 0.88 : 0.72) - 0.5) * (box.height || window.innerHeight));
    }
    function tick(){
      raf = 0;
      cx += (tx - cx) * EASE;
      cy += (ty - cy) * EASE;
      if(Math.abs(tx - cx) < 0.0005 && Math.abs(ty - cy) < 0.0005){ cx = tx; cy = ty; paint(); return; }
      paint();
      raf = requestAnimationFrame(tick);
    }
    function kick(){ if(!raf && on && inView) raf = requestAnimationFrame(tick); }
    function clamp(v){ return Math.max(-1, Math.min(1, v)); }

    /* mouse */
    function onMove(e){
      tx = clamp((e.clientX / window.innerWidth - 0.5) * 2);
      ty = clamp((e.clientY / window.innerHeight - 0.5) * 2);
      kick();
    }
    function onLeave(e){ if(!e.relatedTarget){ tx = 0; ty = 0; kick(); } }

    /* tilt: degrees away from the resting pose; 12 degrees = full move */
    var TILT_RANGE = 12, baseX = null, baseY = null, lastT = 0;
    function screenAngle(){
      var a = screen.orientation && typeof screen.orientation.angle === "number" ? screen.orientation.angle : (window.orientation || 0);
      return ((a % 360) + 360) % 360;
    }
    /* while the page is scrolling the tilt waits (the scroll zoom is
       already moving the photo); it comes back 180 ms after the scroll stops */
    var scrollingUntil = 0;
    window.addEventListener("scroll", function(){ scrollingUntil = Date.now() + 180; }, {passive:true});
    function onTilt(e){
      if(e.beta == null || e.gamma == null) return;
      if(Date.now() < scrollingUntil) return;
      if(!on || mode !== "touch"){ tiltSeen(); return; }
      if(!inView) return;
      var b = e.beta, g = e.gamma, a = screenAngle(), x, y;
      if(a === 90){ x = b; y = -g; }
      else if(a === 270){ x = -b; y = g; }
      else if(a === 180){ x = -g; y = -b; }
      else { x = g; y = b; }
      var now = e.timeStamp || Date.now();
      if(baseX === null || Math.abs(x - baseX) > 45 || Math.abs(y - baseY) > 45){
        baseX = x; baseY = y;
      } else {
        /* the centre follows the hand slowly (about 4 s), so a new way of
           holding the phone becomes the new rest position */
        var k = 1 - Math.exp(-Math.min(200, Math.max(0, now - lastT)) / 4000);
        baseX += (x - baseX) * k;
        baseY += (y - baseY) * k;
      }
      lastT = now;
      tx = clamp((x - baseX) / TILT_RANGE);
      ty = clamp((y - baseY) / TILT_RANGE);
      kick();
    }
    /* the phone plate is only fetched once the sensor really answers */
    var tiltOk = false;
    function tiltSeen(){ if(!tiltOk){ tiltOk = true; sync(); } }

    function plateFor(){ return mqSmall.matches ? PLATE_PHONE : PLATE_DESKTOP; }
    function loadPlate(src){
      if(plates[src]) return;
      plates[src] = "loading";
      var im = new Image();
      im.src = src;
      (im.decode ? im.decode() : Promise.resolve()).then(function(){
        plates[src] = "ready"; sync();
      }, function(){ plates[src] = "failed"; });
    }
    function enable(m){
      var src = plateFor();
      if(plates[src] !== "ready"){ loadPlate(src); return; }
      mode = m; on = true;
      if(bgSource) bgSource.setAttribute("srcset", src === PLATE_PHONE ? PLATE_PHONE : origSrcset);
      bgImg.src = src === PLATE_DESKTOP ? PLATE_DESKTOP : origSrc;
      if(m === "touch"){ BG = 12; FG = 4; TXT = 3; } else { BG = 14; FG = 5; TXT = 4; }
      measure();
      khHero.classList.add("kh-parallax");
      khZoomHook = paint; khZoomLast = -1; applyHeroZoom();
      if(m === "mouse"){
        window.addEventListener("pointermove", onMove, {passive:true});
        document.addEventListener("pointerout", onLeave);
      }
      paint();
    }
    function disable(){
      if(!on) return;
      on = false; mode = "";
      cancelAnimationFrame(raf); raf = 0;
      tx = ty = cx = cy = 0; baseX = baseY = null;
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
      khHero.classList.remove("kh-parallax");
      bgImg.style.transform = fgImg.style.transform = stage.style.transform = "";
      khZoomHook = null; khZoomS = 1; khZoomLast = -1; applyHeroZoom();
      if(bgSource) bgSource.setAttribute("srcset", origSrcset);
      bgImg.src = origSrc;
    }
    function sync(){
      var want = mqMouse.matches ? "mouse" : (mqTouch.matches && canTilt && tiltOk ? "touch" : "");
      if(on && (want !== mode || bgCurrent !== plateFor())) disable();
      bgCurrent = plateFor();
      if(want && !on) enable(want);
    }
    var bgCurrent = plateFor();
    if("IntersectionObserver" in window){
      new IntersectionObserver(function(en){ inView = en[0].isIntersecting; kick(); }).observe(khHero);
    }
    if(canTilt) window.addEventListener("deviceorientation", onTilt, {passive:true});
    window.addEventListener("resize", function(){ if(on) measure(); });
    [mqMouse, mqTouch, mqSmall].forEach(function(q){
      if(q.addEventListener) q.addEventListener("change", sync);
      else if(q.addListener) q.addListener(sync);
    });
    sync();
  })();

  /* navy manifesto block reveals as it slides over the photo */
  var homeHero = document.getElementById("homeHero");
  if(homeHero && !reduced && "IntersectionObserver" in window){
    homeHero.classList.add("await");
    var heroIO = new IntersectionObserver(function(en){
      if(en[0].isIntersecting) showManifesto();
    }, {threshold:0, rootMargin:"0px 0px -8% 0px"});
    function showManifesto(){
      homeHero.classList.add("in");
      heroIO.disconnect();
      window.removeEventListener("scroll", manifestoCheck);
    }
    function manifestoCheck(){
      if(homeHero.getBoundingClientRect().top < window.innerHeight * 0.94) showManifesto();
    }
    heroIO.observe(homeHero);
    window.addEventListener("scroll", manifestoCheck, {passive:true});
  }

  /* menu: the navy disc grows from the button itself (geometry measured
     at the toggle, so it is exact at any width and whether the strip is
     on screen or scrolled away), background loops pause for the gesture
     and nothing heavy (focus, route warming, video resume) lands until
     the disc has settled */
  var menuAnimTimer = 0, menuFocusTimer = 0, menuWarmTimer = 0, menuVideoTimer = 0;
  var menuPausedVideos = [];
  function syncMenuGeometry(){
    var r = menuBtn.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var d = 2 * Math.hypot(Math.max(cx, window.innerWidth - cx),
                           Math.max(cy, window.innerHeight - cy)) + 8;
    menu.style.setProperty("--mcx", cx + "px");
    menu.style.setProperty("--mcy", cy + "px");
    menu.style.setProperty("--md", d + "px");
    if(!document.body.classList.contains("menu-open"))
      document.documentElement.style.setProperty("--menu-head-top", header.getBoundingClientRect().top + "px");
  }
  function setMenu(open, opts){
    var instant = reduced || scribble.active;
    syncMenuGeometry();
    clearTimeout(menuAnimTimer); clearTimeout(menuFocusTimer);
    clearTimeout(menuWarmTimer); clearTimeout(menuVideoTimer);
    if(open){
      closeFab();
      /* always open at the top: a scroll left over from last time would
         slide the first items under the logo */
      var ms = document.getElementById("menuScroll"); if(ms) ms.scrollTop = 0;
      document.querySelectorAll(".page.active video").forEach(function(v){
        if(!v.paused && !v.ended && menuPausedVideos.indexOf(v) < 0){
          v.pause(); menuPausedVideos.push(v);
        }
      });
    } else {
      /* warming is for the menu the user is browsing; once it closes,
         drop the queue so a page render never hitches the scroll */
      if(typeof warmQueue !== "undefined") warmQueue.length = 0;
      if(menuPausedVideos.length){
        var resume = menuPausedVideos; menuPausedVideos = [];
        menuVideoTimer = setTimeout(function(){
          resume.forEach(function(v){
            var page = v.closest ? v.closest(".page") : null;
            if(page && page.classList.contains("active")){
              var pr = v.play(); if(pr && pr.catch) pr.catch(function(){});
            }
          });
        }, instant ? 0 : 640);
      }
    }
    document.body.classList.toggle("menu-open", open);
    document.documentElement.classList.toggle("menu-lock", open);
    if(instant){
      document.documentElement.classList.remove("menu-anim");
    } else {
      document.documentElement.classList.add("menu-anim");
      menuAnimTimer = setTimeout(function(){
        document.documentElement.classList.remove("menu-anim");
      }, 640);
    }
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    menuLabel.textContent = open ? "Fechar" : "Menu";
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    if("inert" in menu) menu.inert = !open;
    /* route warming starts only once the menu has fully settled and the
       user is actually browsing it, never during the colour change */
    if(open && !instant) menuWarmTimer = setTimeout(queueWarmRoutes, 2200);
    if(opts && opts.focus === false) return;
    if(open){
      var first = menu.querySelector("nav a");
      if(first){
        if(instant) first.focus({preventScroll:true});
        else menuFocusTimer = setTimeout(function(){
          if(document.body.classList.contains("menu-open")) first.focus({preventScroll:true});
        }, 620);
      }
    } else {
      menuBtn.focus({preventScroll:true});
    }
  }
  window.addEventListener("resize", function(){
    if(document.body.classList.contains("menu-open")) syncMenuGeometry();
  });
  /* pre-paint the menu content once, in idle time after the intro, so
     the first open does not rasterise the big type mid-gesture */
  (function prewarmMenu(){
    if(reduced) return;
    var tries = 0;
    function attempt(){
      if(document.body.classList.contains("menu-open") || scribble.active) return;
      if(document.documentElement.classList.contains("intro")){
        if(++tries < 12) setTimeout(attempt, 800);
        return;
      }
      menu.classList.add("menu-prewarm");
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){ menu.classList.remove("menu-prewarm"); });
      });
    }
    if(window.requestIdleCallback) requestIdleCallback(attempt, {timeout:3500});
    else setTimeout(attempt, 1800);
  })();
  menuBtn.addEventListener("click", function(){
    if(scribble.active) return;
    setMenu(!document.body.classList.contains("menu-open"));
  });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && document.body.classList.contains("menu-open") && !scribble.active) setMenu(false);
    if(e.key === "Tab" && document.body.classList.contains("menu-open")){
      var focusables = menu.querySelectorAll("a[href]");
      var list = [menuBtn].concat(Array.prototype.slice.call(focusables));
      var idx = list.indexOf(document.activeElement);
      if(e.shiftKey && idx <= 0){ e.preventDefault(); list[list.length-1].focus({preventScroll:true}); }
      else if(!e.shiftKey && idx === list.length-1){ e.preventDefault(); list[0].focus({preventScroll:true}); }
    }
  });

  /* floating contact button: tap unfolds the two pill actions upward with a
     staggered bounce; tap again, tap outside, Esc or picking an action closes */
  function setFab(open){
    if(!fabWrap || !fabBtn || !fabActions) return;
    fabWrap.classList.toggle("open", open);
    fabBtn.setAttribute("aria-expanded", open ? "true" : "false");
    fabBtn.setAttribute("aria-label", open ? "Fechar opções de contato" : "Abrir opções de contato");
    if("inert" in fabActions) fabActions.inert = !open;
  }
  function closeFab(){
    if(fabWrap && fabWrap.classList.contains("open")) setFab(false);
  }
  if(fabBtn) fabBtn.addEventListener("click", function(){
    setFab(!fabWrap.classList.contains("open"));
  });
  if(fabActions) fabActions.addEventListener("click", function(e){
    if(e.target.closest && e.target.closest("a")) closeFab();
  });
  document.addEventListener("click", function(e){
    if(fabWrap && fabWrap.classList.contains("open") && !fabWrap.contains(e.target)) closeFab();
  });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && fabWrap && fabWrap.classList.contains("open")){
      closeFab();
      fabBtn.focus({preventScroll:true});
    }
  });
  window.addEventListener("resize", function(){
    if(window.innerWidth >= 900) closeFab();
  });

  /* page transition, "Blue Scribble" (reference: the agency site in the
     video Lucas sent). One very thick, flat stroke of the school's bright
     blue enters from the left edge and spirals inward in two big loops
     until the screen is solid blue (~0.8s). The next page file loads under
     that cover; it is born blue (html.scribble-in, set in js/inicio.js),
     waits until its fonts and first photo are ready, holds a beat, and the
     stroke un-draws back along the same path, centre first (~0.75s). The
     page's own entrance (hero titles, reveals) is held (html.scribble-hold)
     until the stroke is mostly gone, so the two never compete.
     Mechanically: incremental canvas painting. The path is precomputed
     (on pointerdown, or idle after load) and each frame paints, or erases,
     only the stretch of stroke since the last frame. */
  var scribbleOverlay = document.getElementById("scribbleOverlay");
  /* plain 2d context, never "desynchronized": on some Android phones a
     desynchronized canvas drops transparency and shows the unpainted part
     as solid black, hiding the page under the brush */
  var sctx = null;
  try{ sctx = scribbleOverlay.getContext("2d", {alpha:true}); }catch(e){}
  var SCRIBBLE_COLOR = "#1D5FD6";
  var SCRIBBLE_DRAW_MS = 820, SCRIBBLE_ERASE_MS = 760;
  var SCRIBBLE_HOLD_MS = 90, SCRIBBLE_READY_MAX_MS = 700;
  var scribblePrepared = null; /* {vw, vh, path} built ahead of the click */
  var scribbleClean = true;    /* canvas is blank, no clear needed */
  function easeInOut(t){ return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* Path for a viewport: a lead-in from off the left edge, then two big
     loops spiralling inward. The outer loop is squarer (superellipse) so
     the corners go first; the loops round off as they shrink and the
     vertical radius collapses faster, so the last window is a flat lens
     that a final sweep across the middle closes. Loop spacing stays under
     the stroke width, so coverage at the end is total. Resampled evenly
     by arc length so painting speed follows the clock exactly. */
  function buildScribblePath(vw, vh){
    var T = 2, W_MAX = 600;
    var W = Math.min(W_MAX, Math.max(vh * 0.4, vw * 0.27));
    var rx0 = vw / 2 + W * 0.3, ry0 = vh / 2 + W * 0.3;
    var rxE = Math.min(W * 0.95, vw * 0.3), ryE = W * 0.16;
    var raw = [], i, t, s, th, rx, ry, q, u, c, sn;
    var th0 = Math.PI * 0.75;
    var sx = vw / 2 + Math.cos(th0) * rx0 * 0.86, sy = vh / 2 + Math.sin(th0) * ry0 * 0.86;
    for(i = 0; i <= 16; i++){
      t = i / 16;
      raw.push([sx - W * 0.9 * (1 - t), sy + W * 0.9 * (1 - t)]);
    }
    var N = Math.max(700, Math.min(1500, Math.round((vw + vh) * 0.8)));
    for(i = 0; i <= N; i++){
      s = i / N;
      rx = rxE + (rx0 - rxE) * (1 - Math.pow(s, 1.1));
      ry = ryE + (ry0 - ryE) * (1 - Math.pow(s, 1.5));
      th = th0 + s * T * 2 * Math.PI;
      u = Math.max(0, Math.min(1, (s - 0.1) / 0.5));
      u = u * u * (3 - 2 * u);
      q = 0.3 + 0.7 * u;
      c = Math.cos(th); sn = Math.sin(th);
      raw.push([
        vw / 2 + rx * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), q),
        vh / 2 + ry * (sn < 0 ? -1 : 1) * Math.pow(Math.abs(sn), q)
      ]);
    }
    /* closing sweep across the middle of the lens */
    var ex = raw[raw.length - 1][0], ey = raw[raw.length - 1][1];
    for(i = 1; i <= 60; i++){
      t = i / 60;
      raw.push([
        ex + (vw / 2 + rxE * 0.9 - ex) * t,
        ey + (vh / 2 - ey) * t - Math.sin(t * Math.PI) * ryE * 0.5
      ]);
    }
    var pts = [raw[0]], cum = [0], step = 7, acc = 0, prev = raw[0];
    for(i = 1; i < raw.length; i++){
      var d = Math.hypot(raw[i][0] - prev[0], raw[i][1] - prev[1]);
      while(acc + d >= step && d > 0){
        var f = (step - acc) / d;
        var px = prev[0] + (raw[i][0] - prev[0]) * f;
        var py = prev[1] + (raw[i][1] - prev[1]) * f;
        pts.push([px, py]);
        cum.push(cum[cum.length - 1] + step);
        prev = [px, py];
        d = Math.hypot(raw[i][0] - prev[0], raw[i][1] - prev[1]);
        acc = 0;
      }
      acc += d;
      prev = raw[i];
    }
    pts.push(raw[raw.length - 1]);
    cum.push(cum[cum.length - 1] +
      Math.hypot(raw[raw.length - 1][0] - pts[pts.length - 2][0],
                 raw[raw.length - 1][1] - pts[pts.length - 2][1]));
    return {pts:pts, cum:cum, len:cum[cum.length - 1], W:W};
  }

  function sizeScribbleCanvas(vw, vh){
    var scale = Math.min(window.devicePixelRatio || 1, 1.25);
    while(vw * vh * scale * scale > 1900000) scale *= 0.9;
    scribbleOverlay.width = Math.round(vw * scale);
    scribbleOverlay.height = Math.round(vh * scale);
    sctx.setTransform(scale, 0, 0, scale, 0, 0);
    sctx.lineCap = "round";
    sctx.lineJoin = "round";
    scribbleClean = true;
  }

  /* Build everything before the click lands. A small viewport drift
     (mobile URL bar) reuses the prepared path: the canvas CSS stretches a
     few percent and coverage stays total. */
  function prepareScribble(){
    if(reduced || !sctx || scribble.active) return;
    var vw = scribbleOverlay.clientWidth || window.innerWidth;
    var vh = scribbleOverlay.clientHeight || window.innerHeight;
    if(scribblePrepared &&
       Math.abs(scribblePrepared.vw - vw) < vw * 0.12 &&
       Math.abs(scribblePrepared.vh - vh) < vh * 0.12) return;
    sizeScribbleCanvas(vw, vh);
    scribblePrepared = {vw:vw, vh:vh, path:buildScribblePath(vw, vh)};
  }
  document.addEventListener("pointerdown", function(e){
    if(e.target.closest && e.target.closest("a[data-route]")) prepareScribble();
  }, true);
  if(window.requestIdleCallback) requestIdleCallback(prepareScribble, {timeout:2500});
  else setTimeout(prepareScribble, 1200);

  /* points of the path between two arc lengths, endpoints interpolated */
  function scribbleSegment(path, from, to){
    var cum = path.cum, pts = path.pts;
    function at(L){
      var lo = 0, hi = cum.length - 1;
      while(lo < hi){ var mid = (lo + hi) >> 1; if(cum[mid] < L) lo = mid + 1; else hi = mid; }
      if(lo === 0) return [pts[0][0], pts[0][1], 0];
      var f = (L - cum[lo - 1]) / Math.max(0.0001, cum[lo] - cum[lo - 1]);
      return [pts[lo - 1][0] + (pts[lo][0] - pts[lo - 1][0]) * f,
              pts[lo - 1][1] + (pts[lo][1] - pts[lo - 1][1]) * f, lo];
    }
    var head = at(from), tail = at(to), out = [head], i;
    for(i = head[2]; i < tail[2]; i++){
      if(cum[i] > from && cum[i] < to) out.push(pts[i]);
    }
    out.push(tail);
    return out;
  }
  /* flat stroke; erasing runs a touch wider so no sliver survives */
  function paintScribbleSegment(from, to, erase){
    var path = scribble.path;
    var seg = scribbleSegment(path, Math.min(from, to), Math.max(from, to));
    if(seg.length < 2) return;
    sctx.globalCompositeOperation = erase ? "destination-out" : "source-over";
    sctx.strokeStyle = erase ? "#000" : SCRIBBLE_COLOR;
    sctx.lineWidth = erase ? path.W * 1.03 + 3 : path.W;
    sctx.beginPath();
    sctx.moveTo(seg[0][0], seg[0][1]);
    for(var i = 1; i < seg.length; i++) sctx.lineTo(seg[i][0], seg[i][1]);
    sctx.stroke();
    sctx.globalCompositeOperation = "source-over";
    scribbleClean = false;
  }

  /* Prefetch: while the menu is open or a link is hovered/pressed, the
     destination file is fetched in idle time, so the page under the
     brush loads from the cache. */
  var prefetched = {}, warmQueue = [];
  function prefetchRoute(route){
    if(!route || prefetched[route] || route === current || !paths[route]) return;
    prefetched[route] = true;
    var l = document.createElement("link");
    l.rel = "prefetch";
    l.href = paths[route];
    document.head.appendChild(l);
  }
  function queueWarm(route){ prefetchRoute(route); }
  function queueWarmRoutes(){
    var run = function(){ Object.keys(routes).forEach(prefetchRoute); };
    if(window.requestIdleCallback) requestIdleCallback(run, {timeout:3000});
    else setTimeout(run, 600);
  }
  document.addEventListener("pointerover", function(e){
    var a = e.target.closest ? e.target.closest("a[data-route]") : null;
    if(a) queueWarm(a.getAttribute("data-route"));
  }, true);

  /* Pages are real files (/ensino-medio/, /contato/...). The brush covers
     the screen, the browser loads the next file under it, and the next
     page is born covered and un-draws the same path. The path depends only
     on the viewport size, so both halves meet exactly. */
  function routePath(route){ return paths[route] || "/"; }
  function leaveTo(route, etapa){
    try{
      if(etapa) sessionStorage.setItem("pe-etapa", etapa);
      else sessionStorage.removeItem("pe-etapa");
    }catch(e){}
    window.location.assign(routePath(route));
  }
  function scribbleSwap(){
    scribble.swapped = true;
    scribble.leaving = true;
    cancelAnimationFrame(scribble.raf);
    /* make sure the cover is complete even if frames were skipped */
    if(scribble.drawn < scribble.path.len){
      paintScribbleSegment(scribble.drawn, scribble.path.len, false);
      scribble.drawn = scribble.path.len;
    }
    document.documentElement.classList.add("scribble-swapped");
    if(document.activeElement && menu.contains(document.activeElement)) document.activeElement.blur();
    try{ sessionStorage.setItem("pe-scribble", String(Date.now())); }catch(e){}
    leaveTo(scribble.target, scribble.etapa);
    /* the next page normally replaces this one at once; if it does not
       load (offline), uncover this page instead of holding a blue screen */
    var token = scribble.token;
    setTimeout(function(){
      if(scribble.active && scribble.token === token){
        try{ sessionStorage.removeItem("pe-scribble"); }catch(e){}
        scribble.leaving = false;
        scribbleFinish();
      }
    }, 8000);
  }
  /* the page's own entrance animations wait for the brush (see CSS) */
  var revealsHeld = false;
  function releaseHold(){
    var root = document.documentElement;
    if(!root.classList.contains("scribble-hold")) return;
    root.classList.remove("scribble-hold");
    if(revealsHeld){ revealsHeld = false; observeReveals(); }
  }
  function scribbleFinish(){
    cancelAnimationFrame(scribble.raf);
    scribble.active = false;
    scribble.leaving = false;
    scribbleOverlay.classList.remove("active");
    document.documentElement.classList.remove("scribble-lock", "scribble-swapped", "scribble-in");
    releaseHold();
    if(!scribbleClean && sctx){
      sctx.save();
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.globalCompositeOperation = "source-over";
      sctx.clearRect(0, 0, scribbleOverlay.width, scribbleOverlay.height);
      sctx.restore();
      scribbleClean = true;
    }
    scribble.drawn = 0;
    scribble.pausedVideos.forEach(function(v){
      var pr = v.play(); if(pr && pr.catch) pr.catch(function(){});
    });
    scribble.pausedVideos = [];
    onScroll();
  }
  /* one phase per page: "in" draws 0 -> len, "out" erases len -> 0 */
  function scribbleFrame(ts){
    if(!scribble.active || scribble.leaving) return;
    if(!scribble.startedAt) scribble.startedAt = ts;
    var out = scribble.phase === "out";
    var t = Math.min(1, (ts - scribble.startedAt) / (out ? SCRIBBLE_ERASE_MS : SCRIBBLE_DRAW_MS));
    var e = easeInOut(t);
    var len = (out ? 1 - e : e) * scribble.path.len;
    if(len > scribble.drawn) paintScribbleSegment(scribble.drawn, len, false);
    else if(len < scribble.drawn) paintScribbleSegment(scribble.drawn, len, true);
    scribble.drawn = len;
    if(out && t >= 0.45) releaseHold();
    if(t >= 1){
      if(out) scribbleFinish(); else scribbleSwap();
      return;
    }
    scribble.raf = requestAnimationFrame(scribbleFrame);
  }
  function startScribble(route, etapa){
    prepareScribble();
    if(!scribblePrepared){ leaveTo(route, etapa); return; }
    scribble.active = true;
    scribble.leaving = false;
    scribble.target = route;
    scribble.etapa = etapa || null;
    scribble.swapped = false;
    scribble.phase = "in";
    scribble.path = scribblePrepared.path;
    scribble.drawn = 0;
    scribble.startedAt = 0;
    closeFab();
    scribble.pausedVideos = [];
    document.querySelectorAll("video").forEach(function(v){
      if(!v.paused && !v.ended) v.pause();
    });
    document.documentElement.classList.add("scribble-lock");
    scribbleOverlay.classList.add("active");
    var token = ++scribble.token;
    prefetchRoute(route);
    /* safety net: if frames stall (background tab), still go */
    setTimeout(function(){
      if(scribble.active && scribble.token === token && !scribble.swapped) scribbleSwap();
    }, SCRIBBLE_DRAW_MS + 700);
    scribble.raf = requestAnimationFrame(scribbleFrame);
  }
  /* the new page is ready to be shown: fonts in and the first photo on
     screen decoded (capped, so a slow photo never holds the blue screen) */
  function whenPageReady(cb){
    var done = false, started = performance.now();
    function go(){
      if(done) return; done = true;
      setTimeout(cb, Math.max(0, SCRIBBLE_HOLD_MS - (performance.now() - started)));
    }
    var waits = [];
    if(document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    var img = Array.prototype.find.call(document.querySelectorAll(".page.active img, main img"), function(im){
      var r = im.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight && r.width > 40;
    });
    if(img && img.decode) waits.push(img.decode().catch(function(){}));
    Promise.all(waits).then(go, go);
    setTimeout(go, SCRIBBLE_READY_MAX_MS);
  }
  /* arriving covered: paint the whole path at once (the same picture the
     last page left), wait for the page, then un-draw it */
  function arriveScribble(){
    var root = document.documentElement;
    if(!root.classList.contains("scribble-in")){ releaseHold(); return; }
    prepareScribble();
    if(!scribblePrepared){ root.classList.remove("scribble-in"); releaseHold(); return; }
    scribble.active = true;
    scribble.leaving = false;
    scribble.swapped = true;
    scribble.phase = "out";
    scribble.path = scribblePrepared.path;
    scribble.startedAt = 0;
    scribble.pausedVideos = [];
    paintScribbleSegment(0, scribble.path.len, false);
    scribble.drawn = scribble.path.len;
    root.classList.add("scribble-lock");
    scribbleOverlay.classList.add("active");
    root.classList.remove("scribble-in");
    var token = ++scribble.token;
    /* safety net: never leave the new page covered */
    setTimeout(function(){
      if(scribble.active && scribble.token === token) scribbleFinish();
    }, SCRIBBLE_READY_MAX_MS + SCRIBBLE_ERASE_MS + 1200);
    whenPageReady(function(){
      if(scribble.active && scribble.token === token)
        scribble.raf = requestAnimationFrame(scribbleFrame);
    });
  }
  function navigate(route, etapa){
    if(reduced || !sctx || document.documentElement.classList.contains("intro")){
      leaveTo(route, etapa);
      return;
    }
    if(scribble.active){
      /* a click during the gesture retargets it before the swap; after
         the swap the next page is already on its way */
      if(!scribble.swapped){
        scribble.target = route;
        scribble.etapa = etapa || null;
      }
      return;
    }
    startScribble(route, etapa);
  }
  /* Only a width change (rotation, window resize) counts. On phones the
     address bar slides in and out when a page loads, which changes only
     the height: the canvas just stretches a little and the brush carries
     on (reacting to it used to skip the reveal on most mobile visits). */
  var scribbleLastW = window.innerWidth;
  window.addEventListener("resize", function(){
    var w = window.innerWidth;
    if(Math.abs(w - scribbleLastW) < 2) return;
    scribbleLastW = w;
    if(scribble.active && !scribble.leaving){
      /* rotation mid-gesture: uncover at once rather than repainting
         geometry under the brush */
      if(!scribble.swapped) scribbleSwap();
      else scribbleFinish();
    } else if(!scribble.active){
      scribblePrepared = null;
    }
  });
  /* back/forward restores a page from the browser cache exactly as it
     was left, brush and all: uncover it */
  window.addEventListener("pageshow", function(e){
    if(e.persisted && scribble.active) scribbleFinish();
  });

  /* routing */
  function routeFromPage(){
    var pg = document.querySelector(".page[data-page]");
    return pg ? pg.getAttribute("data-page") : "home";
  }
  function show(route){
    current = route;
    document.body.setAttribute("data-current-route", route);
    document.querySelectorAll(".menu nav a, .drop-panel a, .header-actions a.head-link").forEach(function(a){
      if(a.getAttribute("data-route") === route) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    /* a "Agende uma visita" button on another page chose the stage */
    var etapa = null;
    try{ etapa = sessionStorage.getItem("pe-etapa"); sessionStorage.removeItem("pe-etapa"); }catch(e){}
    if(etapa){
      var sel = document.getElementById("f-etapa");
      if(sel) sel.value = etapa;
    }
    observeReveals();
    setupCounters();
  }
  /* Only real route links navigate. The current route lives on
     body[data-current-route] for CSS; it must never match here, or every
     click on the page would read as "same route" and scroll to the top. */
  document.addEventListener("click", function(e){
    var a = e.target.closest ? e.target.closest("a[data-route]") : null;
    if(!a) return;
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
    var route = a.getAttribute("data-route");
    var etapa = a.getAttribute("data-etapa");
    if(!routes.hasOwnProperty(route)) return;
    e.preventDefault();
    if(route === current && !scribble.active){
      /* same page: no brush, just close the menu and glide to the top */
      if(document.body.classList.contains("menu-open")) setMenu(false);
      window.scrollTo({top:0, behavior: reduced ? "auto" : "smooth"});
      if(etapa){
        var sel = document.getElementById("f-etapa");
        if(sel) sel.value = etapa;
      }
      return;
    }
    navigate(route, etapa);
  });

  /* reveals: trigger a little before the element arrives, catch fast
     scrolls with a scroll check, and force every animation to its end
     state so nothing is ever left semi-transparent */
  var revealIO = null, revealPending = [], revealTicking = false;
  function revealEl(el){
    var idx = revealPending.indexOf(el);
    if(idx > -1) revealPending.splice(idx, 1);
    if(revealIO) revealIO.unobserve(el);
    el.classList.add("in");
    if(!reduced && el.animate){
      var delay = el.classList.contains("rv-d3") ? 240 : el.classList.contains("rv-d2") ? 160 : el.classList.contains("rv-d1") ? 80 : 0;
      var dur = el.hasAttribute("data-expand") ? 1100 : 800;
      var frames = el.hasAttribute("data-expand")
        ? [{transform:"scale(.965)"},{transform:"scale(1)"}]
        : [{opacity:0, transform:"translateY(26px)"},{opacity:1, transform:"translateY(0)"}];
      var anim = el.animate(frames, {duration:dur, delay:delay, easing:"cubic-bezier(.22,1,.36,1)", fill:"backwards"});
      setTimeout(function(){ try{ anim.finish(); }catch(e){} }, delay + dur + 80);
    }
  }
  function checkReveals(){
    revealTicking = false;
    var limit = window.innerHeight * 1.08;
    var ready = revealPending.slice().filter(function(el){
      return el.getBoundingClientRect().top < limit;
    });
    ready.forEach(revealEl);
  }
  function observeReveals(){
    if(document.documentElement.classList.contains("scribble-hold")){ revealsHeld = true; return; }
    var els = document.querySelectorAll(".page.active .rv:not(.in), .page.active .pillar:not(.in), .page.active [data-expand]:not(.in)");
    if(reduced || !("IntersectionObserver" in window)){
      els.forEach(function(el){ el.classList.add("in"); });
      return;
    }
    if(revealIO) revealIO.disconnect();
    revealPending = [];
    revealIO = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting) revealEl(en.target); });
    }, {threshold:0, rootMargin:"0px 0px 18% 0px"});
    var limit = window.innerHeight * 1.08;
    var tops = Array.prototype.map.call(els, function(el){
      return el.getBoundingClientRect().top;
    });
    els.forEach(function(el, i){
      if(tops[i] > limit){ revealPending.push(el); revealIO.observe(el); }
      else revealEl(el);
    });
  }
  window.addEventListener("scroll", function(){
    if(revealPending.length && !revealTicking){ revealTicking = true; requestAnimationFrame(checkReveals); }
  }, {passive:true});

  /* counters: every number strip counts 0 -> final once, when it reaches
     the screen; duration grows with the size of the number, labels stay put */
  function setupCounters(){
    document.querySelectorAll(".page.active [data-counters]").forEach(function(box){
      if(box.dataset.counterState) return;
      box.dataset.counterState = "watching";
      var els = Array.prototype.slice.call(box.querySelectorAll("[data-count]"));
      function run(){
        if(box.dataset.counterState === "done") return;
        box.dataset.counterState = "done";
        els.forEach(function(el, i){
          var target = parseInt(el.getAttribute("data-count"), 10);
          if(reduced){ el.textContent = target; return; }
          var dur = Math.round(450 + 380 * Math.log10(target + 1));
          var delay = i * 90, t0 = null;
          el.textContent = "0";
          function step(ts){
            if(!t0) t0 = ts;
            var p = Math.min(1, Math.max(0, (ts - t0 - delay) / dur));
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = p >= 1 ? target : Math.round(target * eased);
            if(p < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
      }
      if(reduced || !("IntersectionObserver" in window)){ run(); return; }
      els.forEach(function(el){ el.textContent = "0"; });
      var io = new IntersectionObserver(function(en){
        if(en[0].isIntersecting){ run(); io.disconnect(); window.removeEventListener("scroll", check); }
      }, {threshold:.15, rootMargin:"0px 0px 8% 0px"});
      function check(){
        var r = box.getBoundingClientRect();
        if(r.top < window.innerHeight * 1.05 && r.bottom > 0){ run(); io.disconnect(); window.removeEventListener("scroll", check); }
      }
      io.observe(box);
      window.addEventListener("scroll", check, {passive:true});
      check();
    });
  }

  /* faq: one open at a time; the neighbours of the open question get
     after-open / before-open so the block splits around it (see the CSS) */
  document.querySelectorAll("[data-faq]").forEach(function(group){
    var items = Array.prototype.slice.call(group.querySelectorAll(".faq-item"));
    function paint(openItem){
      items.forEach(function(item, i){
        var isOpen = item === openItem;
        var body = item.querySelector(".faq-body");
        item.classList.toggle("open", isOpen);
        item.classList.toggle("after-open", !!openItem && items[i-1] === openItem);
        item.classList.toggle("before-open", !!openItem && items[i+1] === openItem);
        item.querySelector("button").setAttribute("aria-expanded", isOpen ? "true" : "false");
        body.style.height = isOpen ? body.scrollHeight + "px" : "0px";
      });
    }
    items.forEach(function(item){
      item.querySelector("button").addEventListener("click", function(){
        paint(item.classList.contains("open") ? null : item);
      });
    });
    window.addEventListener("resize", function(){
      var open = group.querySelector(".faq-item.open .faq-body");
      if(open) open.style.height = open.firstElementChild.offsetHeight + "px";
    });
  });

  /* exploded view: the layers separate by themselves the first time the
     stage scrolls into view on this visit, and stay open (no reverse when
     scrolling back up). A new visit to the page plays it again. */
  var stage = document.getElementById("stackStage");
  var slabs = document.querySelectorAll("[data-slab]");
  var layers = document.querySelectorAll("[data-layer]");
  var explodeAnim = null, explodeV = 0;
  function setExplode(v){
    /* v: 0..1 */
    explodeV = v;
    slabs.forEach(function(slab,i){
      var offset = (i-2) * v * 104;
      var rot = (i-2) * v * 1.6;
      var tilt = v * 14;
      slab.style.transform = "translateY(" + offset + "px) rotateX(" + tilt + "deg) rotateZ(" + rot + "deg)";
    });
    layers.forEach(function(layer,i){
      var threshold = i / layers.length;
      layer.classList.toggle("on", v >= threshold - 0.001 || v > 0.85);
    });
  }
  function animateExplode(to){
    if(explodeAnim) cancelAnimationFrame(explodeAnim);
    var from = explodeV;
    if(reduced){ setExplode(to); return; }
    var t0 = null, dur = 1100;
    function step(ts){
      if(!t0) t0 = ts;
      var p = Math.min(1,(ts-t0)/dur);
      var eased = p<.5 ? 4*p*p*p : 1-Math.pow(-2*p+2,3)/2;
      setExplode(from + (to-from)*eased);
      if(p<1) explodeAnim = requestAnimationFrame(step);
    }
    explodeAnim = requestAnimationFrame(step);
  }
  if(stage){
    if(reduced || !("IntersectionObserver" in window)){
      setExplode(1);
    } else {
      var io2 = new IntersectionObserver(function(en){
        if(en[0].isIntersecting){
          io2.disconnect();
          setTimeout(function(){ animateExplode(1); }, 350);
        }
      },{threshold:.35});
      var armExplode = function(){
        if(explodeAnim) cancelAnimationFrame(explodeAnim);
        setExplode(0);
        io2.disconnect();
        io2.observe(stage);
      };
      armExplode();
      /* coming back with the browser's back button restores the page as it
         was left: close the layers again so the visit replays the animation */
      window.addEventListener("pageshow", function(e){ if(e.persisted) armExplode(); });
    }
  }

  /* timeline fill */
  function updateTimeline(){
    var tl = document.querySelector(".page.active [data-timeline]");
    if(!tl) return;
    var fill = tl.querySelector(".fill");
    if(!fill) return;
    var rect = tl.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = (vh*0.75 - rect.top) / rect.height;
    p = Math.max(0, Math.min(1,p));
    fill.style.height = (p*100) + "%";
  }

  /* hide floating contact button when form visible */
  var formSection = document.getElementById("visita");
  if(formSection && "IntersectionObserver" in window){
    var io3 = new IntersectionObserver(function(en){
      var hide = en[0].isIntersecting && current === "contato";
      document.body.classList.toggle("bar-hidden", hide);
      if(hide) closeFab();
    },{threshold:.08});
    io3.observe(formSection);
  }

  /* phone mask */
  var phone = document.getElementById("f-telefone");
  if(phone){
    phone.addEventListener("input", function(){
      var d = phone.value.replace(/\D/g,"").slice(0,11);
      var out = d;
      if(d.length > 2) out = "(" + d.slice(0,2) + ") " + d.slice(2);
      if(d.length > 7) out = "(" + d.slice(0,2) + ") " + d.slice(2, d.length-4) + "-" + d.slice(d.length-4);
      phone.value = out;
    });
  }

  /* illustrated cards: themed background animations pause while off screen */
  var animCards = document.querySelectorAll("[data-anim]");
  if(animCards.length && !reduced && "IntersectionObserver" in window){
    var animIO = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        en.target.classList.toggle("anim-paused", !en.isIntersecting);
        en.target.classList.toggle("j-paused", !en.isIntersecting);
      });
    },{threshold:.05});
    animCards.forEach(function(el){ animIO.observe(el); });
  }

  /* "Etapas" dropdown in the desktop bar: click to open, Esc or a click
     outside closes it, and it never stays open under the full menu */
  var headDrop = document.getElementById("headDrop");
  var headDropBtn = document.getElementById("headDropBtn");
  function setDrop(open){
    if(!headDrop) return;
    headDrop.classList.toggle("open", open);
    headDropBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if(headDrop){
    headDropBtn.addEventListener("click", function(e){
      e.stopPropagation();
      setDrop(!headDrop.classList.contains("open"));
    });
    document.addEventListener("click", function(e){
      if(!headDrop.contains(e.target)) setDrop(false);
    });
    document.addEventListener("keydown", function(e){
      if(e.key === "Escape" && headDrop.classList.contains("open")){
        setDrop(false);
        headDropBtn.focus();
      }
    });
    headDrop.addEventListener("focusout", function(e){
      if(!headDrop.contains(e.relatedTarget)) setDrop(false);
    });
    menuBtn.addEventListener("click", function(){ setDrop(false); });
  }

  /* Material Didático: the drawn workbook opens on arrival and turns its
     pages with the scroll (--mat-p, 0 closed to 1 all leaves turned); the
     stage stacks follow the text in the middle of the screen; the Plurall
     phone flips through its screens only while it is seen. */
  function setupMaterial(){
    if(!document.querySelector('.page[data-page="material"]')) return;
    var root = document.documentElement;
    function held(){ return root.classList.contains("scribble-hold") || root.classList.contains("intro-lock"); }

    var book = document.getElementById("matBook");
    if(book){
      if(reduced){ book.style.setProperty("--mat-p", "1"); }
      else {
        var AUTO = .42, autoP = 0, autoT0 = 0, last = -1, bookRaf = 0, bookSeen = true;
        var hero = book.closest(".mat-hero");
        var paintBook = function(now){
          bookRaf = 0;
          if(held()){ bookRaf = requestAnimationFrame(paintBook); return; }
          if(!autoT0) autoT0 = now + 350;
          var t = Math.max(0, Math.min(1, (now - autoT0) / 1800));
          autoP = AUTO * (1 - Math.pow(1 - t, 3));
          var span = Math.max(1, (hero ? hero.offsetHeight : window.innerHeight) * .6);
          var sp = Math.max(0, Math.min(1, window.scrollY / span));
          var p = Math.min(1, autoP + sp * (1 - AUTO));
          if(Math.abs(p - last) > .001){ book.style.setProperty("--mat-p", p.toFixed(4)); last = p; }
          if(t < 1 && bookSeen) bookRaf = requestAnimationFrame(paintBook);
        };
        var kickBook = function(){ if(!bookRaf && bookSeen) bookRaf = requestAnimationFrame(paintBook); };
        window.addEventListener("scroll", kickBook, {passive:true});
        window.addEventListener("resize", kickBook);
        if("IntersectionObserver" in window){
          new IntersectionObserver(function(en){ bookSeen = en[0].isIntersecting; kickBook(); }).observe(book);
        }
        kickBook();
      }
    }

    var stages = document.getElementById("matStages");
    if(stages && "IntersectionObserver" in window){
      var stacks = stages.querySelectorAll(".mat-stack-sticky .stack");
      var cards = stages.querySelectorAll(".mat-stage");
      var stageDots = stages.querySelectorAll(".mat-dots i");
      var setStage = function(name){
        if(stages.getAttribute("data-active") === name) return;
        stages.setAttribute("data-active", name);
        stacks.forEach(function(st){ st.classList.toggle("is-active", st.getAttribute("data-stage") === name); });
        cards.forEach(function(c, k){
          var on = c.getAttribute("data-stage") === name;
          c.classList.toggle("is-active", on);
          if(stageDots[k]) stageDots[k].classList.toggle("on", on);
        });
      };
      setStage("infantil");
      /* phones and tablets: one card held on screen while the scroll walks the
         four stages (the page keeps scrolling normally; a spacer gives the room) */
      var pinMQ = window.matchMedia("(max-width:1023px)");
      var pinned = false, pinRaf = 0;
      var stagesSec = stages.closest("section");
      var pinTick = function(){
        pinRaf = 0;
        if(!pinned) return;
        var box = stages.querySelector(".mat-pin-box");
        var step = window.innerHeight * .5;
        var stickTop = parseFloat(getComputedStyle(box).top) || 0;
        var done = stickTop - stages.getBoundingClientRect().top;
        var i = Math.max(0, Math.min(cards.length - 1, Math.floor(done / step)));
        setStage(cards[i].getAttribute("data-stage"));
      };
      var kickPin = function(){ if(pinned && !pinRaf) pinRaf = requestAnimationFrame(pinTick); };
      var applyPin = function(){
        pinned = pinMQ.matches && !reduced;
        stages.classList.toggle("mat-pin", pinned);
        if(stagesSec) stagesSec.classList.toggle("pinned", pinned);
        if(pinned) kickPin();
      };
      applyPin();
      if(pinMQ.addEventListener) pinMQ.addEventListener("change", applyPin);
      window.addEventListener("scroll", kickPin, {passive:true});
      window.addEventListener("resize", kickPin);
      var stageIO = new IntersectionObserver(function(en){
        if(pinned) return;
        en.forEach(function(e){ if(e.isIntersecting) setStage(e.target.getAttribute("data-stage")); });
      }, {rootMargin:"-45% 0px -45% 0px"});
      cards.forEach(function(el){ stageIO.observe(el); });
    }

    var phone = document.getElementById("plurallPhone");
    if(phone){
      var screens = phone.querySelectorAll(".pl-screen");
      var dots = phone.querySelectorAll(".pl-dot");
      var cur = 0, lastSwitch = 0, phoneSeen = false, userPicked = false;
      screens.forEach(function(sc, k){ sc.setAttribute("aria-hidden", k === 0 ? "false" : "true"); });
      var wrap = phone.closest(".plurall-wrap");
      var go = function(i){
        i = (i + screens.length) % screens.length;
        if(i === cur) return;
        screens[cur].classList.remove("is-on");
        screens[cur].classList.add("was-on");
        var prev = screens[cur];
        setTimeout(function(){ prev.classList.remove("was-on"); }, 700);
        screens[i].classList.remove("was-on");
        screens[i].classList.add("is-on");
        screens.forEach(function(sc, k){ sc.setAttribute("aria-hidden", k === i ? "false" : "true"); });
        dots.forEach(function(d, k){ d.setAttribute("aria-pressed", k === i ? "true" : "false"); });
        cur = i;
        lastSwitch = Date.now();
      };
      dots.forEach(function(d, k){ d.addEventListener("click", function(){ userPicked = true; go(k); }); });
      if("IntersectionObserver" in window){
        new IntersectionObserver(function(en){
          var was = phoneSeen;
          phoneSeen = en[0].isIntersecting;
          if(phoneSeen && !was) lastSwitch = Date.now();
        }, {threshold:.4}).observe(phone);
      }
      if(!reduced){
        /* phones: a screen every 2.2 s, and a tap on the phone does not
           pause it (a tap leaves a "hover" stuck on touch screens) */
        var mqHover = window.matchMedia("(hover: hover)");
        var mqPhone = window.matchMedia("(max-width: 900px)");
        setInterval(function(){
          var ok = !userPicked && phoneSeen && !document.hidden && !held() &&
            !(mqHover.matches && phone.matches(":hover, :focus-within")) &&
            !document.body.classList.contains("menu-open") &&
            (!wrap || wrap.classList.contains("in"));
          if(!ok){ lastSwitch = Date.now(); return; }
          if(Date.now() - lastSwitch >= (mqPhone.matches ? 2200 : 3500)) go(cur + 1);
        }, 250);
      }
    }
  }
  setupMaterial();

  show(routeFromPage());
  arriveScribble();
  onScroll();
})();
