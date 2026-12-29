// Native component renderer adapted from the published Netzone HTML5 client.
// Runtime assets are local; actions are supplied by our existing game client.
const M=url=>url,K=css=>css,Qi=e=>`${Number(e)||0}px`,qe=e=>e&&typeof e==='object'?undefined:e,gn=(tag,classes)=>Object.assign(document.createElement(tag),{className:classes});
export class M824NativeUI {
        constructor(e, t, i = () => {}, options = {}) {
            Object.assign(this, {
                host: e,
                catalog: t,
                onAction: i, fixedLayout: !!options.fixed, controlSkins: options.controlSkins || {}
            }), this.nodes = new Map, this.unsupported = new Map, this.images = new Map, this.logicalImages = new Set(t.logicalImages || []), this.channel = 2, this.chat = [], this.state = null;
            for (let [a, s] of Object.entries(t.bitmaps)) this.images.set(a, s);
            this.root = this.component(options.component || "Game360MainFrame"), e.replaceChildren(this.root), this.root.style.inset = "0", this.root.style.width = "100%", this.root.style.height = "100%", this.resizeObserver = new ResizeObserver(() => this.layout()), this.resizeObserver.observe(e), this.layout()
        }
        image(e) {
            if (typeof e == "string" && /\.(png|jpe?g|webp)$/i.test(e)) {
                let i = e.replace(/^rez\//i, "").toLowerCase(),
                    a = {
                        "title_setroompassword_t.png": "button_title_roompassword_t.png",
                        "word_pleaseinputroompassword_t.png": "word_inputroompassword_t.png"
                    };
                if (!this.logicalImages.has(i)) {
                    let s = i.split("/").at(-1),
                        n = a[s];
                    n && (i = i.slice(0, -s.length) + n)
                }
                return this.logicalImages.has(i) ? {
                    url: this.catalog.logicalImagePaths[i].url
                } : (this.unsupported.set(e, "Original image not in published Dark assets"), null)
            }
            let t = e?.as3?.replace(/^this\./, "");
            return this.images.get(t) || null
        }
        translate(e) {
            let t = String(e);
            return this.catalog.nativeTextVi?.[t] ?? t
        }
        component(e, t = {}, i = {}, a = []) {
            e = this.catalog.aliases?.[e] || e;
            let s = this.catalog.components[e];
            if (!s || a.includes(e)) return this.node({
                type: e,
                properties: t,
                styles: i,
                children: []
            }, a, !0);
            let n = structuredClone(s.tree),
                r = this.node({
                    ...n,
                    properties: {
                        ...s.defaults,
                        ...n.properties,
                        ...t
                    },
                    styles: {
                        ...s.tree.styles,
                        ...i
                    }
                }, [...a, e], !0);
            return r.dataset.component = s.className || e.split(".").at(-1), r.dataset.nativeClass = e, /^Box[1-4]$/.test(s.className) && r._native.description.properties.currentState && this.applyState(r, r._native.description.properties.currentState, !1), r
        }
        applyState(e, t, i = !0) {
            if (e.dataset.nativeState === t) return;
            let a = this.catalog.components[e.dataset.nativeClass],
                s = a?.states?.[t];
            if (!s) return;
            e.dataset.nativeState = t;
            let n = r => e.querySelector(`[data-native-id="${r}"]`);
            for (let r of s) {
                if (r.op === "add") {
                    let u = r.relativeTo ? n(r.relativeTo) : e,
                        h = this.node(structuredClone(r.node), e._native.stack);
                    if (!u) throw new Error("Thi\u1EBFu cha c\u1EE7a state Flex: " + r.relativeTo);
                    r.position === "firstChild" ? u.prepend(h) : r.position === "before" ? u.before(h) : r.position === "after" ? u.after(h) : u.append(h);
                    continue
                }
                let o = n(r.target);
                if (!o) continue;
                if (r.op === "remove") {
                    o.hidden = !0;
                    continue
                }
                let l = ["source", "backgroundImage", "skin", "upSkin"].includes(r.name);
                r.value && typeof r.value == "object" && (!l || !this.image(r.value)) || (r.op === "style" ? (o._native.description.styles[r.name] = r.value, this.applyTextStyle(o, r.name, r.value)) : (o._native.description.properties[r.name] = r.value, r.name === "visible" && (o.hidden = !r.value), r.name === "enabled" && (o.disabled = !r.value), r.name === "alpha" && (o.style.opacity = r.value), (r.name === "text" || r.name === "label") && (o.textContent = this.translate(r.value))), l && this.setImage(o, this.image(r.value)))
            }
            i && this.layout()
        }
        applyTextStyle(e, t, i) {
            if (!(i == null || typeof i == "object"))
                if (t === "color") e.style.color = "#" + Number(i).toString(16).padStart(6, "0");
                else if (t === "backgroundColor") {
                let a = Number(i),
                    s = e._native.description.styles?.backgroundAlpha ?? 1;
                e.style.backgroundColor = `rgba(${a>>>16&255},${a>>>8&255},${a&255},${s})`
            } else t === "fontSize" || t === "letterSpacing" ? e.style[t] = Qi(i) : ["fontWeight", "fontStyle", "textAlign", "fontFamily"].includes(t) && (e.style[t] = i)
        }
        setImage(e, t) {
            if (!t) return;
            let i = e.querySelector(":scope>img.native-decor:not([data-native-icon])");
            i || (i = gn("img", "native-decor"), i.alt = "", e.prepend(i));
            let a = e._native.description.properties;
            (a.width != null || a.percentWidth != null) && (i.style.width = "100%", i.style.height = a.maintainAspectRatio === !1 ? "100%" : "auto"), t.width && t.height && (e._native.imageSize = {
                width: t.width,
                height: t.height
            }), i.onload = () => {
                e._native.imageSize = {
                    width: i.naturalWidth,
                    height: i.naturalHeight
                }, this.layout()
            }, i.getAttribute("src") !== M(t.url) && (i.src = M(t.url))
        }
        node(e, t = [], i = !1) {
            let a = this.catalog.primitiveDefaults?.[e.type];
            a && (e = {
                ...e,
                properties: {
                    ...a,
                    ...e.properties
                }
            });
            let {
                type: s,
                id: n
            } = e, r = e.properties || {}, o = e.styles || {}, l = e.className || this.catalog.aliases?.[s] || s;
            if (!i && this.catalog.components[l]) {
                let f = this.component(l, r, o, t);
                return n && (f.dataset.nativeId = n, this.nodes.set(n, f)), f
            }
            let u = /Button|Btn|HighLightImage|CheckBox|RadioButton/.test(s),
                h = /Label|Text|HtmlPanel/.test(s),
                c = (r.selected ? this.image(o.selectedUpSkin) : null) || this.image(r.source) || this.image(o.skin) || this.image(o.upSkin) || this.image(o.backgroundImage) || this.controlSkins?.[s],
                d = u ? "button" : s === "TextArea" ? "textarea" : /Input/.test(s) ? "input" : h ? "span" : "div",
                p = gn(d, "native-node " + (u ? "native-button" : d === "input" ? "native-input" : h ? "native-text" : "native-container"));
            if (p.dataset.nativeType = s, p._native = {
                    description: e,
                    stack: t,
                    selected: !!r.selected
                }, n && (p.dataset.nativeId = n, this.nodes.set(n, p)), u && (p.type = "button", p.setAttribute("aria-label", this.translate(r.label || n || s)), p.onclick = () => this.onAction(n, p), p.onpointerenter = () => this.buttonSkin(p, "Over"), p.onpointerdown = () => this.buttonSkin(p, "Down"), p.onpointerleave = () => this.buttonSkin(p, "Up"), p.onpointerup = () => this.buttonSkin(p, "Over")), d === "input" || d === "textarea") {
                o.backgroundAlpha === 0 && (p.style.background = "transparent"), o.borderStyle === "none" && (p.style.border = "0"), p.style.outline = "none", p.autocomplete = "off", Number.isInteger(r.maxChars) && (p.maxLength = r.maxChars), p.value = qe(r.text) || "", p.disabled = r.enabled === !1, p.readOnly = r.editable === !1;
                let f = this.image(o.borderSkin);
                f && Object.assign(p.style, {
                    background: K(`transparent url("${f.url}") 0 0 / 100% 100% no-repeat`),
                    border: "0",
                    boxSizing: "border-box"
                });
                for (let b of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"]) o[b] != null && (p.style[b] = Qi(o[b]))
            }
            if (c) {
                let f = gn("img", "native-decor");
                f.src = M(c.url), f.alt = "", p.append(f), (r.width != null || r.percentWidth != null) && (f.style.width = "100%", f.style.height = r.maintainAspectRatio === !1 ? "100%" : "auto"), f.onload = () => {
                    p._native.imageSize = {
                        width: f.naturalWidth,
                        height: f.naturalHeight
                    }, this.layout()
                }
            }
            let m = this.image(r.selected ? o.selectedUpIcon : o.icon) || this.image(o.icon);
            if (u && m) {
                let f = gn("img", "native-decor");
                f.src = M(m.url), f.alt = "", Object.assign(f.style, {
                    position: "absolute",
                    width: "auto",
                    height: "auto",
                    left: "50%",
                    top: "50%",
                    transform: "translate(-50%,-50%)"
                }), f.dataset.nativeIcon = "true", f.onload = () => {
                    c || (p._native.imageSize = {
                        width: f.naturalWidth,
                        height: f.naturalHeight
                    }), this.layout()
                }, p.append(f)
            }
            let g = qe(r.text) ?? qe(r.label);
            g != null && p.append(document.createTextNode(this.translate(g))), r.visible === !1 && (p.hidden = !0), r.enabled === !1 && u && (p.disabled = !0);
            for (let [f, b] of Object.entries(o)) this.applyTextStyle(p, f, b);
            r.mouseEnabled === !1 && !e.children?.length && (p.style.pointerEvents = "none"), r.alpha != null && (p.style.opacity = r.alpha), (r.clipContent === !0 || r.clipContent !== !1 && r.horizontalScrollPolicy === "off" && r.verticalScrollPolicy === "off") && (p.style.overflow = "hidden"), (s === "VBox" || s === "HBox") && (p.style.display = "flex", p.style.flexDirection = s === "VBox" ? "column" : "row", p.style.gap = Qi(o[s === "VBox" ? "verticalGap" : "horizontalGap"] ?? 6));
            for (let f of e.children || []) p.append(this.node(f, t));
            return p
        }
        layout() {
            if(this.disposed)return;
            this.layoutFrame || (this.layoutFrame = requestAnimationFrame(() => {
                this.layoutFrame = 0, this.layoutNow()
            }))
        }
        layoutNow() {
            let e = this.host.clientWidth > 0 && this.host.clientHeight > 0,
                t = [...this.detachedRoots || []].filter(([r]) => r.isConnected && !r.closest("[hidden]"));
            if (!e && !t.length) return;
            let i = new WeakMap,
                a = (r, o) => {
                    if (!r._native || r.hidden) return 0;
                    let l = i.get(r);
                    if (l?.[o] != null) return l[o];
                    l || (l = {}, i.set(r, l));
                    let u = r._native.description,
                        h = u.properties || {},
                        c = u.styles || {},
                        d = qe(h[o]);
                    if (d != null) return l[o] = Number(d);
                    let p = r._native.imageSize?.[o];
                    if (p) return l[o] = p;
                    let m = [...r.children].filter(b => b._native && !b.hidden),
                        g = u.type === "VBox" || u.type === "HBox" || !!r._native.flowLayout,
                        f = u.type === "VBox" || r._native.flowLayout === "rows";
                    if (m.length) {
                        let b = m.map(E => a(E, o) * Math.abs(Number(E._native.description.properties?.[o === "width" ? "scaleX" : "scaleY"] ?? 1)));
                        return g && f === (o === "height") ? l[o] = b.reduce((E, y) => E + y, 0) + Number(c[u.type === "VBox" ? "verticalGap" : "horizontalGap"] ?? 6) * Math.max(0, b.length - 1) : l[o] = Math.max(0, ...m.map((E, y) => b[y] + (g ? 0 : Number(E._native.description.properties?.[o === "width" ? "x" : "y"] || 0))))
                    }
                    if (!r.textContent) return l[o] = 0;
                    if (this.textMeasure ??= document.createElement("canvas").getContext("2d"), this.textMeasure.font = `${c.fontStyle||""} ${c.fontWeight||""} ${Number(c.fontSize||12)}px ${c.fontFamily||"Tahoma,Arial,sans-serif"}`, o === "height") {
                        let b = Number.parseFloat(r.style.lineHeight) || Number(c.fontSize || 12) * 1.15,
                            E = r.style.whiteSpace === "normal" && Number(h.width) > 0,
                            y = 0;
                        for (let v of r.textContent.split(`
`)) {
                            let w = "";
                            if (y++, E)
                                for (let A of v.split(/\s+/)) {
                                    let I = w ? w + " " + A : A;
                                    w && this.textMeasure.measureText(I).width > Number(h.width) ? (y++, w = A) : w = I
                                }
                        }
                        return l[o] = b * y
                    }
                    return l[o] = Math.ceil(Math.max(...r.textContent.split(`
`).map(b => this.textMeasure.measureText(b).width)))
                },
                s = (r, o, l, u = !1) => {
                    if (!r._native) return;
                    let {
                        description: h,
                        imageSize: c
                    } = r._native, d = h.properties || {}, p = h.styles || {}, m = h.type, g = r === this.root, f = g ? o : qe(d.width) ?? c?.width ?? a(r, "width"), b = g ? l : qe(d.height) ?? c?.height ?? a(r, "height");
                    qe(d.percentWidth) != null && (f = o * d.percentWidth / 100), qe(d.percentHeight) != null && (b = l * d.percentHeight / 100);
                    let E = qe(p.left),
                        y = qe(p.right),
                        v = qe(p.top),
                        w = qe(p.bottom);
                    E != null && y != null && (f = o - Number(E) - Number(y)), v != null && w != null && (b = l - Number(v) - Number(w)), f = Number(f ?? r.scrollWidth ?? 0), b = Number(b ?? r.scrollHeight ?? 0);
                    let A = Number(qe(d.x) ?? E ?? 0),
                        I = Number(qe(d.y) ?? v ?? 0),
                        C = Number(d.scaleX ?? 1),
                        k = Number(d.scaleY ?? 1),
                        S = f * Math.abs(C),
                        B = b * Math.abs(k);
                    if (y != null && E == null && (A = o - S - Number(y) - Math.min(0, f * C)), w != null && v == null && (I = l - B - Number(w) - Math.min(0, b * k)), qe(p.horizontalCenter) != null && (A = (o - S) / 2 + Number(p.horizontalCenter) - Math.min(0, f * C)), qe(p.verticalCenter) != null && (I = (l - B) / 2 + Number(p.verticalCenter) - Math.min(0, b * k)), u && (A = 0, I = 0, r.style.flexShrink = "0"), Object.assign(r.style, {
                            left: Qi(A),
                            top: Qi(I),
                            width: Qi(f),
                            height: Qi(b),
                            position: u ? "relative" : "absolute"
                        }), d.maintainAspectRatio === !1) {
                        let F = r.querySelector(":scope>img.native-decor:not([data-native-icon])");
                        F && Object.assign(F.style, {
                            width: "100%",
                            height: "100%"
                        })
                    }
                    let D = [];
                    (d.scaleX != null || d.scaleY != null) && D.push(`scale(${d.scaleX??1},${d.scaleY??1})`), r.style.transform = D.join(" "), r.style.transformOrigin = "0 0";
                    for (let F of r.children) s(F, f, b, m === "VBox" || m === "HBox" || !!r._native.flowLayout)
                },
                n = this.fixedLayout ? 1 : e ? Math.min(1.125, this.host.clientWidth / 1e3, this.host.clientHeight / 600) : this.scale || 1;
            this.scale = n, e && s(this.root, this.host.clientWidth / n, this.host.clientHeight / n);
            for (let [r, o] of t) s(r, o.width, o.height);
            this.root.style.transform = `scale(${n})`, this.afterLayout?.()
        }
        mountDetached(e, t, i) {
            return this.detachedRoots ??= new Map, this.detachedRoots.set(e, i), t.append(e), this.layout(), () => {
                this.detachedRoots.delete(e), e.remove()
            }
        }
        dispose(){this.disposed=true;this.resizeObserver.disconnect();cancelAnimationFrame(this.layoutFrame);this.root.remove();}
        bindText(e, t) {
            let i = this.nodes.get(e);
            i && (i.textContent = String(t ?? ""))
        }
        buttonSkin(e, t = "Up") {
            if (e._native.fixedArt) return;
            let i = e._native.description,
                a = i.styles || {},
                s = e.disabled && e.dataset.pickLocked === "false";
            s && (t = "Up");
            let n = (e.disabled && !s ? this.image(a.disabledIcon) : null) || this.image(e._native.selected ? a["selected" + t + "Icon"] : a.icon) || this.image(a.icon),
                r = e.querySelector(":scope>img[data-native-icon]");
            n && r && (r.src = M(n.url));
            let o = (e._native.selected ? "selected" : "") + (e._native.selected ? t : t.toLowerCase()) + "Skin",
                l = (e.disabled && !s ? this.image(a.disabledSkin) : null) || this.image(a[o]) || this.image(a[e._native.selected ? "selectedUpSkin" : "upSkin"]) || this.image(a.skin) || this.image(i.properties?.source),
                u = e.querySelector(":scope>img");
            l && u && u.getAttribute("src") !== M(l.url) && (u.src = M(l.url))
        }
        setSelected(e, t) {
            e._native.selected = !!t, e.setAttribute("aria-pressed", String(!!t)), this.buttonSkin(e)
        }
        update(e, t) {
            this.state = e;
            let i = e.meta?.character || e.character || {},
                a = e.tanks?.find(n => n.selected) || e.tanks?.[0],
                s = this.root.querySelector('[data-component="CenterTankFrame"] [data-native-id="lblTankName"]');
            s && (Object.assign(s._native.description.properties, {
                y: 51,
                height: 28
            }), Object.assign(s.style, {
                top: "51px",
                height: "28px",
                lineHeight: "28px",
                padding: "0",
                textAlign: "center",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
            }), s.textContent = t.tanks[a?.tankId]?.name || "", s.title = s.textContent)
        }
        snapshot() {
            return {
                source: this.catalog.source,
                components: Object.keys(this.catalog.components),
                nodes: this.nodes.size,
                unsupported: [...this.unsupported],
                scale: this.scale
            }
        }
    }
