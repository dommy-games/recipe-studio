import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

// For neutral OKLCH (C = 0), relative luminance is L cubed. These tests
// cover the actual semantic colors shared by the canvas and recipe nodes.
const css=readFileSync(new URL("./tokens.css",import.meta.url),"utf8");
const dark=css.split(".dark {")[1];
function luminance(token) {
  const m=dark.match(new RegExp(`--${token}: oklch\\(([\\d.]+) 0 0\\);`));
  assert.ok(m,`Expected an opaque neutral token: ${token}`);
  return Number(m[1])**3;
}
function ratio(a,b) {
  const values=[luminance(a),luminance(b)].sort((a,b)=>b-a);
  return (values[0]+.05)/(values[1]+.05);
}
test("dark palette separates canvas, raised cards, boundaries and selection",()=>{
  assert.ok(luminance("card")>luminance("background"));
  // Surface distinction is a design target, not a WCAG text requirement.
  assert.ok(ratio("card","background")>=1.5);
  for(const [a,b] of [["ring","card"],["ring","background"],["primary","card"],["primary","background"],["muted-foreground","background"]]) {
    assert.ok(ratio(a,b)>=3,`${a} vs ${b}: ${ratio(a,b)}`);
  }
});
test("dark node labels and metadata meet WCAG normal-text contrast target",()=>{
  for(const [a,b] of [["foreground","background"],["card-foreground","card"],["muted-foreground","card"],["muted-foreground","accent"],["primary-foreground","primary"]]) {
    assert.ok(ratio(a,b)>=4.5,`${a} vs ${b}: ${ratio(a,b)}`);
  }
});
