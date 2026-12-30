# M875 source follow-up: exact icons and rank-strip metadata

Read-only follow-up. No credentials were used, no full bundles/music were fetched, and no icon substitute was created.

## Fresh public source leads

The user-provided offline repository `VuongGiaKayn98/BangBang_Offline` exposes one branch, `main` at commit `c1cf0f2bec9a35ee16066c47800703027d9b80e2`; GitHub reports no tags or releases. No newer branch/release manifest lead was found.

The prior public `bangbangunit.unitglobalvn.com/game_ruffle` HTML path redirects to `/login?next=/game_ruffle`, so no unauthenticated content/asset enumeration was continued. The public CF4VN landing page has no game `rez`/fileList manifest. Its four narrowly requested target/positive-control paths returned the same invalid 66-byte 1×1 PNG, so those responses do not establish original assets. See M874 source evidence for exact URLs, hashes, and controls.

No exact icon files were fetched or committed. The three authoritative fileList mappings and local-byte absence remain as recorded in `DARK_ITEM_ICON_MAPPING_M874.md`.

## Captured rank-strip contract

`E:\ToolLo\KiemTien\bbdark-shots\client.js` SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957` contains `$p` at character offsets 1024878–1025406:

```js
function $p(e,t,i=0){let a=e.rankStrips?.[t];if(!a)return null;let s=x("span",null,"dark-bxh-medal"),n=new Image,r=(Number(t)===7?34:28)+i,o=Math.round(r*a.height/a.width);return Object.assign(s.style,{width:r+"px",height:o+"px",alignSelf:"center"}),n.style.width=r+"px",n.style.maxWidth="none",n.alt="",n.src=N(a.url),n.style.height=100*a.frames+"%",s.append(n),a.frames>1&&n.animate([{transform:"translateY(0)"},{transform:"translateY(-100%)"}],{duration:1e3*a.frames/a.fps,easing:"steps("+a.frames+",end)",iterations:1/0}),s}
```

This establishes that the runtime registry is indexed by section/type and supplies `url`, `width`, `height`, `frames`, and `fps`; multi-frame art is a vertical strip animated in steps. It is not a static `section_icon_*` bitmap contract.

At character offset 1552828, the same captured client loads `/content/rank-fx/manifest.json` as `this.rankStrips`. A normal unauthenticated GET to `https://bangbangdark.com/content/rank-fx/manifest.json` returned 404. No retry or auth attempt was made.

Captured public JSON evidence is limited to:

- `ui-json.bin`, SHA-256 `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`, with 9,422 logical image names and 8,049 size records. It contains static rank labels/row assets but no `rankStrips` manifest object or sprite-sheet records bound to the dynamic contract above.
- `dark-json.bin`, SHA-256 `c66e2e2d10840187e77a39a13daa54880bfa40fadb853a6bbbe080bc03d378fa`, with three presentation bindings and eight tables; none names a rank-strip registry.

The normal captured source binding identifies the manifest endpoint, but its current content and sprite bytes are unavailable. The UI JSON’s separate static rank art does not prove pixel or animation equivalence. Keep rank-strip art explicitly missing; do not fabricate a URL or substitute static rank icons.

## Captured level-strip binding

The same captured client loads `/content/level-fx/manifest.json` in its presentation loader. For each manifest entry `(o, l)`, it overlays `levelStrip: l` on `chrome.charLevelEffect${o}`. The manifest therefore must provide the strip metadata (including URL and the animation dimensions/frame timing consumed by the renderer). A normal unauthenticated GET to `https://bangbangdark.com/content/level-fx/manifest.json` returned 404. The captured `ui-json.bin` and `dark-json.bin` above do not include this manifest. No auth retry or bundle fetch was attempted.

The user-provided AS3 source independently confirms the original six level-effect resource bindings:

- `_decomp_selectserver/scripts/model/ResourcePath.as` returns `GlobalDef.resRoot + "/gui_summer/level/level_effectN.swf"` for N=1..6.
- `_decomp_selectserver/scripts/control/char/CharTool.as`, `getLevelEffectPath`, selects effect 1 for levels 11–15, 2 for 16–20, 3 for 21–25, 4 for 26–30, 5 for 31–35, and 6 for 36+.
- Matching local original SWFs are present under `E:/WEMAKE/BangBang/official_rez/zh_CN/gui_summer/level/level_effectN.swf`.

These bindings prove the source effect files and level bands. They do not prove that the files are already vertical sprite strips, nor supply the current browser manifest's URL/dimensions/frames/fps or a source-backed conversion recipe. No SWF was converted. UI integration must remain pending until that manifest or an exact equivalent source recipe is available; do not infer strip geometry from the native movie files.
