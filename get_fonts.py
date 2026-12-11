"""Download the page's four web fonts once, so the app serves them itself and works with no internet.

Only the Arabic and Latin subsets are kept. The fonts are Amiri, Amiri Quran (the face of the Quran verses), Aref Ruqaa and Readex Pro, all under the
SIL Open Font License 1.1; their licence texts are saved beside them (fonts/OFL-*.txt).
Run it again only if the page starts using another font or weight.
"""
import os, re, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'fonts')
CSS_URL = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Amiri+Quran&family=Aref+Ruqaa:wght@400;700&family=Readex+Pro:wght@300;400;500;600&display=swap'
# a browser's name, so the answer lists woff2 files split by script
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
KEEP = ('arabic', 'latin')
LICENCES = {'Amiri': 'amiri', 'AmiriQuran': 'amiriquran', 'ArefRuqaa': 'arefruqaa', 'ReadexPro': 'readexpro'}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=40).read()


css = get(CSS_URL).decode('utf-8')
faces = {}   # (family, subset, file address) -> [weights, unicode range]
for subset, body in re.findall(r'/\* ([a-z-]+) \*/\s*@font-face \{(.*?)\}', css, re.S):
    if subset not in KEEP:
        continue
    field = lambda name: re.search(name + r':\s*([^;]+);', body).group(1).strip()
    family, weight, src = field('font-family').strip("'\""), int(field('font-weight')), re.search(r'url\((https://[^)]+\.woff2)\)', body).group(1)
    faces.setdefault((family, subset, src), [[], field('unicode-range')])[0].append(weight)

os.makedirs(OUT, exist_ok=True)
rules = []
for (family, subset, src), (weights, urange) in sorted(faces.items()):
    slug = family.replace(' ', '')
    # one file that serves several weights is a variable font: it gets the whole weight range
    name = '%s-%s-%s.woff2' % (slug, subset, weights[0] if len(weights) == 1 else 'var')
    open(os.path.join(OUT, name), 'wb').write(get(src))
    weight = str(weights[0]) if len(weights) == 1 else '%d %d' % (min(weights), max(weights))
    rules.append("@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;src:url(%s) format('woff2');unicode-range:%s}" % (family, weight, name, urange))
open(os.path.join(OUT, 'fonts.css'), 'w', encoding='utf-8').write('\n'.join(rules) + '\n')
for slug, folder in LICENCES.items():
    open(os.path.join(OUT, 'OFL-%s.txt' % slug), 'wb').write(get('https://raw.githubusercontent.com/google/fonts/main/ofl/%s/OFL.txt' % folder))
print('saved', len(rules), 'font files and', len(LICENCES), 'licence texts in', OUT)
