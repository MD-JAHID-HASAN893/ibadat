# Ibadat — Ramadan Companion App

A Bangla Ramadan companion for Android and the web: sehri and iftar times, alarms that ring even when the app is closed, duas, a tasbih counter, a zakat calculator, nearby mosques and more.

Made by **MD JAHID HASAN**

📱 **Live App (APK):** [Download from Google Drive](https://drive.google.com/drive/folders/1If7-pqA55vSFwIEcUyhkEi_62Egoxn4q?usp=sharing)

🌐 **Live Web:** [jahidhasan2.pythonanywhere.com](https://jahidhasan2.pythonanywhere.com) (Django code is in the [`web`](web) folder)

[বাংলায় পড়ুন ↓](#বাংলা)

<p>
<img src="screenshots/today.png" width="200">
<img src="screenshots/calendar.png" width="200">
<img src="screenshots/menu.png" width="200">
<img src="screenshots/alarm.png" width="200">
</p>
<p>
<img src="screenshots/dua.png" width="200">
<img src="screenshots/tasbih.png" width="200">
<img src="screenshots/zakat.png" width="200">
</p>

## Features

- **Sehri and iftar times:** today's times, a live countdown and the full 30-day Ramadan calendar, for all 64 districts of Bangladesh or your own location.
- **Alarms:** wake-up for sehri, a warning before sehri ends, iftar and the five daily prayers. On Android they ring even when the app is closed or the phone restarts.
- **Prayer times:** Fajr to Isha, plus sunrise and sunset.
- **Duas** in Arabic with Bangla pronunciation and meaning, the niyat for fasting, the iftar dua and deeds for the last ten nights.
- **Digital tasbih** counter.
- **Zakat, fitra and donation** calculator and tracker.
- **Fasting, tarawih and Quran khatam** tracker.
- **Nearby mosques** on a map from your location (needs internet).
- **Qibla compass**, **99 names of Allah** and **how to pray**.
- **Share card:** makes a "Today is the 10th roza" image to share.
- Three colour themes: emerald, light green-red and blue-gold.

Times use the Karachi (University of Islamic Sciences) method: Fajr and Isha at 18°, Asr by the Hanafi school. The start of Ramadan can be moved a day earlier or later to match the moon sighting.

## Download (Android)

1. Download **ibadat.apk** from [Releases](../../releases/latest).
   Or download from [Google Drive](https://drive.google.com/drive/folders/1If7-pqA55vSFwIEcUyhkEi_62Egoxn4q?usp=sharing)
2. Tap the file. If the phone asks about unknown apps, turn on **Settings → Allow from this source** and go back.
3. Tap **Install**. If Play Protect or a realme/OPPO security check appears, tap **Install anyway**.
4. Open the app, allow **notifications** and **location**, then pick your district from the menu.

For reliable alarms on Xiaomi, Oppo, Vivo, realme and Samsung phones, set **Settings → Apps → Ibadat → Battery → Unrestricted**.

Runs on Android 7.0 and later.

## Project structure

| Folder | What it is |
|---|---|
| `app/src/main/assets/` | The app's interface and features (HTML, CSS, JavaScript) |
| `app/src/main/java/com/mdjahid/ibadat/` | Android side: WebView, alarms, notifications, location, image sharing |
| `web/` | Web version built with Python Django, with an admin panel to add duas |
| `screenshots/` | Screenshots used in this README |
| `.github/workflows/` | GitHub Actions: builds and signs the APK on every push and test-installs it on emulators |

## Tech stack

- **Android:** Java, WebView, AlarmManager, notifications
- **Interface:** HTML, CSS, JavaScript (no framework)
- **Web:** Python, Django, installable PWA
- **Build:** Gradle, GitHub Actions

## Build the Android app

Open the project in Android Studio and choose **Build → Build APK(s)**.

From the command line (JDK 17 and the Android SDK installed):

```bash
gradle assembleDebug
# the APK is at app/build/outputs/apk/debug/app-debug.apk
```

## Run the web version

```bash
cd web
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser  # for the admin panel
python manage.py runserver
```

Open http://127.0.0.1:8000 for the app and http://127.0.0.1:8000/admin to add duas. `web/README_BN.md` has the steps for hosting it free on PythonAnywhere.

---

<a id="বাংলা"></a>

# ইবাদত — রমজানের সাথী অ্যাপ

রমজান মাসের জন্য বাংলায় তৈরি Android ও ওয়েব অ্যাপ। সেহরি-ইফতারের সময়, অ্যাপ বন্ধ থাকলেও বাজে এমন অ্যালার্ম, দোয়া, তাসবিহ, যাকাত হিসাব, কাছের মসজিদ, সব এক জায়গায়।

তৈরি করেছেন: **MD JAHID HASAN**

## ফিচার

- **সেহরি ও ইফতার:** আজকের সময়, লাইভ কাউন্টডাউন আর পুরো রমজানের ৩০ দিনের ক্যালেন্ডার। বাংলাদেশের ৬৪ জেলা অথবা নিজের লোকেশন অনুযায়ী।
- **অ্যালার্ম:** সেহরিতে জাগানো, সেহরি শেষের আগে সতর্কতা, ইফতার আর পাঁচ ওয়াক্ত নামাজ। Android-এ অ্যাপ বন্ধ থাকলেও বা ফোন রিস্টার্ট হলেও বাজে।
- **নামাজের সময়:** ফজর থেকে এশা, সূর্যোদয় ও সূর্যাস্ত।
- **দোয়া:** আরবি, বাংলা উচ্চারণ ও অর্থসহ। রোজার নিয়ত, ইফতারের দোয়া, শেষ ১০ রাতের আমল।
- **ডিজিটাল তাসবিহ** কাউন্টার।
- **যাকাত, ফিতরা ও দানের হিসাব।**
- **রোজা, তারাবি ও কুরআন খতম ট্র্যাকার।**
- **কাছের মসজিদ:** নিজের লোকেশন থেকে আশেপাশের মসজিদ ম্যাপে দেখায় (ইন্টারনেট লাগে)।
- **কিবলা কম্পাস**, **আল্লাহর ৯৯ নাম**, **নামাজ শিক্ষা।**
- **শেয়ার কার্ড:** "আজ ১০ম রোজা" ছবি বানিয়ে শেয়ার করা যায়।
- তিনটি থিম: পান্না সবুজ, হালকা সবুজ-লাল, নীল-সোনালি।

সময়ের হিসাব Karachi পদ্ধতিতে: ফজর ও এশা ১৮°, আসর হানাফি মতে। চাঁদ দেখা অনুযায়ী রমজান শুরুর দিন এক দিন আগে-পরে করা যায়।

## ডাউনলোড ও ইনস্টল (Android)

1. [Releases](../../releases/latest) থেকে **ibadat.apk** নামান।
   অথবা [Google Drive](https://drive.google.com/drive/folders/1If7-pqA55vSFwIEcUyhkEi_62Egoxn4q?usp=sharing) থেকে নামান।
2. ফাইলে ট্যাপ করুন। ফোন "unknown apps" এর অনুমতি চাইলে **Settings → Allow from this source** চালু করে ফিরে আসুন।
3. **Install** চাপুন। Play Protect বা realme/OPPO-র সিকিউরিটি চেক এলে **Install anyway** চাপুন।
4. প্রথমবার খুলে **নোটিফিকেশন** আর **লোকেশন**-এর অনুমতি দিন, তারপর মেনু থেকে নিজের জেলা বেছে নিন।

অ্যালার্ম ঠিকমতো বাজাতে Xiaomi, Oppo, Vivo, realme, Samsung ফোনে **Settings → Apps → ইবাদত → Battery → Unrestricted** করে দিন।

Android 7.0 বা তার পরের ভার্সনে চলে।

## কোথায় কী আছে

- `app/src/main/assets/` — অ্যাপের ডিজাইন ও ফিচার (HTML, CSS, JavaScript)
- `app/src/main/java/com/mdjahid/ibadat/` — Android অংশ: অ্যালার্ম, নোটিফিকেশন, লোকেশন, ছবি শেয়ার
- `web/` — Python Django দিয়ে বানানো ওয়েব ভার্সন, দোয়া যোগ করার অ্যাডমিন প্যানেলসহ
- `.github/workflows/` — প্রতি push-এ GitHub Actions নিজে APK বানায়, সাইন করে আর এমুলেটরে ইনস্টল করে পরীক্ষা করে

## নিজে চালাতে

- **Android:** Android Studio-তে প্রজেক্টটি খুলে **Build → Build APK(s)** চাপুন।
- **ওয়েব:** উপরের "Run the web version" অংশের কমান্ডগুলো চালান। ফ্রিতে PythonAnywhere-এ তোলার নিয়ম `web/README_BN.md`-এ আছে।
