// Effects and sounds for the restaurant dishes (the dish files use them). New ones for dishes start with dish or food.

// effects for dishes
Object.assign(FX, {
  // wavy steam rising above a hot dish
  dishSteam(c, i, x, y, h) {
    for (let k = 0; k < 3; k++) {
      const up = (i * 2 + k * 3) % 6, bx = x + (k - 1) * 5 + Math.round((hr(k, 7) - 0.5) * 2);
      for (let d = 0; d < 6; d++) px(c, bx + Math.round(Math.sin(d * 0.8 + i * 0.7 + k * 2) * 1.5), y - h - 2 - d - up, d < 3 ? 'w' : 'l');
    }
  },
});

// sounds for dishes
Object.assign(SFX, {
  dishSizzle() { noise(1.0, { filter: 'highpass', freq: 4000, vol: 0.25 }); for (let i = 0; i < 6; i++) noise(0.03, { at: 0.1 + i * 0.15, filter: 'highpass', freq: 6000, vol: 0.3 }); },
  dishSlurp() { tone(200, 0.5, { to: 900, type: 'sine', vol: 0.18, vib: 20 }); noise(0.5, { filter: 'bandpass', freq: 1200, to: 3000, vol: 0.15 }); },
  dishCrunch() { for (let i = 0; i < 4; i++) noise(0.06, { at: i * 0.16, filter: 'highpass', freq: 2500, vol: 0.5 }); },
  dishCosmic() { for (let i = 0; i < 12; i++) tone(300 * Math.pow(1.12, i), 0.4, { at: i * 0.09, type: 'triangle', vol: 0.09, vib: 5 }); tone(110, 2.0, { at: 0.2, type: 'sine', vol: 0.3, vib: 3 }); },
});

// more sounds for dishes
Object.assign(SFX, {
  foodSizzle() { for (let i = 0; i < 14; i++) noise(0.05, { at: i * 0.06, filter: 'highpass', freq: 3500 + (i % 3) * 800, vol: 0.18 }); },
  foodSlurp() { tone(200, 0.5, { to: 900, type: 'sine', vol: 0.18, vib: 20 }); noise(0.4, { filter: 'bandpass', freq: 1200, to: 3000, vol: 0.15 }); },
});
