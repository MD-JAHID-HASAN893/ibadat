# ইবাদত — Django ওয়েব অ্যাপ

তৈরি: **MD JAHID HASAN**

সেহরি-ইফতারের কাউন্টডাউন ও অ্যালার্ম (৬৪ জেলা), নামাজের সময়, ৩০ দিনের ক্যালেন্ডার, দোয়া (নিজে যোগ/সম্পাদনা), শেষ ১০ রাতের আমল, ডিজিটাল তাসবিহ, যাকাত-ফিতরা ক্যালকুলেটর, দান ট্র্যাকার, রোজা ও কুরআন ট্র্যাকার, আল্লাহর ৯৯ নাম, নামাজ শিক্ষা, কিবলা কম্পাস, কাছের মসজিদের ম্যাপ, শেয়ার কার্ড আর ৩টি থিম।

ফোনে "Add to Home Screen" দিলে এটা অ্যাপের মতো ইনস্টল হয় (PWA), ইন্টারনেট ছাড়াও খোলে।

---

## ফোল্ডারে কী আছে

```
ibadat/
├── manage.py
├── requirements.txt          ← Django
├── ibadat/                  ← প্রজেক্ট সেটিংস, URL, WSGI
└── core/                     ← মূল অ্যাপ
    ├── models.py             ← Dua মডেল (অ্যাডমিন থেকে দোয়া যোগ)
    ├── views.py              ← পেজ, manifest, service worker, /api/duas/
    ├── templates/core/index.html
    └── static/core/          ← app.js, app.css, data.js, আইকন
```

- ব্যবহারকারীর নিজের ডেটা (ট্র্যাকার, তাসবিহ, নিজের দোয়া, যাকাতের হিসাব) তার ফোনেই থাকে।
- আপনি `/admin` থেকে দোয়া যোগ করলে সেটা সব ব্যবহারকারীর "দোয়া সমূহ"-তে দেখাবে।

---

## ১. নিজের কম্পিউটারে চালানো

Python 3.10 বা তার নতুন সংস্করণ লাগবে।

```bash
cd ibadat
python -m venv .venv
# Windows:   .venv\Scripts\activate
# Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser      # অ্যাডমিনের ইউজারনেম-পাসওয়ার্ড
python manage.py runserver
```

ব্রাউজারে খুলুন: http://127.0.0.1:8000
অ্যাডমিন: http://127.0.0.1:8000/admin

টেস্ট চালাতে: `python manage.py test`

> লোকেশন, নোটিফিকেশন আর ইনস্টল শুধু `https` লিংকে বা `127.0.0.1`-এ কাজ করে। তাই ফোনে পুরোপুরি চালাতে নিচের মতো অনলাইনে হোস্ট করুন।

---

## ২. PythonAnywhere-এ ফ্রি হোস্টিং (প্রস্তাবিত)

শেষে অ্যাপের লিংক হবে: `https://আপনার-ইউজারনেম.pythonanywhere.com`

### ধাপ ১: অ্যাকাউন্ট
1. https://www.pythonanywhere.com এ গিয়ে **Pricing & signup → Create a Beginner account** (ফ্রি)।
2. ইউজারনেমটাই আপনার লিংকে থাকবে, তাই সুন্দর নাম দিন (যেমন `ibadatapp`)।

### ধাপ ২: ফাইল আপলোড
1. উপরের **Files** ট্যাবে যান।
2. **Upload a file** দিয়ে `ibadat.zip` আপলোড করুন।
3. **Consoles** ট্যাব → **Bash** খুলুন, তারপর লিখুন:

```bash
unzip ibadat.zip
cd ibadat
mkvirtualenv --python=/usr/bin/python3.12 ibadat
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py createsuperuser
```

একটা গোপন কী (secret key) বানাতে এটাও চালান, আউটপুটটা কপি করে রাখুন:

