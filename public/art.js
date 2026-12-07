// Arte Canvas 2D personalizada de Flappy Cacau
(function () {
  const CHURU_FLAVORS = {
    frango: {
      name: 'Frango',
      bodyTop: '#ff9b3d',
      bodyBot: '#e8681c',
      stripe: '#fff4d6',
      glow: 'rgba(255, 168, 60, 0.45)',
      text: '#7d2f07',
      points: 2,
      feverCharge: 1
    },
    atum: {
      name: 'Atum',
      bodyTop: '#ff6363',
      bodyBot: '#d12c38',
      stripe: '#ffe9b8',
      glow: 'rgba(255, 99, 99, 0.45)',
      text: '#7a1019',
      points: 2,
      feverCharge: 1
    },
    salmao: {
      name: 'Salmão',
      bodyTop: '#ff85a9',
      bodyBot: '#df4a78',
      stripe: '#fff2f6',
      glow: 'rgba(255, 133, 169, 0.45)',
      text: '#7d1538',
      points: 2,
      feverCharge: 1
    },
    dourado: {
      name: 'Churu Dourado',
      bodyTop: '#ffe46b',
      bodyBot: '#f59f00',
      stripe: '#ffffff',
      glow: 'rgba(255, 224, 92, 0.7)',
      text: '#6d3b00',
      points: 5,
      feverCharge: 2
    }
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  // Calcula fase do céu (0 = dia, 1 = pôr do sol, 2 = noite estrelada)
  function getSkyPhase(score) {
    const cycle = (score % 36) / 36;
    if (cycle < 0.34) {
      return { phase: 'day', next: 'sunset', t: Math.max(0, (cycle - 0.22) / 0.12), nightFactor: 0 };
    }
    if (cycle < 0.66) {
      const t = Math.max(0, (cycle - 0.54) / 0.12);
      return { phase: 'sunset', next: 'night', t, nightFactor: t };
    }
    const t = Math.max(0, (cycle - 0.88) / 0.12);
    return { phase: 'night', next: 'day', t, nightFactor: 1 - t };
  }

  const SKY_PALETTES = {
    day: { top: [123, 200, 246], mid: [195, 234, 255], bot: [255, 244, 219] },
    sunset: { top: [92, 74, 138], mid: [232, 132, 118], bot: [255, 211, 138] },
    night: { top: [20, 24, 58], mid: [44, 49, 98], bot: [84, 72, 118] }
  };

  function drawBackground(ctx, w, h, groundY, scroll, time, score) {
    const sky = getSkyPhase(score);
    const pA = SKY_PALETTES[sky.phase];
    const pB = SKY_PALETTES[sky.next];

    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, lerpColor(pA.top, pB.top, sky.t));
    grad.addColorStop(0.58, lerpColor(pA.mid, pB.mid, sky.t));
    grad.addColorStop(1, lerpColor(pA.bot, pB.bot, sky.t));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Sol ou Lua
    if (sky.nightFactor < 0.85) {
      const sunAlpha = 1 - sky.nightFactor;
      const sunY = sky.phase === 'sunset' ? 145 + sky.t * 60 : 88;
      ctx.save();
      ctx.globalAlpha = sunAlpha;
      const sunGrad = ctx.createRadialGradient(w - 140, sunY, 10, w - 140, sunY, 72);
      sunGrad.addColorStop(0, '#fff7cc');
      sunGrad.addColorStop(0.4, 'rgba(255, 214, 102, 0.72)');
      sunGrad.addColorStop(1, 'rgba(255, 214, 102, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(w - 140, sunY, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5bd';
      ctx.beginPath();
      ctx.arc(w - 140, sunY, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (sky.nightFactor > 0.15) {
      ctx.save();
      ctx.globalAlpha = sky.nightFactor;
      // Estrelinhas cintilantes
      for (let i = 0; i < 34; i++) {
        const sx = ((i * 197 + 43) % (w - 20)) + 10;
        const sy = ((i * 89 + 29) % (groundY * 0.55)) + 18;
        const twinkle = 0.45 + 0.55 * Math.sin(time * 2.5 + i * 1.7);
        ctx.fillStyle = `rgba(255, 249, 212, ${twinkle.toFixed(2)})`;
        const sr = i % 4 === 0 ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lua crescente
      ctx.fillStyle = '#fff3b8';
      ctx.beginPath();
      ctx.arc(w - 135, 86, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lerpColor(pA.top, pB.top, sky.t);
      ctx.beginPath();
      ctx.arc(w - 123, 79, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Nuvens fofinhas em paralaxe lenta
    const cloudOffset = (scroll * 0.14) % (w + 260);
    ctx.save();
    ctx.fillStyle = sky.nightFactor > 0.5
      ? 'rgba(180, 185, 230, 0.18)'
      : 'rgba(255, 252, 245, 0.78)';
    for (let i = 0; i < 5; i++) {
      let cx = (i * 235 - cloudOffset) % (w + 260);
      if (cx < -150) cx += w + 260;
      const cy = 72 + (i % 3) * 44;
      const s = 0.85 + (i % 3) * 0.18;
      drawCloud(ctx, cx, cy, s);
    }
    ctx.restore();

    // Silhueta distante de telhados aconchegantes e árvores
    const farSpeed = scroll * 0.25;
    const farSpan = 260;
    const farStart = -(farSpeed % farSpan) - farSpan;
    ctx.save();
    ctx.fillStyle = lerpColor([168, 198, 210], [43, 45, 82], sky.nightFactor);
    for (let x = farStart; x < w + farSpan; x += farSpan) {
      // Casinha 1
      ctx.fillRect(x + 12, groundY - 92, 74, 92);
      ctx.beginPath();
      ctx.moveTo(x + 4, groundY - 92);
      ctx.lineTo(x + 49, groundY - 128);
      ctx.lineTo(x + 94, groundY - 92);
      ctx.closePath();
      ctx.fill();

      // Árvore fofinha
      ctx.beginPath();
      ctx.arc(x + 126, groundY - 76, 30, 0, Math.PI * 2);
      ctx.arc(x + 148, groundY - 88, 26, 0, Math.PI * 2);
      ctx.arc(x + 165, groundY - 70, 24, 0, Math.PI * 2);
      ctx.fill();

      // Casinha 2 mais alta
      ctx.fillRect(x + 185, groundY - 112, 62, 112);
      ctx.beginPath();
      ctx.moveTo(x + 178, groundY - 112);
      ctx.lineTo(x + 216, groundY - 140);
      ctx.lineTo(x + 254, groundY - 112);
      ctx.closePath();
      ctx.fill();

      // Janelinhas iluminadas à noite
      if (sky.nightFactor > 0.3) {
        ctx.fillStyle = `rgba(255, 224, 130, ${(sky.nightFactor * 0.85).toFixed(2)})`;
        ctx.fillRect(x + 30, groundY - 70, 12, 14);
        ctx.fillRect(x + 54, groundY - 70, 12, 14);
        ctx.fillRect(x + 206, groundY - 88, 14, 16);
        ctx.fillStyle = lerpColor([168, 198, 210], [43, 45, 82], sky.nightFactor);
      }
    }
    ctx.restore();

    // Muro aconchegante de quintal/varanda no plano médio com vasinhos
    const midSpeed = scroll * 0.48;
    const midSpan = 220;
    const midStart = -(midSpeed % midSpan) - midSpan;
    ctx.save();
    ctx.fillStyle = lerpColor([228, 206, 178], [76, 66, 94], sky.nightFactor);
    ctx.fillRect(0, groundY - 46, w, 46);
    ctx.fillStyle = lerpColor([207, 180, 148], [60, 52, 78], sky.nightFactor);
    ctx.fillRect(0, groundY - 50, w, 6);

    for (let x = midStart; x < w + midSpan; x += midSpan) {
      // Vasinho de planta sobre o muro
      ctx.fillStyle = lerpColor([196, 110, 78], [94, 58, 62], sky.nightFactor);
      ctx.beginPath();
      ctx.moveTo(x + 58, groundY - 50);
      ctx.lineTo(x + 64, groundY - 68);
      ctx.lineTo(x + 88, groundY - 68);
      ctx.lineTo(x + 94, groundY - 50);
      ctx.closePath();
      ctx.fill();

      // Folhinhas
      ctx.fillStyle = lerpColor([102, 168, 108], [46, 86, 76], sky.nightFactor);
      ctx.beginPath();
      ctx.ellipse(x + 70, groundY - 78, 7, 14, -0.35, 0, Math.PI * 2);
      ctx.ellipse(x + 76, groundY - 82, 7, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 83, groundY - 77, 7, 13, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Silhueta de gatinho observando no muro (a cada 2 blocos)
      if (Math.round(x / midSpan) % 2 === 0) {
        ctx.fillStyle = lerpColor([118, 92, 78], [30, 26, 46], sky.nightFactor);
        ctx.beginPath();
        ctx.ellipse(x + 170, groundY - 58, 9, 11, 0, 0, Math.PI * 2);
        ctx.arc(x + 170, groundY - 72, 7, 0, Math.PI * 2);
        ctx.fill();
        // Orelhinhas
        ctx.beginPath();
        ctx.moveTo(x + 164, groundY - 75);
        ctx.lineTo(x + 165, groundY - 83);
        ctx.lineTo(x + 169, groundY - 77);
        ctx.moveTo(x + 176, groundY - 75);
        ctx.lineTo(x + 175, groundY - 83);
        ctx.lineTo(x + 171, groundY - 77);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawCloud(ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
    ctx.arc(x + 22 * s, y - 9 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(x + 48 * s, y - 2 * s, 21 * s, 0, Math.PI * 2);
    ctx.arc(x + 24 * s, y + 6 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGround(ctx, w, h, groundY, scroll) {
    const gh = h - groundY;
    // Tapetinho aconchegante + piso de madeira
    const floorGrad = ctx.createLinearGradient(0, groundY, 0, h);
    floorGrad.addColorStop(0, '#d6a46e');
    floorGrad.addColorStop(0.24, '#be844f');
    floorGrad.addColorStop(1, '#8c5730');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, groundY, w, gh);

    // Borda superior estilo tapete fofo creme-chocolate
    ctx.fillStyle = '#ffe5b8';
    ctx.fillRect(0, groundY, w, 12);
    ctx.fillStyle = '#5a3623';
    ctx.fillRect(0, groundY, w, 3);
    ctx.fillRect(0, groundY + 12, w, 3);

    // Detalhes correndo no chão (patinhas e tábuas)
    const tileW = 64;
    const offset = -(scroll % tileW);
    for (let x = offset - tileW; x < w + tileW; x += tileW) {
      // Listra diagonal suave na borda creme
      ctx.fillStyle = 'rgba(229, 152, 83, 0.35)';
      ctx.beginPath();
      ctx.moveTo(x + 8, groundY + 3);
      ctx.lineTo(x + 24, groundY + 3);
      ctx.lineTo(x + 16, groundY + 12);
      ctx.lineTo(x, groundY + 12);
      ctx.closePath();
      ctx.fill();

      // Linha de tábua
      ctx.strokeStyle = 'rgba(74, 42, 22, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, groundY + 15);
      ctx.lineTo(x, h);
      ctx.stroke();

      // Patinha decorativa discreta
      ctx.fillStyle = 'rgba(74, 42, 22, 0.16)';
      const px = x + 32;
      const py = groundY + 34;
      ctx.beginPath();
      ctx.ellipse(px, py, 5.5, 4.5, 0, 0, Math.PI * 2);
      ctx.arc(px - 6, py - 5, 2.2, 0, Math.PI * 2);
      ctx.arc(px - 2, py - 7.5, 2.2, 0, Math.PI * 2);
      ctx.arc(px + 2.5, py - 7.5, 2.2, 0, Math.PI * 2);
      ctx.arc(px + 6.5, py - 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Obstáculos: Arranhadores de Gato (Cat Scratching Posts)
  function drawScratchingPost(ctx, obs, groundY, time) {
    const x = obs.x;
    const w = obs.width;
    const topH = obs.gapTop;
    const botY = obs.gapBottom;
    const botH = groundY - botY;
    const capH = 26;
    const capOverhang = 8;

    // Torre superior
    if (topH > 0) {
      drawSisalColumn(ctx, x + 5, 0, w - 10, Math.max(0, topH - capH + 4));
      drawPlushCap(ctx, x - capOverhang, topH - capH, w + capOverhang * 2, capH, true);

      // Pom-pom balançando fofo no canto da plataforma superior (decorativo)
      const sway = Math.sin(time * 3.4 + obs.id * 1.3) * 7;
      const anchorX = x + w + 2;
      const anchorY = topH;
      const ballX = anchorX + sway;
      const ballY = anchorY + 20;
      ctx.save();
      ctx.strokeStyle = '#6c422c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.quadraticCurveTo(anchorX + sway * 0.5, anchorY + 11, ballX, ballY);
      ctx.stroke();
      ctx.fillStyle = obs.pomColor || '#ff8fa3';
      ctx.beginPath();
      ctx.arc(ballX, ballY, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5c301c';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Torre inferior
    if (botH > 0) {
      drawSisalColumn(ctx, x + 5, botY + capH - 4, w - 10, Math.max(0, botH - capH + 4));
      drawPlushCap(ctx, x - capOverhang, botY, w + capOverhang * 2, capH, false);
    }
  }

  function drawSisalColumn(ctx, x, y, w, h) {
    if (h <= 0) return;
    ctx.save();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#c49a6c');
    grad.addColorStop(0.28, '#e8c89c');
    grad.addColorStop(0.68, '#d4ab79');
    grad.addColorStop(1, '#9d7449');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Trama de corda sisal
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    ctx.strokeStyle = 'rgba(110, 72, 36, 0.34)';
    ctx.lineWidth = 1.6;
    for (let ry = y + 6; ry < y + h + 8; ry += 8) {
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x + w, ry - 3);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 244, 222, 0.28)';
    ctx.lineWidth = 1;
    for (let ry = y + 3; ry < y + h + 8; ry += 8) {
      ctx.beginPath();
      ctx.moveTo(x + 4, ry);
      ctx.lineTo(x + w - 4, ry - 3);
      ctx.stroke();
    }
    ctx.restore();

    // Contorno externo
    ctx.strokeStyle = '#4a2c1d';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(x, y, w, h);
  }

  function drawPlushCap(ctx, x, y, w, h, isTop) {
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#8d5b42');
    grad.addColorStop(0.5, '#6a402b');
    grad.addColorStop(1, '#4c2b1b');
    roundRectPath(ctx, x, y, w, h, 9);
    ctx.fillStyle = grad;
    ctx.fill();

    // Faixa de pelúcia creme na borda
    const trimY = isTop ? y + h - 8 : y + 2;
    roundRectPath(ctx, x + 4, trimY, w - 8, 6, 3);
    ctx.fillStyle = '#ffe5b8';
    ctx.fill();

    // Contorno
    roundRectPath(ctx, x, y, w, h, 9);
    ctx.strokeStyle = '#381e12';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Orelhinhas sutis decorativas na plataforma
    const earBaseY = isTop ? y + 1 : y + h - 1;
    const earDir = isTop ? -1 : 1;
    ctx.fillStyle = '#6a402b';
    ctx.strokeStyle = '#381e12';
    ctx.lineWidth = 2;
    [x + 14, x + w - 14].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 6, earBaseY);
      ctx.lineTo(ex, earBaseY + earDir * 8);
      ctx.lineTo(ex + 6, earBaseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  // Coletável: Tubinho de Churu
  function drawChuru(ctx, item, time) {
    const flavor = CHURU_FLAVORS[item.flavor] || CHURU_FLAVORS.frango;
    const bob = Math.sin(time * 4.5 + item.phase) * 5;
    const cx = item.x;
    const cy = item.y + bob;
    const tilt = -0.34 + Math.sin(time * 3 + item.phase) * 0.08;

    ctx.save();
    ctx.translate(cx, cy);

    // Aura brilhante atrás do Churu
    const auraR = item.flavor === 'dourado' ? 30 : 24;
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR);
    aura.addColorStop(0, flavor.glow);
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(tilt);

    const pw = 18;
    const ph = 42;

    // Creme delicioso saindo pelo topo aberto!
    ctx.fillStyle = '#fff0cc';
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -ph / 2 + 1);
    ctx.quadraticCurveTo(-5, -ph / 2 - 9, 1, -ph / 2 - 11);
    ctx.quadraticCurveTo(6, -ph / 2 - 10, 4, -ph / 2 - 5);
    ctx.quadraticCurveTo(6, -ph / 2 - 2, 4, -ph / 2 + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Corpo do sachê de Churu
    const bodyGrad = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0);
    bodyGrad.addColorStop(0, flavor.bodyTop);
    bodyGrad.addColorStop(0.6, flavor.bodyBot);
    bodyGrad.addColorStop(1, flavor.bodyTop);

    roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 4);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Faixa creme central do rótulo
    ctx.fillStyle = flavor.stripe;
    ctx.fillRect(-pw / 2 + 1.5, -10, pw - 3, 21);

    // Base selada frisada
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-pw / 2, ph / 2 - 5, pw, 5);

    // Contorno do tubinho
    roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 4);
    ctx.strokeStyle = '#4a2415';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Texto "CHURU" vertical ou compacto super legível
    ctx.save();
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = flavor.text;
    ctx.font = '900 7.5px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CHURU', 0, 0.5);
    ctx.restore();

    // Brilho especular
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(-pw / 2 + 2.5, -ph / 2 + 3, 3, ph - 9);

    ctx.restore();

    // Estrelinhas cintilantes ao redor
    const starCount = item.flavor === 'dourado' ? 3 : 2;
    for (let i = 0; i < starCount; i++) {
      const a = time * 2.4 + item.phase + i * ((Math.PI * 2) / starCount);
      const sx = cx + Math.cos(a) * 21;
      const sy = cy + Math.sin(a) * 17;
      drawSparkle(ctx, sx, sy, item.flavor === 'dourado' ? 5 : 3.6, '#fff8c9');
    }
  }

  function drawSparkle(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
    ctx.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
    ctx.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
    ctx.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Adesivo de borboletinha verde-dourada (marca registrada das fotos da Cacau!)
  function drawButterflySticker(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Asas amarelas-douradas com brilho verde esmeralda no centro
    ctx.fillStyle = '#ffe156';
    ctx.strokeStyle = '#6d5c00';
    ctx.lineWidth = 0.9;

    // Asa esquerda
    ctx.beginPath();
    ctx.ellipse(-4.2, -1.8, 4.2, 3, -0.45, 0, Math.PI * 2);
    ctx.ellipse(-3.4, 2.4, 3, 2.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Asa direita
    ctx.beginPath();
    ctx.ellipse(4.2, -1.8, 4.2, 3, 0.45, 0, Math.PI * 2);
    ctx.ellipse(3.4, 2.4, 3, 2.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Geminha verde brilhante no centro
    ctx.fillStyle = '#2ed573';
    ctx.beginPath();
    ctx.arc(0, 0.4, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8ffe7';
    ctx.beginPath();
    ctx.arc(-0.7, -0.3, 0.85, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Asinha animada fofa
  function drawWing(ctx, x, y, flapAngle, isFairy, isBack) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(flapAngle);

    if (isFairy) {
      const grad = ctx.createLinearGradient(-12, -14, 10, 8);
      grad.addColorStop(0, isBack ? 'rgba(182, 248, 206, 0.85)' : 'rgba(218, 255, 224, 0.94)');
      grad.addColorStop(1, isBack ? 'rgba(255, 224, 114, 0.82)' : 'rgba(255, 236, 148, 0.95)');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#5c6b32';
      ctx.lineWidth = 1.8;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-10, -20, -24, -14, -18, -2);
      ctx.bezierCurveTo(-24, 4, -14, 12, 0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = isBack ? '#f2d9b1' : '#fff5df';
      ctx.strokeStyle = '#5b3924';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.bezierCurveTo(-7, -18, -24, -15, -20, -2);
      ctx.bezierCurveTo(-22, 5, -12, 10, 0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Detalhe de peninhas
      ctx.strokeStyle = 'rgba(164, 118, 76, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-14, -5);
      ctx.moveTo(-4, 2);
      ctx.lineTo(-13, 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Rabão super fofinho estilo escova-de-garrafa da Cacau!
  function drawFluffyTail(ctx, time, velocityY, scale = 1) {
    const wag = Math.sin(time * 9.5) * 0.18 + Math.max(-0.25, Math.min(0.25, -velocityY * 0.0005));
    ctx.save();
    ctx.translate(-18 * scale, 2 * scale);
    ctx.rotate(wag);
    ctx.scale(scale, scale);

    // Camada externa esfumaçada (pelo comprido cinza-amarronzado)
    const puffs = [
      { x: -7, y: 0, r: 10, c: '#4c3a32' },
      { x: -15, y: -4, r: 12.5, c: '#5d4d46' },
      { x: -23, y: -9, r: 13.5, c: '#75665e' },
      { x: -30, y: -12, r: 11.5, c: '#5a4a43' },
      { x: -20, y: -14, r: 9.5, c: '#a87d52' } // toque caramelo!
    ];
    puffs.forEach((p) => {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Miolo chocolate escuro
    ctx.fillStyle = '#33221b';
    ctx.beginPath();
    ctx.ellipse(-15, -5, 13, 6.5, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Contorno suave fofinho na ponta
    ctx.strokeStyle = '#2a1a14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-30, -12, 11.5, Math.PI * 0.65, Math.PI * 1.75);
    ctx.stroke();

    ctx.restore();
  }

  // Personagem principal: CACAU!
  function drawCacau(ctx, opts) {
    const {
      x,
      y,
      rotation = 0,
      scale = 1,
      skin = 'ilustrada',
      time = 0,
      flapTimer = 0,
      velocityY = 0,
      happyTimer = 0,
      hurt = false,
      feverActive = false,
      hasShield = false,
      invulnTimer = 0,
      photos = {}
    } = opts;

    ctx.save();
    ctx.translate(x, y);

    // Piscar suave quando em invulnerabilidade pós-escudo
    if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Aura dourada da Febre do Churu
    if (feverActive) {
      const pulse = 1 + Math.sin(time * 14) * 0.08;
      const glow = ctx.createRadialGradient(0, 0, 12 * scale, 0, 0, 44 * scale * pulse);
      glow.addColorStop(0, 'rgba(255, 224, 102, 0.62)');
      glow.addColorStop(0.6, 'rgba(255, 152, 67, 0.28)');
      glow.addColorStop(1, 'rgba(255, 152, 67, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 44 * scale * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Escudo de Pelinho ativo!
    if (hasShield) {
      ctx.save();
      const sr = 35 * scale + Math.sin(time * 8) * 1.6;
      ctx.strokeStyle = 'rgba(255, 232, 130, 0.92)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -time * 28;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 240, 168, 0.14)';
      ctx.fill();
      ctx.restore();
    }

    // Squash & stretch sutil ao bater as asas
    const stretch = flapTimer > 0 ? 1 + flapTimer * 0.14 : 1;
    ctx.rotate(rotation);
    ctx.scale(scale * (2 - stretch * 0.95), scale * stretch);

    const wingBeat = flapTimer > 0
      ? -0.75 + (1 - flapTimer) * 1.35
      : Math.sin(time * 11) * 0.35;
    const isFairy = skin === 'borboletinha' || skin === 'foto_borboleta';

    // Skins de FOTO REAL da Cacau
    if (skin === 'foto' || skin === 'foto_borboleta') {
      drawFluffyTail(ctx, time, velocityY, 1.0);
      drawWing(ctx, -14, -10, wingBeat - 0.18, isFairy, true);
      drawWing(ctx, -15, 2, wingBeat + 0.18, isFairy, false);

      const img = skin === 'foto_borboleta' ? photos.butterfly : photos.classic;
      const r = 26;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -r, -r, r * 2, r * 2);
      } else {
        // Fallback caso a imagem ainda esteja carregando
        ctx.fillStyle = '#3c251c';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (happyTimer > 0) {
        drawSparkle(ctx, 24, -18, 6, '#ffe066');
        drawSparkle(ctx, -20, -20, 4.5, '#ff8fa3');
      }

      ctx.restore();
      return;
    }

    // SKINS ILUSTRADAS AUTORAIS DA CACAU (Clássica e Borboletinha)
    // 1. Rabão gigante fofinho atrás
    drawFluffyTail(ctx, time, velocityY, 1.0);

    // 2. Asinha de trás
    drawWing(ctx, -2, -12, wingBeat - 0.18, isFairy, true);

    // 3. Corpinho super peludo (chocolate escuro + juba cinza-esfumaçada + manchas caramelo)
    // Juba esfumaçada externa
    const ruffPuffs = [
      { x: -12, y: 7, r: 12, c: '#7a6c64' },
      { x: -2, y: 12, r: 12.5, c: '#8f8178' },
      { x: 10, y: 11, r: 11.5, c: '#b88b5a' }, // manchinha caramelo no peito!
      { x: -15, y: -2, r: 11, c: '#5c4c44' },
      { x: -5, y: -11, r: 11.5, c: '#48352c' },
      { x: 16, y: 4, r: 10, c: '#867870' }
    ];
    ruffPuffs.forEach((p) => {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Corpo central chocolate
    ctx.fillStyle = '#3b2820';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 18, 15, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Mancha dourada/caramelo nas costas (igual foto 1 e 5)
    ctx.fillStyle = 'rgba(196, 137, 74, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-8, -3, 8, 5, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Patinhas pretinhas fofas recolhidas embaixo
    ctx.fillStyle = '#1f1410';
    ctx.strokeStyle = '#120b09';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-6, 17, 5.5, 3.8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(9, 16, 5.5, 3.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Orelhinhas pontudas de persa
    // Orelha esquerda (traseira)
    ctx.fillStyle = '#251712';
    ctx.strokeStyle = '#160d0a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3, -12);
    ctx.lineTo(-4, -25);
    ctx.lineTo(7, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5e4b45';
    ctx.beginPath();
    ctx.moveTo(-1, -14);
    ctx.lineTo(-2, -21);
    ctx.lineTo(4, -16);
    ctx.closePath();
    ctx.fill();

    // Orelha direita (dianteira)
    ctx.fillStyle = '#251712';
    ctx.beginPath();
    ctx.moveTo(10, -15);
    ctx.lineTo(18, -26);
    ctx.lineTo(21, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5e4b45';
    ctx.beginPath();
    ctx.moveTo(13, -15);
    ctx.lineTo(17, -22);
    ctx.lineTo(19, -14);
    ctx.closePath();
    ctx.fill();

    // 5. Cabeça redondinha peluda de persa (chocolate escuro com bochechas fofas)
    ctx.fillStyle = '#2c1c16';
    ctx.beginPath();
    ctx.ellipse(8, -2, 16.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bochechinhas fofas esfumaçadas/caramelo
    ctx.fillStyle = '#7b6b63';
    ctx.beginPath();
    ctx.arc(-4, 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b48758';
    ctx.beginPath();
    ctx.arc(15, 7, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Máscara escura no rostinho achatado
    ctx.fillStyle = '#231510';
    ctx.beginPath();
    ctx.ellipse(10, -2, 13.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 6. OLHÕES ÂMBAR/LARANJA SUPER EXPRESSIVOS DA CACAU!
    const isBlinking = !hurt && happyTimer <= 0 && (Math.sin(time * 1.45) > 0.982);
    const eyeScale = (happyTimer > 0 || feverActive) ? 1.09 : 1.0;

    drawAmberEye(ctx, 4.5, -3.5, 5.2 * eyeScale, isBlinking, hurt, happyTimer > 0 || feverActive);
    drawAmberEye(ctx, 17.5, -3.2, 5.0 * eyeScale, isBlinking, hurt, happyTimer > 0 || feverActive);

    // 7. Narizinho preto achatado + boquinha de persa
    ctx.fillStyle = '#0e0807';
    ctx.beginPath();
    ctx.ellipse(11.3, 1.2, 2.5, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Manchinha caramelo em volta do focinho (igual foto 2!)
    ctx.fillStyle = 'rgba(205, 152, 92, 0.55)';
    ctx.beginPath();
    ctx.arc(14.5, 3.8, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#c9a684';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    if (happyTimer > 0) {
      // Sorrisinho feliz ":3" lambendo Churu!
      ctx.beginPath();
      ctx.arc(9.2, 3.8, 2.2, 0, Math.PI);
      ctx.arc(13.4, 3.8, 2.2, 0, Math.PI);
      ctx.stroke();
      // Linguinha rosa fofa!
      ctx.fillStyle = '#ff7b9c';
      ctx.beginPath();
      ctx.ellipse(11.3, 6.2, 2.2, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Boquinha persa clássica fofinha-embirradinha
      ctx.beginPath();
      ctx.moveTo(11.3, 2.8);
      ctx.lineTo(11.3, 4.3);
      ctx.moveTo(11.3, 4.3);
      ctx.quadraticCurveTo(9, 5.6, 7.6, 4.8);
      ctx.moveTo(11.3, 4.3);
      ctx.quadraticCurveTo(13.6, 5.6, 15, 4.8);
      ctx.stroke();
    }

    // 8. BIGODINHOS BRANCOS ENCARACOLADOS ICÔNICOS DA CACAU!
    const wBounce = Math.max(-2.5, Math.min(2.5, -velocityY * 0.005));
    ctx.strokeStyle = 'rgba(255, 252, 246, 0.92)';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';

    // Bigodes lado esquerdo (encaracolando para fora e para cima)
    ctx.beginPath();
    ctx.moveTo(4, 3);
    ctx.quadraticCurveTo(-5, 2 + wBounce, -10, -4 + wBounce);
    ctx.moveTo(4, 4.5);
    ctx.quadraticCurveTo(-6, 6 + wBounce, -12, 5 + wBounce);
    ctx.moveTo(3, -8);
    ctx.quadraticCurveTo(-3, -13, -6, -9); // sobrancelha encaracolada!
    // Bigodes lado direito
    ctx.moveTo(17, 3);
    ctx.quadraticCurveTo(25, 1 + wBounce, 28, -5 + wBounce);
    ctx.moveTo(17, 4.8);
    ctx.quadraticCurveTo(25, 6 + wBounce, 29, 3 + wBounce);
    ctx.moveTo(18, -8);
    ctx.quadraticCurveTo(23, -13, 25, -9);
    ctx.stroke();

    // 9. Adesivos de borboletinha na skin Borboletinha!
    if (skin === 'borboletinha') {
      drawButterflySticker(ctx, 13.5, -12.5, 0.92);
      drawButterflySticker(ctx, 11.2, -1.3, 0.56);
    }

    // 10. Asinha da frente batendo
    drawWing(ctx, -6, 2, wingBeat + 0.22, isFairy, false);

    // Brilhos felizes quando come Churu
    if (happyTimer > 0) {
      drawSparkle(ctx, 24, -15, 5.5, '#ffe066');
      drawSparkle(ctx, -16, -18, 4.2, '#ff8fa3');
    }

    ctx.restore();
  }

  function drawAmberEye(ctx, ex, ey, r, isBlinking, hurt, excited) {
    ctx.save();
    ctx.translate(ex, ey);

    if (hurt) {
      // Olhinhos de "ai!" (><)
      ctx.strokeStyle = '#ffcb47';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.55);
      ctx.lineTo(r * 0.5, 0);
      ctx.lineTo(-r * 0.7, r * 0.55);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (isBlinking) {
      ctx.strokeStyle = '#d98a1f';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, 0.5);
      ctx.quadraticCurveTo(0, 2.5, r * 0.8, 0.5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Contorno escuro do olho
    ctx.fillStyle = '#120a07';
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Íris âmbar dourado vibrante (idêntico às fotos da Cacau!)
    const irisGrad = ctx.createRadialGradient(-1, -1.2, 1, 0, 0, r);
    irisGrad.addColorStop(0, '#ffe173');
    irisGrad.addColorStop(0.62, '#f5a623');
    irisGrad.addColorStop(1, '#c96810');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Pupila (dilatada e fofa quando feliz/com Churu!)
    ctx.fillStyle = '#130b08';
    ctx.beginPath();
    if (excited) {
      ctx.arc(0.3, 0, r * 0.55, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0.3, 0, r * 0.34, r * 0.68, 0, 0, Math.PI * 2);
    }
    ctx.fill();

    // Brilhos especulares fofos
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.32, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.28, r * 0.3, r * 0.13, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // HUD desenhado dentro do Canvas durante a partida
  function drawInGameHUD(ctx, w, state) {
    const {
      score,
      churuMeter,
      feverThreshold,
      feverTimer,
      feverDuration,
      hasShield,
      mode,
      time
    } = state;

    // Pontuação central grande
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '700 52px Fredoka, Nunito, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#3b2114';
    ctx.strokeText(String(score), w / 2, 18);
    ctx.fillStyle = feverTimer > 0 ? '#ffe156' : '#fffdf7';
    ctx.fillText(String(score), w / 2, 18);

    if (feverTimer > 0) {
      ctx.font = '800 14px Nunito, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#5a240c';
      ctx.strokeText('✨ PONTOS 2x ✨', w / 2, 74);
      ctx.fillStyle = '#ffe57f';
      ctx.fillText('✨ PONTOS 2x ✨', w / 2, 74);
    }
    ctx.restore();

    // Barra de Churu no canto superior esquerdo
    ctx.save();
    const bx = 18;
    const by = 18;
    const bw = 210;
    const bh = 38;

    roundRectPath(ctx, bx, by, bw, bh, 19);
    ctx.fillStyle = 'rgba(44, 24, 15, 0.72)';
    ctx.fill();
    ctx.strokeStyle = feverTimer > 0 ? '#ffe066' : 'rgba(255, 214, 102, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const innerX = bx + 12;
    const innerY = by + 20;
    const innerW = bw - 24;
    const innerH = 10;

    // Trilha da barra
    roundRectPath(ctx, innerX, innerY, innerW, innerH, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();

    // Preenchimento
    const ratio = feverTimer > 0
      ? Math.max(0, feverTimer / feverDuration)
      : Math.min(1, churuMeter / feverThreshold);

    if (ratio > 0) {
      const fillGrad = ctx.createLinearGradient(innerX, 0, innerX + innerW, 0);
      if (feverTimer > 0) {
        fillGrad.addColorStop(0, '#ffe45e');
        fillGrad.addColorStop(0.5, '#ff8e3c');
        fillGrad.addColorStop(1, '#ff5983');
      } else {
        fillGrad.addColorStop(0, '#ff9f43');
        fillGrad.addColorStop(1, '#ff5e57');
      }
      roundRectPath(ctx, innerX, innerY, Math.max(10, innerW * ratio), innerH, 5);
      ctx.fillStyle = fillGrad;
      ctx.fill();
    }

    // Texto da barra
    ctx.font = '800 11.5px Nunito, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff9eb';
    if (feverTimer > 0) {
      ctx.fillText(hasShield ? '🔥 FEBRE DO CHURU + ESCUDO!' : '🔥 FEBRE DO CHURU! 2x', innerX, by + 11);
    } else {
      ctx.fillText(`🧡 Churus p/ Febre: ${churuMeter}/${feverThreshold}`, innerX, by + 11);
    }
    ctx.restore();

    // Aviso de "Prepare-se" antes do primeiro pulo
    if (mode === 'READY') {
      const bob = Math.sin(time * 5) * 4;
      ctx.save();
      const pw = 370;
      const ph = 54;
      const px = (w - pw) / 2;
      const py = 368 + bob;

      roundRectPath(ctx, px, py, pw, ph, 18);
      ctx.fillStyle = 'rgba(255, 250, 240, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#f5a623';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#3a2013';
      ctx.font = '700 18px Fredoka, Nunito, sans-serif';
      ctx.fillText('🐾 Aperte ESPAÇO ou CLIQUE para voar!', w / 2, py + ph / 2);
      ctx.restore();
    }
  }

  window.CacauArt = {
    CHURU_FLAVORS,
    drawBackground,
    drawGround,
    drawScratchingPost,
    drawChuru,
    drawCacau,
    drawSparkle,
    drawInGameHUD
  };
})();
