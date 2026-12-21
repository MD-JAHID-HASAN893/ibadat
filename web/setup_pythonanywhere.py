"""ইবাদত — PythonAnywhere-এ এক কমান্ডে লাইভ করার স্ক্রিপ্ট।

PythonAnywhere-এর Bash কনসোলে:
    unzip -o ibadat-web.zip && python3 ibadat/setup_pythonanywhere.py

API টোকেন (Account → API Token) থাকলে ওয়েব অ্যাপটাও নিজে বানায়। টোকেন না থাকলে বা কাজ না করলে
শুধু Web ট্যাবে খালি একটা অ্যাপ বানিয়ে একই কমান্ড আবার চালাতে হয়।
স্ক্রিপ্টটা বারবার চালানো নিরাপদ: ডাটাবেস ও গোপন কী আগেরটাই থাকে, আর অন্য কোনো সাইটে হাত দেয় না।
"""
import getpass
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

PROJECT = Path(__file__).resolve().parent
VENV = Path.home() / ".virtualenvs" / "ibadat"
SECRET_FILE = PROJECT / ".secret_key"
WSGI_DIR = Path("/var/www")
MARKER = "# ibadat: setup_pythonanywhere.py"
PYTHONS = ("3.13", "3.12", "3.11", "3.10")

WSGI_TEMPLATE = """{marker}
import os
import sys
from pathlib import Path

sys.path[:0] = [{project!r}, {packages!r}]

os.environ["DJANGO_SETTINGS_MODULE"] = "ibadat.settings"
os.environ["DJANGO_DEBUG"] = "0"
os.environ["DJANGO_SECRET_KEY"] = Path({secret!r}).read_text().strip()
os.environ["DJANGO_ALLOWED_HOSTS"] = {domain!r}
os.environ["DJANGO_CSRF_ORIGINS"] = {origin!r}

from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
"""


class SetupError(Exception):
    """ব্যবহারকারীকে দেখানোর মতো ভুল।"""


def step(text):
    print(f"\n==> {text}", flush=True)


def run(*args):
    if subprocess.run([str(a) for a in args], cwd=PROJECT).returncode:
        raise SetupError("উপরের কমান্ডে সমস্যা হয়েছে। এই স্ক্রিনের ছবি তুলে পাঠান।")


class ApiRefused(SetupError):
    """API টোকেন নেই বা PythonAnywhere সেটা মানছে না; তখন হাতে করার পথে যাই।"""


