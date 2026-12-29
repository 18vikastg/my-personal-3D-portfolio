/* A 5 by 7 dot font for the phone on the repair table. Each letter is seven rows, each row one
   character: 0 to 9, then A to V, for the five dots as a number up to 31. */
const F = {
  A: "EHHVHHH", B: "UHHUHHU", C: "EHGGGHE", D: "UHHHHHU", E: "VGGUGGV", F: "VGGUGGG", G: "EHGNHHE", H: "HHHVHHH", I: "E44444E", J: "72222IC",
  K: "HIKOKIH", L: "GGGGGGV", M: "HRLLHHH", N: "HPLJHHH", O: "EHHHHHE", P: "UHHUGGG", Q: "EHHHLID", R: "UHHUKIH", S: "FGGE11U", T: "V444444",
  U: "HHHHHHE", V: "HHHHHA4", W: "HHHLLLA", X: "HHA4AHH", Y: "HHA4444", Z: "V1248GV",
  0: "EHJLPHE", 1: "4C4444E", 2: "EH1248V", 3: "V2421HE", 4: "26AIV22", 5: "VGU11HE", 6: "68GUHHE", 7: "V124888", 8: "EHHEHHE", 9: "EHHF12C",
  ".": "00000CC", ",": "0000C48", "!": "4444404", "?": "EH12404", "-": "000V000", ":": "0CC0CC0", "+": "044V440", "'": "4400000",
};
export const textWidth = (s, k = 1) => (s.length * 6 - 1) * k;
export function drawText(ctx, s, x, y, k = 1) {
  [...s.toUpperCase()].forEach((ch, i) => {
    const rows = F[ch];
    if (rows) [...rows].forEach((row, j) => {
      const bits = parseInt(row, 32);
      for (let c = 0; c < 5; c++) if (bits & (16 >> c)) ctx.fillRect(x + (i * 6 + c) * k, y + j * k, k, k);
    });
  });
}
