import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const src = new URL("./", import.meta.url).pathname;
function files(dir) {
  return readdirSync(dir, {withFileTypes:true}).flatMap(e =>
    e.isDirectory() ? files(join(dir,e.name)) : [join(dir,e.name)]);
}
test("styles: only Tailwind imports, shadcn base, and semantic theme tokens", () => {
  const css = files(src).filter(p => /\.(css|scss|sass|less|styl)$/.test(p));
  assert.deepEqual(css.map(p => p.slice(src.length)).sort(), ["style.css","tokens.css"]);
  const compact = s => s.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\s+/g," ").trim();
  assert.equal(compact(readFileSync(join(src,"style.css"),"utf8")),
    '@import "tailwindcss"; @import "./tokens.css"; @layer base { * { @apply border-border outline-ring/50; } body { @apply bg-background text-foreground; } }');
  const tokens = compact(readFileSync(join(src,"tokens.css"),"utf8"));
  const blocks = [...tokens.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  assert.deepEqual(blocks.map(m=>m[1].trim()),["@custom-variant dark (&:is(.dark *)); @theme inline",":root",".dark"]);
  for(const [, , body] of blocks) {
    for(const decl of body.split(";").map(s=>s.trim()).filter(Boolean)) {
      assert.match(decl,/^--(?:color-|radius-)?(?:background|foreground|card(?:-foreground)?|popover(?:-foreground)?|primary(?:-foreground)?|secondary(?:-foreground)?|muted(?:-foreground)?|accent(?:-foreground)?|destructive|border|input|ring|radius|sm|md|lg|xl):/);
    }
  }
  for(const path of files(src).filter(p=>/\.(jsx|tsx)$/.test(p))) {
    assert.doesNotMatch(readFileSync(path,"utf8"),/\bstyle\s*=\s*\{|<style\b|\bstyled\s*\(/,path);
  }
  assert.doesNotMatch(readFileSync(new URL("../index.html", import.meta.url),"utf8"),/\bstyle\s*=/);
});
