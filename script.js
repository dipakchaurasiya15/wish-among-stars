(() => {
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d", { alpha: true });
  const generatorScreen = document.getElementById("generatorScreen");
  const generatorForm = document.getElementById("generatorForm");
  const shareCard = document.getElementById("shareCard");
  const generatedLink = document.getElementById("generatedLink");
  const copyButton = document.getElementById("copyButton");
  const whatsappButton = document.getElementById("whatsappButton");
  const formStatus = document.getElementById("formStatus");
  const previewButton = document.getElementById("previewButton");
  const backButton = document.getElementById("backButton");
  const cakeScreen = document.getElementById("cakeScreen");
  const blowCandleButton = document.getElementById("blowCandleButton");
  const balloonScreen = document.getElementById("balloonScreen");
  const giftScreen = document.getElementById("giftScreen");
  const giftButton = document.getElementById("giftButton");
  const birthdayScene = document.getElementById("birthdayScene");
  const birthdayMessage = document.getElementById("birthdayMessage");
  const birthdayLine = document.getElementById("birthdayLine");
  const nameLine = document.getElementById("nameLine");
  const senderLine = document.getElementById("senderLine");
  const personalNote = document.getElementById("personalNote");
  const personalNoteTitle = document.getElementById("personalNoteTitle");
  const personalMessageText = document.getElementById("personalMessageText");
  const typeCursor = document.getElementById("typeCursor");
  const soundButton = document.getElementById("soundButton");
  const soundLabel = soundButton.querySelector(".sound-label");
  const birthdayAudio = document.getElementById("birthdayAudio");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  canvas.addEventListener("contextlost", (event) => {
    event.preventDefault();
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  });
  canvas.addEventListener("contextrestored", () => {
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    requestFrame();
  });

  const allowedThemes = new Set(["galaxy", "fireworks", "space-dream", "gold-celebration"]);
  const defaultWishTitle = "A Letter Written Among The Stars ✨";
  const candleSequenceDuration = 520;
  const balloonSequenceDuration = 4300;
  const stars = [];
  const rockets = [];
  const particles = [];
  const particlePool = [];
  const giftSparks = [];
  const shootingStars = [];
  const random = (min, max) => min + Math.random() * (max - min);
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let isMobile = window.innerWidth < 768;
  const deviceMemory = navigator.deviceMemory || 0;
  const processorCount = navigator.hardwareConcurrency || 0;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const performanceRequested = new URLSearchParams(window.location.search).get("performance") === "1";
  let performanceMode = performanceRequested
    || saveData
    || (deviceMemory > 0 && deviceMemory <= 2)
    || (processorCount > 0 && processorCount <= 2)
    || (isMobile && deviceMemory > 0 && deviceMemory <= 4 && processorCount > 0 && processorCount <= 4);
  let starsPerformanceMode = performanceMode;
  const diagnosticsEnabled = new URLSearchParams(window.location.search).get("diagnostics") === "1";
  let sceneStarted = false;
  let lastFrame = 0;
  let lastRenderedFrame = 0;
  let lowFpsDuration = 0;
  let diagnosticsStart = 0;
  let diagnosticsFrames = 0;
  let lastLaunch = 0;
  let lastShootingStar = 0;
  let launchDelay = 700;
  let animationFrame = 0;
  let resizeTimeout = 0;
  let typingTimeout = 0;
  let giftLeavingTimeout = 0;
  let musicLoadTimeout = 0;
  let noteRevealTimeout = 0;
  let sequenceTimer = 0;
  let sequenceTimerStartedAt = 0;
  let sequenceTimeRemaining = 0;
  let sequenceTimerCallback = null;
  let musicIsPlaying = false;
  let resumeMusicOnVisible = false;
  let activeCard = null;
  let musicUnavailable = false;
  let balloonSequenceActive = false;

  if (performanceMode) document.body.classList.add("performance-mode");

  function getCardData() {
    const formData = new FormData(generatorForm);
    return {
      name: String(formData.get("name") || "").trim().slice(0, 60),
      message: String(formData.get("msg") || "").trim().slice(0, 180),
      sender: String(formData.get("from") || "").trim().slice(0, 60),
      wish: String(formData.get("wish") || "").trim(),
      wishTitle: String(formData.get("wishTitle") || defaultWishTitle).trim().slice(0, 80) || defaultWishTitle,
      theme: allowedThemes.has(String(formData.get("theme")))
        ? String(formData.get("theme"))
        : "galaxy"
    };
  }

  function readCardFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const hasCardParameters = ["name", "msg", "from", "theme", "wish"].some((key) => params.has(key));
    if (!hasCardParameters) return null;

    const theme = params.get("theme") || "galaxy";
    return {
      name: (params.get("name") || "Someone special").trim().slice(0, 60) || "Someone special",
      message: (params.get("msg") || "Happy Birthday!").trim().slice(0, 180) || "Happy Birthday!",
      sender: (params.get("from") || "Someone who loves you").trim().slice(0, 60) || "Someone who loves you",
      wish: (params.get("wish") || "").trim(),
      wishTitle: (params.get("wishTitle") || defaultWishTitle).trim().slice(0, 80) || defaultWishTitle,
      theme: allowedThemes.has(theme) ? theme : "galaxy"
    };
  }

  function setCardData(card) {
    activeCard = card;
    window.clearTimeout(noteRevealTimeout);
    window.clearTimeout(typingTimeout);
    document.body.classList.remove("theme-galaxy", "theme-fireworks", "theme-space-dream", "theme-gold-celebration");
    document.body.classList.add("is-card", `theme-${card.theme}`);
    birthdayScene.classList.toggle("has-personal-message", Boolean(card.wish));
    birthdayMessage.classList.remove("is-letter-sparking");
    birthdayLine.textContent = "";
    nameLine.textContent = "";
    senderLine.textContent = `From: ${card.sender}`;
    typeCursor.classList.remove("is-hidden");
    senderLine.classList.remove("is-visible");
    personalNote.classList.remove("is-visible");
    personalNote.hidden = true;
    personalNoteTitle.textContent = card.wishTitle;
    personalMessageText.textContent = card.wish;
    document.title = `A Birthday Surprise for ${card.name}`;
  }

  function clearSequenceTimer() {
    window.clearTimeout(sequenceTimer);
    sequenceTimer = 0;
    sequenceTimerStartedAt = 0;
    sequenceTimeRemaining = 0;
    sequenceTimerCallback = null;
  }

  function scheduleSequenceTimer() {
    if (!sequenceTimerCallback || sequenceTimer || document.hidden) return;
    sequenceTimerStartedAt = performance.now();
    sequenceTimer = window.setTimeout(() => {
      sequenceTimer = 0;
      if (document.hidden) {
        sequenceTimeRemaining = Math.max(
          0,
          sequenceTimeRemaining - (performance.now() - sequenceTimerStartedAt)
        );
        sequenceTimerStartedAt = 0;
        return;
      }
      sequenceTimeRemaining = 0;
      sequenceTimerStartedAt = 0;
      const callback = sequenceTimerCallback;
      sequenceTimerCallback = null;
      callback();
    }, sequenceTimeRemaining);
  }

  function startSequenceTimer(duration, callback) {
    clearSequenceTimer();
    sequenceTimeRemaining = duration;
    sequenceTimerCallback = callback;
    scheduleSequenceTimer();
  }

  function pauseSequenceTimer() {
    if (!sequenceTimer) return;
    window.clearTimeout(sequenceTimer);
    sequenceTimer = 0;
    sequenceTimeRemaining = Math.max(
      0,
      sequenceTimeRemaining - (performance.now() - sequenceTimerStartedAt)
    );
    sequenceTimerStartedAt = 0;
  }

  function showCard(card, preview) {
    setCardData(card);
    clearSequenceTimer();
    generatorScreen.hidden = true;
    cakeScreen.hidden = false;
    cakeScreen.classList.remove("is-blowing", "is-leaving");
    blowCandleButton.disabled = false;
    balloonSequenceActive = false;
    balloonScreen.hidden = true;
    balloonScreen.classList.remove("is-active");
    balloonScreen.replaceChildren();
    giftScreen.hidden = true;
    birthdayScene.classList.remove("is-visible");
    birthdayScene.setAttribute("aria-hidden", "true");
    giftScreen.classList.remove("is-opening", "is-leaving", "is-arriving");
    soundButton.classList.add("is-visible");
    backButton.hidden = !preview;
    startMusic();
  }

  function createBalloon(className, color, x, drift, duration, delay) {
    const element = document.createElement("span");
    element.className = className;
    element.style.setProperty("--balloon-x", `${x}%`);
    element.style.setProperty("--balloon-drift", `${drift}px`);
    element.style.setProperty("--balloon-finish", `${-drift * 0.55}px`);
    element.style.setProperty("--balloon-color", color);
    element.style.setProperty("--flight-duration", `${duration}s`);
    element.style.setProperty("--flight-delay", `${delay}s`);
    return element;
  }

  function startBalloonCelebration() {
    if (balloonSequenceActive || cakeScreen.hidden) return;
    balloonSequenceActive = true;
    cakeScreen.classList.add("is-leaving");
    balloonScreen.replaceChildren();

    const balloons = [
      { color: "#ff758f", x: 8, drift: -42 },
      { color: "#ffd166", x: 22, drift: 30 },
      { color: "#8befff", x: 36, drift: -25 },
      { color: "#c89bff", x: 50, drift: 0 },
      { color: "#83e6b2", x: 64, drift: 43 },
      { color: "#ff9f70", x: 78, drift: -35 },
      { color: "#ff758f", x: 92, drift: 26 }
    ];
    const confetti = [
      { color: "#ff758f", x: 5, drift: -46 },
      { color: "#ffd166", x: 12, drift: 32 },
      { color: "#8befff", x: 19, drift: -18 },
      { color: "#c89bff", x: 26, drift: 52 },
      { color: "#83e6b2", x: 33, drift: -38 },
      { color: "#ff9f70", x: 40, drift: 26 },
      { color: "#ff758f", x: 47, drift: -54 },
      { color: "#ffd166", x: 54, drift: 44 },
      { color: "#8befff", x: 61, drift: -12 },
      { color: "#c89bff", x: 68, drift: 38 },
      { color: "#83e6b2", x: 75, drift: -42 },
      { color: "#ff9f70", x: 82, drift: 18 },
      { color: "#ff758f", x: 89, drift: -28 },
      { color: "#ffd166", x: 96, drift: 48 }
    ];
    for (const balloon of balloons) {
      balloonScreen.appendChild(createBalloon(
        "celebration-balloon",
        balloon.color,
        balloon.x,
        balloon.drift,
        3.8,
        0
      ));
    }
    for (let i = 0; i < confetti.length; i += 1) {
      const particle = confetti[i];
      balloonScreen.appendChild(createBalloon(
        "celebration-confetti",
        particle.color,
        particle.x,
        particle.drift,
        3.2,
        i * 0.06
      ));
    }
    balloonScreen.hidden = false;
    balloonScreen.classList.add("is-active");
    console.info("[birthday-sequence] Balloon animation started");
    startSequenceTimer(balloonSequenceDuration, () => {
      if (!balloonSequenceActive || balloonScreen.hidden) return;
      console.info("[birthday-sequence] Balloon animation completed");
      revealGiftAfterBalloons();
    });
  }

  function revealGiftAfterBalloons() {
    if (!balloonSequenceActive) return;
    balloonSequenceActive = false;
    cakeScreen.hidden = true;
    cakeScreen.classList.remove("is-blowing", "is-leaving");
    balloonScreen.hidden = true;
    balloonScreen.classList.remove("is-active");
    balloonScreen.replaceChildren();
    giftScreen.hidden = false;
    giftScreen.classList.remove("is-opening", "is-leaving");
    giftScreen.classList.add("is-arriving");
    console.info("[birthday-sequence] Gift shown");
  }

  function createShareLink(card) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("name", card.name);
    url.searchParams.set("msg", card.message);
    url.searchParams.set("from", card.sender);
    url.searchParams.set("theme", card.theme);
    if (card.wish) url.searchParams.set("wish", card.wish);
    if (card.wish && card.wishTitle !== defaultWishTitle) {
      url.searchParams.set("wishTitle", card.wishTitle);
    }
    return url.href;
  }

  function generateLink() {
    if (!generatorForm.reportValidity()) return false;
    const card = getCardData();
    const link = createShareLink(card);
    generatedLink.value = link;
    whatsappButton.href = `https://wa.me/?text=${encodeURIComponent(link)}`;
    shareCard.hidden = false;
    formStatus.textContent = "Link created. Copy it or share it on WhatsApp.";
    return true;
  }

  async function copyGeneratedLink() {
    if (!generatedLink.value) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(generatedLink.value);
      } else {
        generatedLink.focus();
        generatedLink.select();
        const copied = document.execCommand("copy");
        generatedLink.setSelectionRange(0, 0);
        if (!copied) throw new Error("The browser could not copy the link.");
      }
      formStatus.textContent = "Birthday link copied to your clipboard.";
    } catch (error) {
      console.error("Could not copy the birthday link:", error);
      formStatus.textContent = "Copy failed. Select the link above and copy it manually.";
      generatedLink.focus();
      generatedLink.select();
    }
  }

  function resize(scheduleFrame = true) {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;
    const nextIsMobile = nextWidth < 768;
    const nextPixelRatio = Math.min(
      window.devicePixelRatio || 1,
      performanceMode ? (nextIsMobile ? 0.8 : 1) : (nextIsMobile ? 1 : 1.5)
    );
    const backingWidth = Math.round(nextWidth * nextPixelRatio);
    const backingHeight = Math.round(nextHeight * nextPixelRatio);
    const dimensionsChanged = width !== nextWidth || height !== nextHeight;
    const qualityChanged = isMobile !== nextIsMobile
      || pixelRatio !== nextPixelRatio
      || starsPerformanceMode !== performanceMode;
    width = nextWidth;
    height = nextHeight;
    isMobile = nextIsMobile;
    pixelRatio = nextPixelRatio;

    if (canvas.width !== backingWidth) canvas.width = backingWidth;
    if (canvas.height !== backingHeight) canvas.height = backingHeight;
    if (canvas.style.width !== `${width}px`) canvas.style.width = `${width}px`;
    if (canvas.style.height !== `${height}px`) canvas.style.height = `${height}px`;
    if (dimensionsChanged || qualityChanged) ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    if (dimensionsChanged || qualityChanged || stars.length === 0) {
      const desiredCount = isMobile
        ? (performanceMode ? 65 : Math.max(90, Math.min(170, Math.round(width * height / 6000))))
        : (performanceMode ? 150 : Math.max(220, Math.min(430, Math.round(width * height / 3000))));
      stars.length = 0;
      for (let i = 0; i < desiredCount; i += 1) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: random(0.35, 1.55),
          phase: random(0, Math.PI * 2),
          speed: random(0.7, 2.3),
          base: random(0.25, 0.82)
        });
      }
    }
    starsPerformanceMode = performanceMode;
    while (particles.length > maxFireworkParticles()) {
      const particle = particles.pop();
      if (particlePool.length < maxFireworkParticles()) particlePool.push(particle);
    }
    while (particlePool.length > maxFireworkParticles()) particlePool.pop();
    while (rockets.length > maxActiveRockets()) rockets.pop();
    while (shootingStars.length > (performanceMode ? 1 : (isMobile ? 1 : 2))) shootingStars.pop();
    if (scheduleFrame) requestFrame();
  }

  function handleResize() {
    window.clearTimeout(resizeTimeout);
    resizeTimeout = window.setTimeout(resize, 120);
  }

  function maxFireworkParticles() {
    if (performanceMode) return isMobile ? 70 : 160;
    return isMobile ? 120 : 300;
  }

  function maxActiveRockets() {
    if (performanceMode) return isMobile ? 1 : 2;
    return isMobile ? 2 : 3;
  }

  function requestFrame() {
    if (!document.hidden && !animationFrame && (sceneStarted || giftSparks.length)) {
      animationFrame = window.requestAnimationFrame(frame);
    }
  }

  function protectedRect() {
    const bounds = birthdayMessage.getBoundingClientRect();
    const padX = Math.min(38, width * 0.08);
    const padY = Math.min(34, height * 0.07);
    return {
      left: Math.max(0, bounds.left - padX),
      right: Math.min(width, bounds.right + padX),
      top: Math.max(0, bounds.top - padY),
      bottom: Math.min(height, bounds.bottom + padY)
    };
  }

  function isProtected(x, y, safe) {
    return x >= safe.left && x <= safe.right && y >= safe.top && y <= safe.bottom;
  }

  function drawStars(time) {
    for (const star of stars) {
      const shimmer = (Math.sin(time * 0.001 * star.speed + star.phase) + 1) / 2;
      const alpha = star.base * (0.42 + shimmer * 0.58);
      ctx.beginPath();
      ctx.fillStyle = `rgba(235, 241, 255, ${alpha})`;
      ctx.shadowColor = "rgba(172, 201, 255, 0.75)";
      ctx.shadowBlur = star.radius > 1.15 && !isMobile && !performanceMode ? 5 : 0;
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  function giftBurst() {
    const centerX = width / 2;
    const centerY = height / 2;
    const palette = ["#fff4bd", "#ffbd69", "#ff7ee5", "#9af5ff", "#d4a2ff"];
    const sparkCount = performanceMode ? (isMobile ? 55 : 90) : (isMobile ? 90 : 145);
    for (let i = 0; i < sparkCount; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = random(1.3, 7.2);
      giftSparks.push({
        x: centerX + random(-34, 34),
        y: centerY + random(-24, 24),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: random(1, 3.5),
        life: random(0.7, 1.45),
        age: 0,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }
  }

  function drawGiftBurst(delta) {
    for (let i = giftSparks.length - 1; i >= 0; i -= 1) {
      const spark = giftSparks[i];
      spark.age += delta;
      spark.x += spark.vx * delta * 60;
      spark.y += spark.vy * delta * 60;
      spark.vy += 0.06 * delta * 60;
      if (spark.age >= spark.life
        || spark.x < -32 || spark.x > width + 32
        || spark.y < -32 || spark.y > height + 32) {
        giftSparks.splice(i, 1);
        continue;
      }
      const alpha = Math.max(0, 1 - spark.age / spark.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = spark.color;
      ctx.shadowColor = spark.color;
      ctx.shadowBlur = performanceMode ? 0 : (isMobile ? 7 : 12);
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.radius * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function drawShootingStars(time, delta) {
    if (time - lastShootingStar > random(4200, 8500)
      && shootingStars.length < (performanceMode ? 1 : (isMobile ? 1 : 2))) {
      shootingStars.push({
        x: random(width * 0.08, width * 0.92),
        y: random(0, height * 0.38),
        vx: random(5.5, 9),
        vy: random(2.2, 4.5),
        life: 0,
        maxLife: random(0.45, 0.8)
      });
      lastShootingStar = time;
    }

    for (let i = shootingStars.length - 1; i >= 0; i -= 1) {
      const star = shootingStars[i];
      star.life += delta;
      star.x += star.vx * delta * 60;
      star.y += star.vy * delta * 60;
      if (star.life >= star.maxLife
        || star.x < -32 || star.x > width + 32
        || star.y < -32 || star.y > height + 32) {
        shootingStars.splice(i, 1);
        continue;
      }
      const alpha = Math.max(0, 1 - star.life / star.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#d9efff";
      ctx.lineWidth = 1.5;
      ctx.shadowColor = "#8befff";
      ctx.shadowBlur = performanceMode ? 0 : (isMobile ? 5 : 9);
      ctx.beginPath();
      ctx.moveTo(star.x, star.y);
      ctx.lineTo(star.x - star.vx * 7, star.y - star.vy * 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function chooseTarget() {
    const safe = protectedRect();
    const minY = Math.max(55, height * 0.07);
    const maxY = Math.max(minY + 10, height * 0.7);

    for (let attempt = 0; attempt < 60; attempt += 1) {
      const x = Math.random() < 0.5
        ? random(width * 0.025, width * 0.34)
        : random(width * 0.66, width * 0.975);
      const y = random(minY, maxY);
      if (!isProtected(x, y, safe)) return { x, y };
    }
    return null;
  }

  function launchRocket() {
    const target = chooseTarget();
    if (!target || rockets.length >= maxActiveRockets()) return;
    const startX = Math.max(0, Math.min(width, target.x + random(-width * 0.16, width * 0.16)));
    const startY = height + 12;
    const duration = random(0.85, 1.35);
    const gravity = 24;
    const dx = target.x - startX;
    const dy = target.y - startY;
    rockets.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX: target.x,
      targetY: target.y,
      vx: dx / duration,
      vy: (dy - 0.5 * gravity * duration * duration) / duration,
      gravity,
      age: 0,
      duration,
      trail: Array.from({ length: 9 }, () => ({ x: startX, y: startY })),
      trailIndex: 0,
      trailCount: 0,
      color: `hsl(${Math.floor(random(0, 360))} 100% 72%)`
    });
  }

  function addParticle(particle) {
    if (particles.length >= maxFireworkParticles()) return false;
    particles.push(Object.assign(particlePool.pop() || {}, particle));
    return true;
  }

  function explode(rocket) {
    const safe = protectedRect();
    if (isProtected(rocket.targetX, rocket.targetY, safe)) return;
    const hue = Math.floor(random(0, 360));
    const color = `hsl(${hue} 100% 68%)`;
    const branches = Math.floor(random(10, 15));
    const perBranch = Math.floor(random(8, 12));
    const speed = random(1.45, 2.7);

    for (let branch = 0; branch < branches; branch += 1) {
      const angle = (branch / branches) * Math.PI * 2 + random(-0.09, 0.09);
      const branchSpeed = speed * random(0.82, 1.18);
      const curve = random(-0.022, 0.022);
      for (let point = 0; point < perBranch && particles.length < maxFireworkParticles(); point += 1) {
        const progress = (point + 1) / perBranch;
        const particleSpeed = branchSpeed * (0.72 + progress * 0.33);
        addParticle({
          x: rocket.targetX,
          y: rocket.targetY,
          previousX: rocket.targetX,
          previousY: rocket.targetY,
          vx: Math.cos(angle) * particleSpeed,
          vy: Math.sin(angle) * particleSpeed,
          curve,
          gravity: random(0.012, 0.027),
          drag: random(0.982, 0.991),
          radius: random(0.9, 1.8),
          age: 0,
          life: random(1.2, 2.1),
          color,
          sparkle: Math.random() < (isMobile ? 0.2 : 0.32)
        });
      }
    }

    const sparkleCount = isMobile ? 12 : 30;
    for (let i = 0; i < sparkleCount && particles.length < maxFireworkParticles(); i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const particleSpeed = random(0.7, 2.3);
      addParticle({
        x: rocket.targetX,
        y: rocket.targetY,
        previousX: rocket.targetX,
        previousY: rocket.targetY,
        vx: Math.cos(angle) * particleSpeed,
        vy: Math.sin(angle) * particleSpeed,
        curve: 0,
        gravity: 0.018,
        drag: 0.986,
        radius: random(0.65, 1.5),
        age: 0,
        life: random(0.7, 1.3),
        color: Math.random() < 0.5 ? "#fff6cf" : color,
        sparkle: true
      });
    }
  }

  function updateAndDrawRockets(delta) {
    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const rocket = rockets[i];
      rocket.age += delta;
      rocket.x = rocket.startX + rocket.vx * rocket.age;
      rocket.y = rocket.startY + rocket.vy * rocket.age + 0.5 * rocket.gravity * rocket.age * rocket.age;
      rocket.trail[rocket.trailIndex].x = rocket.x;
      rocket.trail[rocket.trailIndex].y = rocket.y;
      rocket.trailIndex = (rocket.trailIndex + 1) % rocket.trail.length;
      rocket.trailCount = Math.min(rocket.trailCount + 1, rocket.trail.length);

      for (let j = 1; j < rocket.trailCount; j += 1) {
        const fromIndex = (rocket.trailIndex - rocket.trailCount + j - 1 + rocket.trail.length * 2) % rocket.trail.length;
        const toIndex = (fromIndex + 1) % rocket.trail.length;
        const from = rocket.trail[fromIndex];
        const to = rocket.trail[toIndex];
        ctx.beginPath();
        ctx.strokeStyle = rocket.color;
        ctx.globalAlpha = (j / rocket.trailCount) * 0.62;
        ctx.lineWidth = 1.3 + j / rocket.trailCount;
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff8d8";
      ctx.shadowColor = rocket.color;
      ctx.shadowBlur = performanceMode ? 0 : (isMobile ? 7 : 13);
      ctx.beginPath();
      ctx.arc(rocket.x, rocket.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (rocket.age >= rocket.duration) {
        rocket.x = rocket.targetX;
        rocket.y = rocket.targetY;
        explode(rocket);
        rockets.splice(i, 1);
      }
    }
  }

  function updateAndDrawParticles(delta) {
    const step = delta * 60;
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      particle.age += delta;
      particle.previousX = particle.x;
      particle.previousY = particle.y;
      particle.vx += -particle.vy * particle.curve * step;
      particle.vy += particle.vx * particle.curve * step + particle.gravity * step;
      particle.vx *= Math.pow(particle.drag, step);
      particle.vy *= Math.pow(particle.drag, step);
      particle.x += particle.vx * step;
      particle.y += particle.vy * step;

      if (particle.age >= particle.life
        || particle.x < -32 || particle.x > width + 32
        || particle.y < -32 || particle.y > height + 32) {
        particles.splice(i, 1);
        if (particlePool.length < maxFireworkParticles()) particlePool.push(particle);
        continue;
      }

      const fade = Math.max(0, 1 - particle.age / particle.life);
      const flicker = particle.sparkle && Math.random() < 0.18 ? 0.3 : 1;
      ctx.globalAlpha = fade * flicker;
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = particle.radius * fade;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = performanceMode ? 0 : (particle.sparkle
        ? (isMobile ? 4 : 8)
        : (isMobile ? 1.5 : 3));
      ctx.beginPath();
      ctx.moveTo(particle.previousX, particle.previousY);
      ctx.lineTo(particle.x, particle.y);
      ctx.stroke();

      if (particle.sparkle && Math.random() < 0.08) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function drawFireworks(time, delta) {
    const safe = protectedRect();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.rect(safe.left, safe.top, safe.right - safe.left, safe.bottom - safe.top);
    ctx.clip("evenodd");

    if (time - lastLaunch >= launchDelay && rockets.length < maxActiveRockets()) {
      launchRocket();
      lastLaunch = time;
      launchDelay = random(620, 1250);
    }
    updateAndDrawRockets(delta);
    updateAndDrawParticles(delta);
    ctx.restore();
  }

  function frame(time) {
    animationFrame = 0;
    if (performanceMode && lastRenderedFrame && time - lastRenderedFrame < 1000 / 30) {
      requestFrame();
      return;
    }
    const elapsed = lastFrame ? time - lastFrame : 0;
    if (!performanceMode && elapsed >= 40) {
      lowFpsDuration += elapsed;
      if (lowFpsDuration >= 2500) {
        performanceMode = true;
        document.body.classList.add("performance-mode");
        resize(false);
      }
    } else {
      lowFpsDuration = Math.max(0, lowFpsDuration - elapsed * 2);
    }
    const delta = Math.min(elapsed / 1000, 0.04);
    lastFrame = time;
    lastRenderedFrame = time;
    ctx.clearRect(0, 0, width, height);
    if (sceneStarted) {
      if (birthdayAudio.networkState === 3 && !musicUnavailable) {
        markMusicUnavailable();
      }
      drawStars(time);
      drawShootingStars(time, delta);
      drawFireworks(time, delta);
      if (diagnosticsEnabled) {
        diagnosticsFrames += 1;
        if (time - diagnosticsStart >= 5000) {
          const fps = diagnosticsFrames * 1000 / (time - diagnosticsStart);
          const memory = window.performance.memory;
          console.info("[birthday-performance]", {
            activeParticles: particles.length,
            activeFireworks: rockets.length,
            fps: Math.round(fps * 10) / 10,
            heapUsedMiB: memory ? Math.round(memory.usedJSHeapSize / 104857.6) / 10 : "unavailable"
          });
          diagnosticsStart = time;
          diagnosticsFrames = 0;
        }
      }
    }
    drawGiftBurst(delta);
    if (sceneStarted || giftSparks.length) {
      requestFrame();
    }
  }

  function finishTyping() {
    typeCursor.classList.add("is-hidden");
    senderLine.classList.add("is-visible");
    if (activeCard.wish) {
      noteRevealTimeout = window.setTimeout(() => {
        birthdayMessage.classList.add("is-letter-sparking");
        noteRevealTimeout = window.setTimeout(() => {
          birthdayMessage.classList.remove("is-letter-sparking");
          personalNote.hidden = false;
          personalNote.classList.add("is-visible");
        }, reducedMotion.matches ? 20 : 500);
      }, reducedMotion.matches ? 20 : 950);
    }
  }

  function typeText() {
    const messageCharacters = [...activeCard.message];
    const nameCharacters = [...activeCard.name];
    const characters = messageCharacters.map((character) => ({ character, target: birthdayLine }));
    characters.push(...nameCharacters.map((character) => ({ character, target: nameLine })));
    let position = 0;

    function typeNext() {
      if (position >= characters.length) {
        finishTyping();
        return;
      }
      characters[position].target.textContent += characters[position].character;
      position += 1;
      typingTimeout = window.setTimeout(typeNext, reducedMotion.matches ? 10 : random(45, 85));
    }

    typeNext();
  }

  async function startMusic() {
    if (musicUnavailable || !birthdayAudio.paused) return;
    try {
      await birthdayAudio.play();
      if (birthdayAudio.error || birthdayAudio.networkState === 3) {
        markMusicUnavailable();
        return;
      }
      soundButton.setAttribute("aria-pressed", String(birthdayAudio.muted));
      soundButton.setAttribute("aria-label", birthdayAudio.muted ? "Unmute birthday music" : "Mute birthday music");
      if (musicIsPlaying && !birthdayAudio.muted) {
        soundLabel.textContent = "Music on";
      } else if (birthdayAudio.muted) {
        soundLabel.textContent = "Music muted";
      } else {
        soundLabel.textContent = "Loading music...";
      }
      scheduleMusicCheck();
    } catch (error) {
      if (birthdayAudio.error || birthdayAudio.networkState === 3) {
        markMusicUnavailable();
        return;
      }
      console.warn("Birthday music could not start automatically:", error);
      soundLabel.textContent = "Tap for music";
      soundButton.setAttribute("aria-label", "Start birthday music");
    }
  }

  function scheduleMusicCheck() {
    window.clearTimeout(musicLoadTimeout);
    musicLoadTimeout = window.setTimeout(() => {
      if (!musicIsPlaying || birthdayAudio.readyState < 2 || birthdayAudio.networkState === 3) {
        markMusicUnavailable();
      }
    }, 5000);
  }

  function markMusicUnavailable() {
    window.clearTimeout(musicLoadTimeout);
    musicIsPlaying = false;
    musicUnavailable = true;
    soundLabel.textContent = "Music unavailable";
    soundButton.setAttribute("aria-label", "Birthday music is unavailable");
  }

  async function toggleMusic() {
    if (musicUnavailable) {
      soundLabel.textContent = "Music unavailable";
      return;
    }
    if (birthdayAudio.paused) {
      await startMusic();
      return;
    }
    birthdayAudio.muted = !birthdayAudio.muted;
    const muted = birthdayAudio.muted;
    soundButton.setAttribute("aria-pressed", String(muted));
    soundButton.setAttribute("aria-label", muted ? "Unmute birthday music" : "Mute birthday music");
    soundLabel.textContent = muted ? "Music muted" : "Music on";
  }

  function startScene() {
    if (sceneStarted) return;
    sceneStarted = true;
    document.body.classList.add("celebrating");
    birthdayScene.classList.add("is-visible");
    birthdayScene.setAttribute("aria-hidden", "false");
    giftScreen.classList.add("is-opening");
    giftScreen.classList.remove("is-arriving");
    giftBurst();
    lastFrame = 0;
    lastRenderedFrame = 0;
    lowFpsDuration = 0;
    diagnosticsStart = performance.now();
    diagnosticsFrames = 0;
    lastLaunch = performance.now();
    lastShootingStar = performance.now();
    typeText();
    requestFrame();
    giftLeavingTimeout = window.setTimeout(() => {
      giftScreen.classList.add("is-leaving");
    }, reducedMotion.matches ? 20 : 780);
  }

  function returnToGenerator() {
    window.clearTimeout(musicLoadTimeout);
    window.clearTimeout(noteRevealTimeout);
    window.clearTimeout(typingTimeout);
    window.clearTimeout(giftLeavingTimeout);
    clearSequenceTimer();
    resumeMusicOnVisible = false;
    musicIsPlaying = false;
    if (birthdayAudio) {
      birthdayAudio.pause();
      birthdayAudio.currentTime = 0;
      birthdayAudio.muted = false;
    }
    sceneStarted = false;
    balloonSequenceActive = false;
    cakeScreen.hidden = true;
    cakeScreen.classList.remove("is-blowing", "is-leaving");
    blowCandleButton.disabled = false;
    balloonScreen.hidden = true;
    balloonScreen.classList.remove("is-active");
    balloonScreen.replaceChildren();
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    rockets.length = 0;
    particles.length = 0;
    giftSparks.length = 0;
    shootingStars.length = 0;
    ctx.clearRect(0, 0, width, height);
    document.body.classList.remove("is-card", "celebrating", "theme-galaxy", "theme-fireworks", "theme-space-dream", "theme-gold-celebration");
    generatorScreen.hidden = false;
    giftScreen.hidden = true;
    giftScreen.classList.remove("is-opening", "is-leaving");
    birthdayScene.classList.remove("is-visible");
    birthdayScene.setAttribute("aria-hidden", "true");
    birthdayLine.textContent = "";
    nameLine.textContent = "";
    senderLine.classList.remove("is-visible");
    birthdayScene.classList.remove("has-personal-message");
    birthdayMessage.classList.remove("is-letter-sparking");
    personalNote.classList.remove("is-visible");
    personalNote.hidden = true;
    personalMessageText.textContent = "";
    typeCursor.classList.remove("is-hidden");
    soundButton.classList.remove("is-visible");
    soundButton.setAttribute("aria-pressed", "false");
    soundButton.setAttribute("aria-label", "Mute birthday music");
    soundLabel.textContent = "Music on";
    document.title = "Make a Birthday Wish";
  }

  generatorForm.addEventListener("submit", (event) => {
    event.preventDefault();
    generateLink();
  });

  copyButton.addEventListener("click", copyGeneratedLink);

  previewButton.addEventListener("click", () => {
    if (!generatorForm.reportValidity()) return;
    const card = getCardData();
    generateLink();
    showCard(card, true);
  });

  backButton.addEventListener("click", returnToGenerator);
  blowCandleButton.addEventListener("click", () => {
    if (blowCandleButton.disabled) return;
    blowCandleButton.disabled = true;
    cakeScreen.classList.add("is-blowing");
    if (birthdayAudio.paused && !musicUnavailable) startMusic();
    startSequenceTimer(candleSequenceDuration, () => {
      if (cakeScreen.hidden || !cakeScreen.classList.contains("is-blowing")) return;
      console.info("[birthday-sequence] Candle extinguished");
      startBalloonCelebration();
    });
  });
  giftScreen.addEventListener("animationend", (event) => {
    if (event.animationName === "gift-arrive") giftScreen.classList.remove("is-arriving");
  });
  giftButton.addEventListener("click", startScene);
  soundButton.addEventListener("click", () => {
    toggleMusic().catch((error) => {
      console.error("Could not change birthday music:", error);
      soundLabel.textContent = "Music unavailable";
    });
  });

  birthdayAudio.addEventListener("playing", () => {
    if (birthdayAudio.readyState < 2 || birthdayAudio.networkState === 3) {
      markMusicUnavailable();
      return;
    }
    musicIsPlaying = true;
    scheduleMusicCheck();
    if (!birthdayAudio.muted) {
      soundLabel.textContent = "Music on";
      soundButton.setAttribute("aria-label", "Mute birthday music");
    }
  });

  birthdayAudio.addEventListener("error", () => {
    markMusicUnavailable();
    console.error("Could not load birthdaysong.mp3 or the birthdaysong.mp4 fallback.");
  });

  document.addEventListener("visibilitychange", () => {
    document.body.classList.toggle("is-page-hidden", document.hidden);
    if (document.hidden) {
      pauseSequenceTimer();
      resumeMusicOnVisible = !birthdayAudio.paused;
      if (resumeMusicOnVisible) birthdayAudio.pause();
      window.clearTimeout(musicLoadTimeout);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastFrame = 0;
      lastRenderedFrame = 0;
      diagnosticsStart = performance.now();
      diagnosticsFrames = 0;
      return;
    }

    scheduleSequenceTimer();
    requestFrame();
    if (resumeMusicOnVisible && sceneStarted && !musicUnavailable) {
      resumeMusicOnVisible = false;
      birthdayAudio.play().catch((error) => {
        console.warn("Birthday music could not resume automatically:", error);
        soundLabel.textContent = "Tap for music";
        soundButton.setAttribute("aria-label", "Start birthday music");
      });
      scheduleMusicCheck();
    }
  });
  document.body.classList.toggle("is-page-hidden", document.hidden);

  window.addEventListener("resize", handleResize, { passive: true });
  resize();

  const sharedCard = readCardFromUrl();
  if (sharedCard) {
    showCard(sharedCard, false);
  }
})();
