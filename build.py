"""Build the installable Rajab planner from its page.

The page is one self-contained HTML file and stays the single source. This script gives it what a phone needs
to install it and to open it with no internet: its own copies of the fonts, an icon, a manifest and a service
worker. Everything is written to docs/, the folder GitHub Pages serves.

Run it again after every change to the page:   python3 build.py
SRC_PAGE names another page file, OUT_DIR another output folder (a test build, for example).

Every update carries a version, 1.0.N, and a release note; settings show both. The page holds them (VER and NOTES),
and this script refuses an update whose number or note is missing.
"""
import glob, hashlib, json, os, re, shutil, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get('SRC_PAGE') or os.path.expanduser('~/.claude/scratch/rajab-plan/index.html')
OUT = os.environ.get('OUT_DIR') or os.path.join(HERE, 'docs')
ICONS = ['icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png']
NIGHT = '#11153A'   # the page's header band, the same in its light and dark looks

page = open(SRC, encoding='utf-8').read()

# The page's viewer-only head line goes, and the fonts come from this folder instead of from another site.
page = re.sub(r'<meta name="claude:[^>]*>\n', '', page)
web_fonts = re.compile(r'(?:<link rel="preconnect" href="https://fonts\.[^>]*>\n)+<link href="https://fonts\.googleapis\.com/[^"]*" rel="stylesheet">\n')
assert len(web_fonts.findall(page)) == 1, 'the web font lines were not found once in the page'
HEAD = """<link rel="stylesheet" href="fonts/fonts.css">
<meta name="description" content="خطة يومية لأعمال شهر رجب من المصادر المعتمدة: أعمال كل نهار وليلته، مع علامات إنجاز وعدّادات للأذكار ونصوص الأدعية.">
<meta name="theme-color" content="%s">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="رجب">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-32.png">
<link rel="apple-touch-icon" href="icon-180.png">
""" % NIGHT
page = web_fonts.sub(lambda m: HEAD, page)

# The app has to open with no internet, so the page may not load anything from another site.
# (Links a reader can tap, such as the sources, are fine.)
assert not re.search(r'<(?:link|script|img|iframe|source)\b[^>]*\b(?:href|src)="https?://', page), 'the page still loads something from another site'
assert 'url(http' not in page and '@import' not in page, 'the page styles still load something from another site'

# Offline copy, and a request to the browser to keep the ticks even when the phone is short of space.
TAIL = """<script>
if ('serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* the browser decides */ }
</script>
</body>"""
assert page.count('</body>') == 1, 'expected one </body> in the page'
page = page.replace('</body>', TAIL)

# The version and its release note. N is the number of commits on origin/main when the update is built: the first
# commit was 1.0.0 and every update lands as one commit. A rebuild that changes nothing keeps the number it has.
ver = re.findall(r"const VER='(\d+\.\d+\.\d+)';", page)
assert len(ver) == 1, 'the page needs exactly one const VER line'
noted = re.search(r"const NOTES=\[\n\['(\d+\.\d+\.\d+)'", page)
assert noted and noted.group(1) == ver[0], 'write the release note for %s at the top of NOTES in the page (it starts with %s)' % (ver[0], noted.group(1) if noted else 'nothing')
git = lambda *a: subprocess.run(['git', '-C', HERE] + list(a), capture_output=True).stdout.decode('utf-8', 'replace')
count = git('rev-list', '--count', 'origin/main').strip()
if count and page != git('show', 'origin/main:docs/index.html'):
    assert ver[0] == '1.0.' + count, 'this build changes the app: set VER to 1.0.%s in the page and write its note (the page says %s)' % (count, ver[0])

os.makedirs(os.path.join(OUT, 'fonts'), exist_ok=True)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(page)
open(os.path.join(OUT, '.nojekyll'), 'w').close()   # plain files: GitHub Pages serves them as they are
for name in ICONS:
    shutil.copyfile(os.path.join(HERE, 'icon', name), os.path.join(OUT, name))
fonts = sorted(os.path.basename(f) for f in glob.glob(os.path.join(HERE, 'fonts', '*.woff2')))
assert fonts, 'no fonts yet: run get_fonts.py once'
font_css = open(os.path.join(HERE, 'fonts', 'fonts.css'), encoding='utf-8').read()
assert sorted(re.findall(r'url\(([^)]+)\)', font_css)) == fonts, 'fonts.css and the font files do not match'
for name in fonts + ['fonts.css'] + sorted(os.path.basename(f) for f in glob.glob(os.path.join(HERE, 'fonts', 'OFL-*.txt'))):
    shutil.copyfile(os.path.join(HERE, 'fonts', name), os.path.join(OUT, 'fonts', name))

manifest = {
    'name': 'خطة شهر رجب', 'short_name': 'رجب', 'lang': 'ar', 'dir': 'rtl',
    'description': 'خطة يومية لأعمال شهر رجب، مع علامات إنجاز وعدّادات للأذكار ونصوص الأدعية.',
    'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': NIGHT, 'theme_color': NIGHT,
    'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
              {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
              {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}],
}
open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')

# The cache is named after everything in it, so a new build replaces the old offline copy on the phone.
files = ['./', 'index.html', 'manifest.webmanifest'] + ICONS + ['fonts/fonts.css'] + ['fonts/' + f for f in fonts]
digest = hashlib.sha256()
for name in files[1:]:
    digest.update(name.encode() + open(os.path.join(OUT, name), 'rb').read())
version = digest.hexdigest()[:10]
SW = """const CACHE = 'rajab-%s';
const FILES = %s;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // the page itself: from the network first, so an update arrives; the saved copy when there is no internet
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('index.html', c)); } return r; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
""" % (version, json.dumps(files))
open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8').write(SW)
print('built', os.path.relpath(OUT, HERE), '| version', ver[0], '| cache', version, '| page', len(page.encode('utf-8')), 'bytes |', len(files), 'files kept for offline')
