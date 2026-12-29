#!/usr/bin/env python3
"""Derive the original Bang Bang Dark Shop native catalog from the published ui.json.

The input is the unchanged public descriptor file (see
reports/bangbang-team/m871/dark-ui-source/MANIFEST.md).  Nothing here is drawn,
positioned or coloured by hand: components, node ids, geometry, states, skins
and bitmap hashes are copied from the original descriptor set.  Image bytes are
taken from the client's own plain asset container (embedded slices) or from the
single public package URL the container names for an entry.

Usage (downloaded inputs are data only; run with -I):
  python -I -X utf8 tools/m871_shop_native_catalog.py --ui <ui.json> \
      --index <assets.bin> --packages <dir with /p/*.bin files> \
      --panels <m84_panels_catalog.json> --assets <out asset dir> \
      --out <catalog.json> [--probe]
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import struct
import sys
from pathlib import Path

DEFAULT_ROOTS = ["mxml.main.shop.ItemBuyAskFrame"]
IMAGE_EXT = (".png", ".jpg", ".jpeg", ".webp")
CONTAINER_MAGIC = 0x31504242  # little-endian integer encoding of the client's BBP1 bytes


def fnv1a(path):
    """The client's index lookup: FNV-1a over the lowercased pathname."""
    value = 2166136261
    for char in path.lower():
        value = ((value ^ ord(char)) * 16777619) & 0xFFFFFFFF
    return value


class Container:
    def __init__(self, path):
        data = Path(path).read_bytes()
        magic, count = struct.unpack_from("<II", data, 0)
        if magic != CONTAINER_MAGIC:
            raise SystemExit(f"unsupported container magic {magic}; stop")
        self.data = data
        self.base = 8 + count * 20
        self.entries = {}
        for index in range(count):
            start = 8 + index * 20
            (key,) = struct.unpack_from("<I", data, start)
            name = data[start + 4:start + 20]
            first, second = struct.unpack_from("<II", name, 0)
            if first == 0 and second == 0:
                offset, length = struct.unpack_from("<II", name, 8)
                self.entries[key] = ("embedded", offset, length)
            else:
                self.entries[key] = ("package", name.hex())

    def locate(self, pathname):
        return self.entries.get(fnv1a(pathname))

    def blob(self, entry):
        kind = entry[0]
        if kind == "embedded":
            _, offset, length = entry
            blob = self.data[self.base + offset:self.base + offset + length]
            # The public index stores an alignment NUL immediately before some
            # PNG payloads. It is outside the PNG signature and file digest.
            if blob.startswith(b"\x00\x89PNG\r\n\x1a\n"):
                return blob[1:]
            return blob
        return None


