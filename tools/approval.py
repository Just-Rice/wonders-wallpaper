# python3 tools/approval.py <spec.json> <outdir>
# Builds an approval page for a group of seasonal scenes: <outdir>/index.html and <outdir>/img/*.jpg.
# spec: {"title": ..., "intro": ..., "scenes": [{"id", "name", "place", "lat", "stills": "<dir with <season>/<id>-<golden|noon|night>.png>",
#         "seasons": {"spring": {"changes": [...], "ref": {"img", "title", "author", "license", "url"} | null}, ...}}]}
# Sun times: the engine's own sums (sunrise/sunset at the season's middle day, summer time as on this Mac).
import json, math, os, re, subprocess, sys, datetime, time, html

spec = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out + '/img', exist_ok=True)
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/..'
MID = {'winter': 1, 'spring': 4, 'summer': 7, 'autumn': 10}
ORDER = ['spring', 'summer', 'autumn', 'winter']
COLOR = {'spring': 'var(--spring)', 'summer': 'var(--summer)', 'autumn': 'var(--autumn)', 'winter': 'var(--winter)'}
MONTHS = {'spring': 'March to May', 'summer': 'June to August', 'autumn': 'September to November', 'winter': 'December to February'}

def sun(lat, season):
    m = MID[season] + (6 if lat < 0 else 0); m = (m - 1) % 12 + 1
    d = datetime.date(2026, m, 15); doy = (d - datetime.date(2026, 1, 1)).days + 1
    dec = 23.44 * math.pi / 180 * math.sin(2 * math.pi * (284 + doy) / 365); ph = lat * math.pi / 180
    c = (math.sin(-0.833 * math.pi / 180) - math.sin(ph) * math.sin(dec)) / (math.cos(ph) * math.cos(dec))
    H0 = min(11.5, max(0.5, math.acos(max(-1, min(1, c))) * 12 / math.pi))
    dst = time.localtime(time.mktime((2026, m, 15, 12, 0, 0, 0, 0, -1))).tm_isdst
    R, S = 12 - H0, 12 + H0
    def clock(arc):
        s = R + (arc - 6) / 12 * (S - R) if 6 <= arc <= 18 else S + ((arc - 18) % 24) / 12 * (24 - (S - R))
        return (s + dst) % 24
    noon_el = 90 - abs(lat - dec * 180 / math.pi)
    return {'date': d.strftime('%-d %B'), 'rise': R + dst, 'set': S + dst, 'day': 2 * H0, 'noonEl': noon_el, 'clock': clock}

