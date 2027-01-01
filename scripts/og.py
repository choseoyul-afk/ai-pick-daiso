# 공유 그림(src/og/*.png)을 만듭니다. 사이트를 만든 뒤, 가격이나 제품이 바뀌었을 때만 다시 돌립니다.
# 사용: node scripts/og-list.mjs > og.json && python3 scripts/og.py og.json
import json, os, sys, io
from PIL import Image
from playwright.sync_api import sync_playwright
os.makedirs("src/og", exist_ok=True)
S = "<style>*{box-sizing:border-box}body{margin:0;height:630px;padding:56px 68px;background:#f4f5f7;color:#191b1f;font-family:Pretendard,'Noto Sans CJK KR',sans-serif;letter-spacing:-.03em;word-break:keep-all}h1{margin:0;font-size:%dpx;line-height:1.25;font-weight:800;letter-spacing:-.045em}.b{margin-top:34px;background:#fff;border-radius:24px;padding:12px;font-size:33px}.r{display:flex;justify-content:space-between;gap:30px;padding:20px 26px;align-items:center}.r span i{font-style:normal;color:#626771;margin-right:24px;font-size:27px}.d{background:#fff1f2;border-radius:16px}.d b,.d i{color:#d91f36!important}.r b{white-space:nowrap}p{margin:26px 0 0;font-size:31px;font-weight:700;color:#14773f}p.n{color:#626771}footer{position:absolute;left:68px;bottom:44px;font-size:25px;color:#626771}</style>"
with sync_playwright() as p:
    g = p.chromium.launch().new_page(viewport={"width": 1200, "height": 630})
    for x in json.load(open(sys.argv[1])):
        rows = "".join(f'<div class="r {r[3]}"><span><i>{r[0]}</i>{r[1]}</span><b>{r[2]}</b></div>' for r in x["rows"])
        g.set_content(S % (54 if len(x["h"]) > 22 else 64) + f'<h1>{x["h"]}</h1>' + (f'<div class="b">{rows}</div>' if rows else "") + f'<p{x.get("g","")}>{x["s"]}</p><footer>AI 추천템, 다이소에도 있을까? | 출처: GenRank.com</footer>')
        Image.open(io.BytesIO(g.screenshot())).convert("P", palette=Image.ADAPTIVE, colors=48).save(f'src/og/{x["id"]}.png', optimize=True)
