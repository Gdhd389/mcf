(() => {
  'use strict';

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const phase = (progress, start, end) => clamp((progress - start) / (end - start));
  const ease = (value) => value * value * (3 - 2 * value);
  const mix = (a, b, progress) => a + (b - a) * progress;

  window.createCoffeePour = (canvas) => {
    const ctx = canvas?.getContext?.('2d');
    if (!ctx) return null;

    let width = 0;
    let height = 0;
    let ratio = 1;
    let currentProgress = 0;

    function ellipse(x, y, radiusX, radiusY, color) {
      ctx.beginPath();
      ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function drawCup(x, y, size, rotation, opacity, pour) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.scale(size, size);
      ctx.globalAlpha = opacity;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(48, -20);
      ctx.bezierCurveTo(94, -39, 104, 11, 40, 30);
      ctx.strokeStyle = '#58271c';
      ctx.lineWidth = 15;
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#f4c8a1';
      ctx.stroke();

      const glaze = ctx.createLinearGradient(-53, 0, 54, 12);
      glaze.addColorStop(0, '#f5d2ae');
      glaze.addColorStop(.28, '#fff5df');
      glaze.addColorStop(.72, '#efb981');
      glaze.addColorStop(1, '#d99b69');
      ctx.beginPath();
      ctx.moveTo(-54, -29);
      ctx.bezierCurveTo(-53, 14, -44, 40, -26, 48);
      ctx.quadraticCurveTo(0, 56, 27, 48);
      ctx.bezierCurveTo(44, 40, 53, 13, 54, -29);
      ctx.closePath();
      ctx.fillStyle = glaze;
      ctx.fill();
      ctx.strokeStyle = '#58271c';
      ctx.lineWidth = 2;
      ctx.stroke();

      ellipse(0, -29, 54, 17, '#fff2d5');
      ctx.strokeStyle = '#58271c';
      ctx.stroke();
      ellipse(0, -29, 48, 12, '#4a2118');
      ellipse(-5 - pour * 10, -27, 35 + pour * 7, 7, '#753c23');

      ctx.beginPath();
      ctx.moveTo(-40, -29);
      ctx.quadraticCurveTo(-19, -18, 29, -23);
      ctx.strokeStyle = '#c48758';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-41, -12);
      ctx.quadraticCurveTo(-38, 16, -30, 27);
      ctx.strokeStyle = '#fff8e7';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.restore();
    }

    function drawPool(progress, strike, impactX) {
      const fill = phase(progress, .35, .905);
      if (fill <= 0) return;

      const base = height * (1.011 - ease(fill) * 1.065);
      const amplitude = Math.min(20, width * .032) * Math.sin(fill * Math.PI);
      const wave = (x) => base + amplitude * (
        .68 * Math.sin((x / width) * 7 - fill * 7)
        + .32 * Math.sin((x / width) * 16 + fill * 12)
      );
      const gradient = ctx.createLinearGradient(0, Math.min(height - 1, Math.max(0, base)), 0, height);
      gradient.addColorStop(0, '#663522');
      gradient.addColorStop(.13, '#4b251a');
      gradient.addColorStop(.69, '#381b15');
      gradient.addColorStop(1, '#2b1511');

      ctx.beginPath();
      ctx.moveTo(0, wave(0));
      for (let x = 8; x < width; x += 8) ctx.lineTo(x, wave(x));
      ctx.lineTo(width, wave(width));
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.lineCap = 'round';
      for (const [start, end, offset] of [[.02, .22, 5], [.3, .51, 9], [.62, .91, 5]]) {
        ctx.beginPath();
        for (let x = width * start; x <= width * end + 1; x += 3) {
          const edge = Math.sin(Math.PI * phase(x, width * start, width * end));
          const y = wave(x) + offset + 2 * edge;
          if (x === width * start) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(239, 157, 91, .65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (strike > 0 && wave(impactX) > 4) {
        const surface = Math.min(height - 1, wave(impactX) + 5);
        ctx.save();
        ctx.globalAlpha = strike;
        ellipse(impactX, surface, 15 + strike * 10, 3 + strike, '#d88b51');
        for (let index = 0; index < 8; index += 1) {
          const jump = (progress * 13 + index * .173) % 1;
          const side = index % 2 === 0 ? -1 : 1;
          const scale = Math.min(width / 380, 1.45);
          const dx = side * (8 + (12 + index * 2.4) * jump) * scale;
          const dy = -Math.sin(jump * Math.PI) * (14 + index * 4) * scale;
          ellipse(impactX + dx, surface + dy, (1 + (index % 3) * .35) * scale, 2.4 * scale, '#efac6a');
        }
        ctx.restore();
      }
    }

    function render(progress) {
      currentProgress = Number.isFinite(progress) ? clamp(progress) : 0;
      if (!width || !height) return;

      const p = currentProgress;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (p === 0) return;
      if (p === 1) {
        ctx.fillStyle = '#2b1511';
        ctx.fillRect(0, 0, width, height);
        return;
      }

      const entry = ease(phase(p, .012, .25));
      const tilt = ease(phase(p, .09, .34));
      const exit = ease(phase(p, .73, .98));
      const cover = ease(phase(p, .89, 1));
      const strike = ease(phase(p, .31, .42)) * (1 - ease(phase(p, .73, .88)));
      const size = clamp(Math.min(width * .00315, height * .00272), .65, 2.72);
      const cupX = mix(width + 99 * size, width * .69, entry) + 105 * exit * size;
      const cupY = mix(-69 * size, height * .21, entry) - 123 * exit * size;
      const angle = mix(-.17, -.98, tilt) + exit * .64;
      const lipX = cupX + (-51 * Math.cos(angle) + 30 * Math.sin(angle)) * size;
      const lipY = cupY + (-51 * Math.sin(angle) - 30 * Math.cos(angle)) * size;
      const landingX = clamp(lipX - width * .06, width * .11, width * .9);
      const fill = phase(p, .35, .905);
      const landingY = Math.min(height + 1, height * (1.011 - ease(fill) * 1.065));

      drawPool(p, strike, landingX);

      const release = ease(phase(p, .2, .3));
      const flow = release * (1 - ease(phase(p, .76, .91)));
      const reach = ease(phase(p, .215, .34));
      const streamEndY = mix(lipY, landingY + 2, reach);

      if (flow > 0 && streamEndY > lipY) {
        const sway = Math.sin(p * 75) * Math.min(width * .018, 10);
        const streamEndX = mix(lipX, landingX, reach);
        ctx.beginPath();
        ctx.moveTo(lipX, lipY);
        ctx.bezierCurveTo(lipX - 15 * size, lipY + (streamEndY - lipY) * .18,
          streamEndX + sway, mix(lipY, streamEndY, .66), streamEndX, streamEndY);
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#592a1b';
        ctx.lineWidth = (3 + 3.8 * flow) * size;
        ctx.stroke();
        ctx.strokeStyle = '#da975a';
        ctx.lineWidth = (1 + .9 * flow) * size;
        ctx.stroke();
      }

      if (entry > 0 && exit < 1) drawCup(cupX, cupY, size, angle, 1 - exit, flow);

      if (cover > 0) {
        ctx.save();
        ctx.globalAlpha = cover;
        ctx.fillStyle = '#2b1511';
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }

    function resize(nextWidth, nextHeight) {
      width = Math.max(0, Number.isFinite(nextWidth) ? nextWidth : 0);
      height = Math.max(0, Number.isFinite(nextHeight) ? nextHeight : 0);
      ratio = clamp(window.devicePixelRatio || 1, 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      render(currentProgress);
    }

    const bounds = canvas.getBoundingClientRect();
    resize(bounds.width, bounds.height);
    return { render, resize };
  };
})();
