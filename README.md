# خطة شهر رجب

A phone-first planner and checklist, in Arabic, for the deeds of the month of Rajab: each day with the night
that follows it, the daily supplications and adhkar, a prayer card for every night, counters, and the full texts.

It is one web page that installs like an app and works with no internet after the first visit.

## Use it

Open the site that this repository's GitHub Pages serves, then:

- **Android (Chrome):** menu ⋮, then "Add to Home screen" or "Install app".
- **iPhone (Safari):** Share, then "Add to Home Screen".

Ticks and counts are kept in the browser on that phone only. Nothing is sent anywhere, and there is no account.
"المزيد" holds the settings: the first day of the month, its length, the Maghrib and Fajr times, the look, and a
reset for all ticks.

## Sources

The deeds and texts follow Mafatih al-Jinan, Iqbal al-A'mal, Fada'il al-Ashhur al-Thalatha, Misbah al-Mutahajjid,
Wasa'il al-Shi'a, Bihar al-Anwar and Zad al-Ma'ad. The page lists them with what it took from each under
"المزيد" then "المصادر". It is a reminder and an organiser: the book is the reference for a text, and one's own
marja' for rulings.

- **Quran text:** Uthmani script from the [Tanzil Project](https://tanzil.net) (Creative Commons Attribution 3.0),
  copied by script and unchanged.
- **Fonts:** Amiri, Amiri Quran (for the Quran verses), Aref Ruqaa and Readex Pro, under the SIL Open Font License 1.1. Their licence texts are in
  `fonts/`.

## Build

`docs/` is generated; do not edit it by hand.

```
python3 build.py        # page -> docs/
python3 get_fonts.py    # only when the page starts using another font or weight
```

`build.py` reads the page file (`SRC_PAGE` names it), swaps the web fonts for the copies in `fonts/`, adds the
icon, the manifest and the service worker, and refuses to build if the page would load anything from another site.

Every update has a version, `1.0.N`, and a release note; the app shows both under المزيد. The page holds them
(`VER` and `NOTES`), and `build.py` refuses an update whose number or note is missing.
