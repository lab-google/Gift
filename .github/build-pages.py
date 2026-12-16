#!/usr/bin/env python3
from pathlib import Path
import shutil
import re
root=Path(__file__).resolve().parents[1]
out=root/"dist-holiday"
if out.exists(): shutil.rmtree(out)
out.mkdir()
seen=set()
for event in sorted(root.iterdir()):
    if not event.is_dir() or not re.fullmatch(r"[0-9]{4}[A-Za-z0-9_-]+",event.name) or not (event/"index.html").is_file():
        continue
    slug=event.name.lower()
    if slug in seen: raise SystemExit("Duplicate event URL: "+slug)
    seen.add(slug)
    shutil.copytree(event,out/slug,ignore=shutil.ignore_patterns("*.py","*.md","__pycache__","voice-reference","*.json"))
    for manifest in event.rglob("voice/manifest.json"):
        target=out/slug/manifest.relative_to(event)
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(manifest,target)
    print("Published event:",slug)
if not seen: raise SystemExit("No event websites found")
(out/"_redirects").write_text("/2026Christmas /2026christmas/ 301\n/2026Christmas/* /2026christmas/:splat 301\n",encoding="utf-8")
(out/"index.html").write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Holiday</title><h1>Holiday</h1>'+''.join('<p><a href="/'+s+'/">'+s+'</a></p>' for s in sorted(seen))+'</html>',encoding="utf-8")