def hm(h): m = int(round(h * 60)) % 1440; return '%d:%02d' % (m // 60, m % 60)
def esc(s): return html.escape(s, quote=True)

def loop_hour(sid):
    src = open(f'{ROOT}/Scenes/{sid}/scene.js').read() if os.path.exists(f'{ROOT}/Scenes/{sid}/scene.js') else open(f'{ROOT}/Scenes/{sid}/scene.html').read()
    m = re.search(r'loopHour:\s*([0-9.]+)', src); return float(m.group(1)) if m else 17.3

sections = []
for sc in spec['scenes']:
    sid, lat, lh = sc['id'], sc['lat'], loop_hour(sc['id'])
    for se in ORDER:
        for t in ('golden', 'noon', 'night'):
            src = f"{sc['stills']}/{se}/{sid}-{t}.png"
            subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-Z', '1280', src, '--out', f"{out}/img/{sid}-{se}-{t}.jpg"], check=True, capture_output=True)
        r = sc['seasons'][se].get('ref')
        if r: subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '78', '-Z', '640', r['img'], '--out', f"{out}/img/{sid}-{se}-ref.jpg"], check=True, capture_output=True)
    cards = []
    for se in ORDER:
        s = sun(lat, se); times = {'golden': hm(s['clock'](lh)), 'noon': hm(s['clock'](12)), 'night': hm(s['clock'](22))}
        info = sc['seasons'][se]; r = info.get('ref')
        ref = (f'<figure class="ref"><img src="img/{sid}-{se}-ref.jpg" alt="{esc(r["title"])}" loading="lazy"><figcaption>“{esc(r["title"])}” by {esc(r["author"])}, '
               f'<a href="{esc(r["url"])}" target="_blank" rel="noopener">Wikimedia Commons</a>, {esc(r["license"])}</figcaption></figure>') if r else \
              '<p class="noref">From what the place is known for at this time of year (no photo used).</p>'
        cards.append(f'''<article class="card" style="--c:{COLOR[se]}">
  <header><h3>{se.capitalize()}</h3><span class="when">{MONTHS[se] if lat >= 0 else MONTHS[{'spring':'autumn','summer':'winter','autumn':'spring','winter':'summer'}[se]]}; shown on {s['date']}</span></header>
  <img class="view" data-base="img/{sid}-{se}" src="img/{sid}-{se}-golden.jpg" alt="{esc(sc['name'])} in {se}" width="1280" height="720" loading="lazy">
  <p class="time" data-golden="Golden hour, {times['golden']}" data-noon="Noon, {times['noon']}" data-night="Night, {times['night']}">Golden hour, {times['golden']}</p>
  <p class="sun">Sunrise {hm(s['rise'])}, sunset {hm(s['set'])}, {int(s['day'])} h {int(round((s['day'] % 1) * 60)):02d} min of daylight, sun {s['noonEl']:.0f}° high at noon</p>
  <ul>{''.join('<li>' + esc(c) + '</li>' for c in info['changes'])}</ul>
  {ref}
</article>''')
    sections.append(f'''<section class="scene" id="{sid}">
  <div class="shead"><h2>{esc(sc['name'])}</h2><span class="place">{esc(sc['place'])}, {abs(lat):.1f}° {'N' if lat >= 0 else 'S'}</span></div>
  <div class="grid">{''.join(cards)}</div>
</section>''')

