(function () {
  'use strict';

  const canvas = document.getElementById('star-canvas');
  const ctx = canvas.getContext('2d');
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let W = 0, H = 0, dpr = 1;
  let stars = [];
  let meteor = null;
  let meteorTimer = 0;
  let rafId = null;

  /* ---------- 尺寸 / 高清屏适配 ---------- */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // 之后都用 CSS 像素坐标绘制

    buildStars();
  }

  /* ---------- 星星生成 ---------- */
  function buildStars() {
    const count = Math.min(180, Math.floor((W * H) / 12000));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.4 + 0.4,
        alpha: Math.random() * 0.6 + 0.3,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.0008 + 0.0003,
        driftX: (Math.random() - 0.5) * 0.08,
        driftY: (Math.random() - 0.5) * 0.05
      });
    }
  }

  /* ---------- 流星 ---------- */
  function spawnMeteor() {
    meteor = {
      x: Math.random() * W * 0.8 + W * 0.1,
      y: Math.random() * H * 0.4,
      len: Math.random() * 120 + 80,
      speed: Math.random() * 3 + 2,
      angle: Math.PI / 4 + (Math.random() - 0.5) * 0.3,
      life: 1
    };
    meteorTimer = Math.random() * 400 + 200;
  }

  /* ---------- 静态帧（减少动态偏好时用） ---------- */
  function drawStaticFrame() {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(220, 235, 255, ${s.alpha})`;
      ctx.fill();
    }
  }

  /* ---------- 动画主循环 ---------- */
  function loop() {
    ctx.clearRect(0, 0, W, H);

    for (const s of stars) {
      s.x += s.driftX;
      s.y += s.driftY;

      if (s.x < 0) s.x = W;
      if (s.x > W) s.x = 0;
      if (s.y < 0) s.y = H;
      if (s.y > H) s.y = 0;

      s.phase += s.speed;
      const flicker = Math.sin(s.phase) * 0.25;
      const finalAlpha = Math.max(0.1, Math.min(0.9, s.alpha + flicker));

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(220, 235, 255, ${finalAlpha})`;
      ctx.fill();
    }

    if (meteorTimer > 0) {
      meteorTimer--;
    } else if (!meteor) {
      spawnMeteor();
    }

    if (meteor) {
      meteor.x += Math.cos(meteor.angle) * meteor.speed;
      meteor.y += Math.sin(meteor.angle) * meteor.speed;
      meteor.life -= 0.012;

      if (meteor.life <= 0) {
        meteor = null;
      } else {
        const tailX = meteor.x - Math.cos(meteor.angle) * meteor.len;
        const tailY = meteor.y - Math.sin(meteor.angle) * meteor.len;

        const grad = ctx.createLinearGradient(tailX, tailY, meteor.x, meteor.y);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.6, `rgba(180, 230, 255, ${meteor.life * 0.6})`);
        grad.addColorStop(1, `rgba(255,255,255, ${meteor.life})`);

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(meteor.x, meteor.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    rafId = requestAnimationFrame(loop);
  }

  /* ---------- 启动 / 停止 ---------- */
  function start() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId === null) return;
    cancelAnimationFrame(rafId);
    rafId = null;
  }

  /* ---------- 事件绑定 ---------- */
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      if (mqReduce.matches) drawStaticFrame();
    }, 150);
  });

  // 页面隐藏时停掉动画，省电
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
    } else if (!mqReduce.matches) {
      start();
    }
  });

  // 用户切换“减少动态效果”时实时响应
  mqReduce.addEventListener('change', (e) => {
    if (e.matches) {
      stop();
      drawStaticFrame();
    } else {
      start();
    }
  });

  /* ---------- 初始化 ---------- */
  resize();
  if (mqReduce.matches) {
    drawStaticFrame();
  } else {
    start();
  }
})();