```bash
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

### ধাপ ৩: ওয়েব অ্যাপ তৈরি
1. **Web** ট্যাব → **Add a new web app** → **Next**।
2. **Manual configuration** বেছে নিন (Django নয়), তারপর **Python 3.12**।
3. পেজের নিচে এগুলো পূরণ করুন (`USERNAME` এর জায়গায় আপনার ইউজারনেম):
   - **Source code:** `/home/USERNAME/ibadat`
   - **Working directory:** `/home/USERNAME/ibadat`
   - **Virtualenv:** `/home/USERNAME/.virtualenvs/ibadat`
4. **Static files** অংশে একটা লাইন যোগ করুন:
   - URL: `/static/`
   - Directory: `/home/USERNAME/ibadat/staticfiles`
5. **Security** অংশে **Force HTTPS** চালু করুন।

### ধাপ ৪: WSGI ফাইল
**Web** ট্যাবে **WSGI configuration file** লিংকে ক্লিক করুন। ভেতরের সব লেখা মুছে এটা বসান, তারপর **Save**:

```python
import os
import sys

path = "/home/USERNAME/ibadat"
if path not in sys.path:
    sys.path.insert(0, path)

os.environ["DJANGO_SETTINGS_MODULE"] = "ibadat.settings"
os.environ["DJANGO_DEBUG"] = "0"
os.environ["DJANGO_SECRET_KEY"] = "এখানে-ধাপ-২-এর-গোপন-কী"
os.environ["DJANGO_ALLOWED_HOSTS"] = "USERNAME.pythonanywhere.com"
os.environ["DJANGO_CSRF_ORIGINS"] = "https://USERNAME.pythonanywhere.com"

from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
```

### ধাপ ৫: চালু করুন
**Web** ট্যাবের উপরে সবুজ **Reload** বাটন চাপুন। তারপর `https://USERNAME.pythonanywhere.com` খুলুন।

### মনে রাখবেন
- ফ্রি অ্যাকাউন্টে প্রতি ৩ মাসে একবার PythonAnywhere-এ লগইন করে **Web** ট্যাবে **"Run until 3 months from today"** চাপতে হয়, নইলে সাইট বন্ধ হয়ে যায়। তারা আগে ইমেইলে মনে করিয়ে দেয়।
- কোড বদলালে নতুন ফাইল আপলোড করে Bash-এ `python manage.py collectstatic --noinput` চালান, তারপর **Reload** দিন।
- অ্যাপ আপডেট করলে `core/views.py`-এর `APP_VERSION` এক ধাপ বাড়ান, যাতে ফোনের পুরনো ক্যাশ বদলে যায়।

---

## ৩. ফোনে ইনস্টল করা

- **Android (Chrome):** লিংক খুলুন → উপরের ⋮ মেনু → **Add to Home screen / Install app**।
- **iPhone (Safari):** লিংক খুলুন → নিচের Share বাটন → **Add to Home Screen**। iPhone-এ নোটিফিকেশন শুধু এভাবে যোগ করা অ্যাপ থেকে আসে।
- প্রথমবার "নোটিফিকেশন চালু করুন" বাটন চাপুন আর লোকেশনের অনুমতি দিন।

---

## ৪. Render (বিকল্প, সংক্ষেপে)

Render-এর ফ্রি সার্ভিস কিছুক্ষণ ব্যবহার না হলে ঘুমিয়ে যায়, প্রথমবার খুলতে ৩০-৫০ সেকেন্ড লাগে, আর ফ্রি ডাটাবেস স্থায়ী নয়। তাই এই অ্যাপের জন্য PythonAnywhere সহজ ও ভালো। Render ব্যবহার করতে চাইলে `gunicorn` আর `whitenoise` যোগ করতে হবে।

---

## হিসাবের পদ্ধতি

- নামাজের সময়: করাচি পদ্ধতি (ফজর ও এশা ১৮°), হানাফি আসর, বাংলাদেশ সময় (UTC+6)।
- সেহরি শেষ = ফজরের ৩ মিনিট আগে; ইফতার = সূর্যাস্তের ৩ মিনিট পরে। অ্যালার্ম সেটিংস থেকে মিনিট বদলানো যায়।
- রমজানের ১ম রোজা: উম্ম আল-কুরা ক্যালেন্ডার থেকে এক দিন পরে ধরা হয় (বাংলাদেশে সাধারণত তাই হয়)। চাঁদ দেখার ঘোষণা অনুযায়ী ক্যালেন্ডার পেজে +/− দিয়ে ঠিক করুন।
- মসজিদের তথ্য: OpenStreetMap (Overpass API)। ম্যাপ: Leaflet।
