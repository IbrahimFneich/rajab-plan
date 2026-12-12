# خطة رجب وشعبان وشهر رمضان

A phone-first planner and checklist, in Arabic, for the deeds of three months: Rajab, Sha'ban and Ramadan. Each day
comes with the night that follows it: the daily supplications and adhkar, a prayer card for every night, counters, and
the full texts. The month is chosen under "المزيد", and each month keeps its own ticks.

It installs like an app and works with no internet after the first visit.

## Use it

Open the site that this repository's GitHub Pages serves, then:

- **Android (Chrome):** menu ⋮, then "Add to Home screen" or "Install app".
- **iPhone (Safari):** Share, then "Add to Home Screen".

Ticks and counts are kept in the browser on that phone only. Nothing is sent anywhere, and there is no account.
"المزيد" holds the settings: the month, its first day and its length, the Maghrib and Fajr times, the look, and a
reset for the ticks of the month on screen.

The first opening downloads the app once (about 12 MB), so it takes longer than later ones.

## From the first page to the app

This address first served one small web page that knew only Rajab. It now serves the browser version of the app that
holds the three months. Ticks made in the first page are taken over once, as the app's Rajab, the first time the app is
opened on the same phone and browser.

## Sources

The deeds and texts follow Mafatih al-Jinan, Iqbal al-A'mal, Misbah al-Mutahajjid, al-Kafi, al-Balad al-Amin,
al-Sahifa al-Sajjadiyya, Fada'il al-Ashhur al-Thalatha, Wasa'il al-Shi'a, Bihar al-Anwar, Zad al-Ma'ad and Masar
al-Shi'a. The app lists them with what it took from each, month by month, under "المزيد" then "المصادر". It is a
reminder and an organiser: the book is the reference for a text, and one's own marja' for rulings.

- **Quran text:** Uthmani script from the [Tanzil Project](https://tanzil.net) (Creative Commons Attribution 3.0),
  copied by script and unchanged.
- **Fonts:** Amiri, Amiri Quran (for the Quran verses), Aref Ruqaa and Readex Pro, under the SIL Open Font License 1.1.
  Their licence texts are in `fonts/`.

## Build

`docs/` is generated; do not edit it by hand. It is written by the app's own builder (`tool/site.py` in the app's
repository), which builds the browser version and fills this folder.

Every update has a version, `1.0.N`, and a release note; the app shows both under المزيد, in «ما الجديد». The builder
refuses to fill `docs/` with a changed site whose version has not moved.

`build.py` and `get_fonts.py` built the first page and are kept for its history. Running `build.py` would put the
first page back in `docs/`.