nav = ''.join(f'<a href="#{s["id"]}">{esc(s["name"])}</a>' for s in spec['scenes'])
page = f'''<title>{esc(spec['title'])}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600&display=swap">
<style>
/* Layout: masthead and time switch, then per scene a two-by-two grid of its seasons (picture, times, changes, source). */
:root{{--bg:#f2f3f0;--panel:#fff;--fg:#1b221e;--muted:#5a655f;--line:#d8ddd6;--accent:#2f5a3c;--accent-fg:#fff;
  --spring:#6f9e37;--summer:#b8902f;--autumn:#c4672a;--winter:#6d8cae;
  --display:"Barlow Condensed","Arial Narrow",Arial,sans-serif;--body:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}}
@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{--bg:#111513;--panel:#181d1a;--fg:#e6ebe7;--muted:#9ba7a0;--line:#2b332e;--accent:#8cc49a;--accent-fg:#0f1411;
  --spring:#9cc865;--summer:#dcb757;--autumn:#e8904f;--winter:#9db6d3;color-scheme:dark}}}}
:root[data-theme="dark"]{{--bg:#111513;--panel:#181d1a;--fg:#e6ebe7;--muted:#9ba7a0;--line:#2b332e;--accent:#8cc49a;--accent-fg:#0f1411;
  --spring:#9cc865;--summer:#dcb757;--autumn:#e8904f;--winter:#9db6d3;color-scheme:dark}}
body{{background:var(--bg);color:var(--fg);font-family:var(--body);font-size:15px;line-height:1.55;
  padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:28px 56px}}
.wrap{{max-width:1180px;margin:0 auto;display:flex;flex-direction:column;gap:28px}}
h1,h2,h3{{font-family:var(--display);font-weight:700;text-transform:uppercase;letter-spacing:.01em;margin:0;line-height:1.05;text-wrap:balance}}
h1{{font-size:clamp(38px,6.5vw,62px)}}h2{{font-size:clamp(28px,4vw,40px)}}h3{{font-size:22px}}
p{{margin:0;max-width:70ch}}a{{color:var(--accent)}}
a:focus-visible,button:focus-visible{{outline:2px solid var(--accent);outline-offset:3px}}
.mast{{display:flex;flex-direction:column;gap:12px;border-bottom:3px solid var(--fg);padding-bottom:20px}}
.kicker{{font-family:var(--display);font-weight:600;font-size:18px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}}
.ask{{color:var(--muted)}}
.bar{{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;position:sticky;top:env(safe-area-inset-top,0px);z-index:5;background:var(--bg);padding-block:10px}}
.bar nav{{display:flex;flex-wrap:wrap;gap:8px}}
.bar nav a{{padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--fg);text-decoration:none;font-weight:600;font-size:14px}}
.seg{{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;background:var(--panel)}}
.seg button{{border:0;background:none;color:var(--fg);font:600 14px var(--body);padding:7px 14px;cursor:pointer}}
.seg button[aria-pressed="true"]{{background:var(--accent);color:var(--accent-fg)}}
.scene{{display:flex;flex-direction:column;gap:14px;scroll-margin-top:70px}}
.shead{{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px}}.place{{color:var(--muted)}}
.grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}}
.card{{background:var(--panel);border:1px solid var(--line);border-top:5px solid var(--c);border-radius:6px;padding:14px;display:flex;flex-direction:column;gap:10px;min-width:0}}
.card header{{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px}}.when{{color:var(--muted);font-size:13px}}
.view{{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:4px;background:var(--line);display:block}}
.time{{font-weight:600;font-variant-numeric:tabular-nums}}.sun{{color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}}
.card ul{{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px}}
.ref{{margin:0;display:grid;grid-template-columns:120px minmax(0,1fr);gap:10px;align-items:start}}
.ref img{{width:120px;height:80px;object-fit:cover;border-radius:4px}}.ref figcaption,.noref{{font-size:12px;color:var(--muted)}}
.foot{{border-top:1px solid var(--line);padding-top:14px;color:var(--muted);font-size:13px}}
@media (max-width:760px){{.grid{{grid-template-columns:minmax(0,1fr)}}}}
</style>
<div class="wrap">
  <div class="mast"><div class="kicker">Wonders Wallpaper 0.5.0, seasons</div><h1>{esc(spec['title'])}</h1><p>{esc(spec['intro'])}</p>
    <p class="ask">If these look right, reply “approved” and I'll go on to the next group. Otherwise tell me what to change, in which scene and season.</p></div>
  <div class="bar"><nav aria-label="Scenes">{nav}</nav>
    <div class="seg" role="group" aria-label="Time of day"><button type="button" data-t="golden" aria-pressed="true">Golden hour</button><button type="button" data-t="noon" aria-pressed="false">Noon</button><button type="button" data-t="night" aria-pressed="false">Night</button></div></div>
  {''.join(sections)}
  <p class="foot">Every picture was drawn by the scene itself at 1920×1080. Times are each season's middle day, on the clock (with summer time where it applies).</p>
</div>
<script>
(function(){{var bs=document.querySelectorAll('.seg button');[].forEach.call(bs,function(b){{b.addEventListener('click',function(){{var t=b.dataset.t;
  [].forEach.call(bs,function(o){{o.setAttribute('aria-pressed',o===b?'true':'false');}});
  [].forEach.call(document.querySelectorAll('.view'),function(i){{i.src=i.dataset.base+'-'+t+'.jpg';}});
  [].forEach.call(document.querySelectorAll('.time'),function(p){{p.textContent=p.dataset[t];}});}});}});}})();
</script>
'''
open(out + '/index.html', 'w').write(page)
print('wrote', out + '/index.html', len(os.listdir(out + '/img')), 'images')