def png_size(blob):
    if blob[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack_from(">II", blob, 16)


def references(node, aliases, components, found_components, found_images, found_text):
    kind = node.get("type", "")
    target = node.get("className") or aliases.get(kind) or (kind if kind in components else None)
    if target in components:
        found_components.add(target)
        return
    for source in (node.get("properties") or {}, node.get("styles") or {}):
        for value in source.values():
            if isinstance(value, str):
                if value.lower().endswith(IMAGE_EXT):
                    found_images.add(("path", value))
                elif value.startswith("_embed_"):
                    found_images.add(("key", value))
            elif isinstance(value, dict) and isinstance(value.get("as3"), str):
                found_images.add(("key", value["as3"].replace("this.", "", 1)))
    for field in ("text", "label"):
        value = (node.get("properties") or {}).get(field)
        if isinstance(value, str) and value:
            found_text.add(value)
    for child in node.get("children") or []:
        references(child, aliases, components, found_components, found_images, found_text)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ui", required=True)
    parser.add_argument("--index", required=True)
    parser.add_argument("--packages")
    parser.add_argument("--panels")
    parser.add_argument("--assets", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--probe", action="store_true")
    parser.add_argument("--roots", nargs="+", default=DEFAULT_ROOTS)
    parser.add_argument("--asset-prefix", default="assets_m872")
    args = parser.parse_args()

    ui = json.loads(Path(args.ui).read_text(encoding="utf-8"))
    components_all, aliases = ui.get("components", {}), ui.get("aliases", {})
    bitmaps_all = ui.get("bitmaps", {})
    pending, selected = list(args.roots), {}
    while pending:
        key = pending.pop()
        if key in selected or key not in components_all:
            continue
        selected[key] = components_all[key]
    images, texts = set(), set()
    for key, component in selected.items():
        for node in [component.get("tree")] + [op.get("node") for state in (component.get("states") or {}).values() for op in state if op.get("node")]:
            if isinstance(node, dict):
                references(node, aliases, components_all, set(), images, texts)
    nested = set()
    for key in selected:
        component = selected[key]
        for node in [component.get("tree")] + [op.get("node") for state in (component.get("states") or {}).values() for op in state if op.get("node")]:
            if isinstance(node, dict):
                references(node, aliases, components_all, nested, images, texts)
    pending = [name for name in nested if name not in selected]
    while pending:
        key = pending.pop()
        if key in selected or key not in components_all:
            continue
        selected[key] = components_all[key]
        for node in [selected[key].get("tree")] + [op.get("node") for state in (selected[key].get("states") or {}).values() for op in state if op.get("node")]:
            if isinstance(node, dict):
                references(node, aliases, components_all, set(), images, texts)
                references(node, aliases, components_all, nested, images, texts)
        pending += [name for name in nested if name not in selected]

    container = Container(args.index)
    served = {}
    if args.panels:
        for asset in (json.loads(Path(args.panels).read_text(encoding="utf-8")).get("assets") or {}).values():
            if isinstance(asset, dict) and asset.get("sha256"):
                served.setdefault(asset["sha256"], asset.get("url"))
    out_dir = Path(args.assets)
    out_dir.mkdir(parents=True, exist_ok=True)
    bitmaps, logical, paths, missing, fetch = {}, [], {}, [], []
    for form, value in sorted(images):
        digest = url = None
        if form == "key":
            entry = bitmaps_all.get(value)
            if entry:
                bitmaps[value] = dict(entry)
                url, digest = entry.get("url"), entry.get("sha256")
        else:
            logical_name = value.replace("rez/", "", 1).lower() if value.lower().startswith("rez/") else value.lower()
            if logical_name in ui.get("logicalImages", []):
                logical.append(logical_name)
                url, digest = "/dark-assets/" + logical_name, None
        if not url:
            missing.append(value)
            continue
        blob = None
        found = container.locate(url)
        if found and found[0] == "embedded":
            direct = Path(args.packages) / f"{digest[:32]}.bin" if args.packages and digest else None
            blob = direct.read_bytes() if direct and direct.is_file() else container.blob(found)
        elif found and args.packages:
            package = Path(args.packages) / (found[1] + ".bin")
            blob = package.read_bytes() if package.is_file() else None
        elif found:
            fetch.append("https://bangbangdark.com/p/" + found[1] + ".bin")
            if form == "key":
                bitmaps[value].update({"url": None, "unresolved": "asset bytes unavailable; no runtime URL emitted", "sourceUrl": "https://bangbangdark.com/p/" + found[1] + ".bin"})
            missing.append(value + " (public package is indexed but its bytes are not locally available)")
            continue
        if blob is None:
            if found and found[0] == "package":
                missing.append(value + " (public package is indexed but its bytes are not locally available)")
                placeholder = {"url": None, "unresolved": "asset bytes unavailable; no runtime URL emitted",
                               "sourceUrl": f"https://bangbangdark.com/p/{found[1]}.bin",
                               "assetsIndexSha256": hashlib.sha256(container.data).hexdigest(),
                               "assetsIndexEntry": {"kind": "package", "packageId": found[1]}}
                if form == "key": bitmaps[value].update(placeholder)
                else: paths[logical_name] = placeholder
            elif not found:
                missing.append(value + " (not in the public container index)")
            continue
        actual = hashlib.sha256(blob).hexdigest()
        size = png_size(blob)
        if size is None:
            missing.append(f"{value} (container entry is not a PNG image; stop)")
            continue
        if digest and digest != actual:
            if found and found[0] == "embedded":
                fetch.append(f"https://bangbangdark.com/p/{digest[:32]}.bin")
            else:
                missing.append(f"{value} (sha256 {actual[:12]} differs from descriptor {str(digest)[:12]})")
            continue
        target = out_dir / (actual[:24] + ".png")
        if not target.is_file():
            target.write_bytes(blob)
        if form == "key":
            acquisition = f"https://bangbangdark.com/p/{digest[:32]}.bin"
        elif found and found[0] == "package":
            acquisition = f"https://bangbangdark.com/p/{found[1]}.bin"
        elif found and found[0] == "embedded":
            acquisition = f"https://bangbangdark.com/assets.bin#offset={found[1]}&length={found[2]}"
        else:
            acquisition = "https://bangbangdark.com" + url
        record = {"url": served.get(actual) or f"/html5/{args.asset_prefix}/{target.name}?v={actual[:16]}", "sha256": actual,
                  "bytes": len(blob), "width": size[0], "height": size[1],
                  "sourceUrl": acquisition, "sourceLogicalUrl": "https://bangbangdark.com" + url,
                  "assetsIndexSha256": hashlib.sha256(container.data).hexdigest(),
                  "assetsIndexEntry": ({"kind": found[0], "packageId": found[1]} if found and found[0] == "package"
                                        else {"kind": found[0], "offset": found[1], "length": found[2]} if found else None)}
        if form == "key":
            bitmaps[value].update(record)
        else:
            paths[logical_name] = record
    if args.probe:
        print("components:", ", ".join(sorted(selected)))
        print("images:", len(images), "| bitmaps:", len(bitmaps), "| logical:", len(paths), "| text:", len(texts))
        for form, value in sorted(images):
            entry = bitmaps.get(value) or paths.get(value.lower().replace("rez/", "", 1))
            print(" ", form, value[-58:], "->", (entry or {}).get("url"), (entry or {}).get("width"), (entry or {}).get("height"))
        print("missing:", missing)
        print("fetch:", fetch)
        return
    catalog = {
        "schemaVersion": 1,
        "source": {
            "uiSha256": hashlib.sha256(Path(args.ui).read_bytes()).hexdigest(),
            "assetsIndexSha256": hashlib.sha256(container.data).hexdigest(),
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "scope": "Original BBD Dark native UI descriptors and referenced components/assets",
            "runtimeAssetUrlVersion": "sha256-16",
        },
        "components": selected,
        "aliases": {name: key for name, key in aliases.items() if key in selected},
        "bitmaps": bitmaps,
        "logicalImages": sorted(paths),
        "logicalImagePaths": paths,
        "nativeTextVi": {key: ui.get("nativeTextVi", {}).get(key, key) for key in sorted(texts)},
        "primitiveDefaults": ui.get("primitiveDefaults", {}),
        "unresolved": missing,
        "fetchList": fetch,
    }
    Path(args.out).write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print("components", len(selected), "bitmaps", len(bitmaps), "logical", len(paths), "missing", len(missing), "fetch", len(fetch))


if __name__ == "__main__":
    sys.exit(main())