class Api:
    def __init__(self, token, username, site):
        self.token = token
        self.base = f"https://{site}/api/v0/user/{username}/webapps/"

    def call(self, method, path="", /, **data):
        """(স্ট্যাটাস কোড, উত্তর) ফেরত দেয়।"""
        req = urllib.request.Request(
            self.base + path,
            data=urllib.parse.urlencode(data).encode() if data else None,
            headers={"Authorization": f"Token {self.token}"},
            method=method,
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                code, body = r.status, r.read().decode()
        except urllib.error.HTTPError as e:
            code, body = e.code, e.read().decode(errors="replace")
        except urllib.error.URLError as e:
            raise SetupError(f"PythonAnywhere-এর সাথে যোগাযোগ করা যায়নি: {e.reason}") from e
        try:
            return code, json.loads(body)
        except ValueError:
            return code, body

    def must(self, method, path="", /, **data):
        code, body = self.call(method, path, **data)
        if code in (401, 403):
            raise ApiRefused(f"{code}: {body}")
        if code >= 400 or (isinstance(body, dict) and body.get("status") == "ERROR"):
            raise SetupError(f"PythonAnywhere কাজটা করতে দেয়নি ({method} {path or 'webapps'}, {code}): {body}")
        return body


def pick_python():
    for version in PYTHONS:
        exe = shutil.which(f"python{version}")
        if exe:
            return version, exe
    raise SetupError("Python 3.10 বা তার নতুন সংস্করণ পাওয়া যায়নি।")


def is_ours(wsgi):
    return wsgi.exists() and MARKER in wsgi.read_text()


def is_blank(wsgi):
    """Web ট্যাবে Manual configuration দিয়ে সদ্য বানানো, এখনো কিছু না বসানো অ্যাপ।"""
    return wsgi.exists() and re.search(r"^HELLO_WORLD\s*=", wsgi.read_text(), re.M) is not None


def write_wsgi(wsgi, domain, packages):
    wsgi.write_text(WSGI_TEMPLATE.format(
        marker=MARKER, project=str(PROJECT), packages=packages, secret=str(SECRET_FILE),
        domain=domain, origin=f"https://{domain}",
    ))


def wait_until(check, seconds=30):
    for _ in range(seconds):
        if check():
            return True
        time.sleep(1)
    return check()


def launch_with_api(api, domain, version, wsgi, packages):
    if not any(app.get("domain_name") == domain for app in api.must("GET")):
        api.must("POST", domain_name=domain, python_version="python" + version.replace(".", ""))
        # PythonAnywhere নিজের নমুনা WSGI ফাইলটা একটু পরে লেখে; আগে লিখলে সেটা আমাদেরটার ওপর বসে যায়
        wait_until(lambda: is_blank(wsgi))
        time.sleep(3)
    write_wsgi(wsgi, domain, packages)
    api.must("PATCH", f"{domain}/", virtualenv_path=VENV, source_directory=PROJECT, force_https="true")
    if "HELLO_WORLD" in wsgi.read_text() or not is_ours(wsgi):
        write_wsgi(wsgi, domain, packages)
    api.must("POST", f"{domain}/reload/")
    print(f"\n✅ হয়ে গেছে! আপনার সাইট: https://{domain}\n")


def launch_by_hand(domain, version, wsgi, packages):
    if wsgi.exists():
        write_wsgi(wsgi, domain, packages)
        print(
            f"\n✅ প্রায় শেষ! শুধু একটা কাজ বাকি:\n"
            f"Web ট্যাবে গিয়ে সবুজ Reload বাটন চাপুন, তারপর খুলুন: https://{domain}\n"
        )
        return
    print(
        "\n🟡 সব তৈরি, শুধু ওয়েব অ্যাপটা আপনাকে বানাতে হবে:\n"
        f"১. Web ট্যাব → Add a new web app → Next\n"
        f"২. Manual configuration (Django নয়) → Python {version} → Next\n"
        "৩. এই কনসোলে ফিরে এই লাইনটা আবার চালান:\n\n"
        f"python3 {Path(__file__).resolve()}\n"
    )


def main():
    username = getpass.getuser()
    site = os.environ.get("PYTHONANYWHERE_SITE", "www.pythonanywhere.com")
    domain = f"{username}.{os.environ.get('PYTHONANYWHERE_DOMAIN', 'pythonanywhere.com')}".lower()
    wsgi = WSGI_DIR / f"{domain.replace('.', '_')}_wsgi.py"
    if wsgi.exists() and not is_ours(wsgi) and not is_blank(wsgi):
        raise SetupError(
            f"এই অ্যাকাউন্টে আগে থেকেই অন্য একটা সাইট আছে: https://{domain}\n"
            "সেটা যাতে নষ্ট না হয় তাই কিছু বদলানো হয়নি। ইবাদতের জন্য নতুন একটা ফ্রি অ্যাকাউন্ট খুলুন।"
        )

    version, exe = pick_python()
    if (VENV / "bin" / "pip").exists():
        step("আগের Python পরিবেশ ব্যবহার করা হচ্ছে")
    else:
        step(f"Python {version} পরিবেশ তৈরি হচ্ছে")
        run(exe, "-m", "venv", "--clear", VENV)
    python = VENV / "bin" / "python"

    step("Django ইনস্টল হচ্ছে (১-৩ মিনিট লাগতে পারে)")
    run(python, "-m", "pip", "install", "--quiet", "--no-cache-dir", "--disable-pip-version-check", "-r", "requirements.txt")

    step("ডাটাবেস ও ডিজাইনের ফাইল তৈরি হচ্ছে")
    run(python, "manage.py", "migrate", "--verbosity", "0")
    run(python, "manage.py", "collectstatic", "--noinput", "--verbosity", "0")

    if not SECRET_FILE.exists():
        SECRET_FILE.touch(mode=0o600)
        SECRET_FILE.write_text(secrets.token_urlsafe(50))

    packages = subprocess.check_output(
        [str(python), "-c", "import sysconfig; print(sysconfig.get_path('purelib'))"], text=True
    ).strip()

    step("ওয়েবসাইট চালু হচ্ছে")
    token = os.environ.get("API_TOKEN")
    try:
        if not token:
            raise ApiRefused("টোকেন নেই")
        launch_with_api(Api(token, username, site), domain, version, wsgi, packages)
    except ApiRefused as e:
        print(f"(API টোকেন দিয়ে করা গেল না, তাই অন্য পথে যাচ্ছি। কারণ: {e})")
        launch_by_hand(domain, version, wsgi, packages)


if __name__ == "__main__":
    try:
        main()
    except SetupError as e:
        sys.exit(f"\n❌ {e}\n")
