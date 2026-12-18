import json

from django.http import HttpResponse, JsonResponse
from django.shortcuts import render
from django.templatetags.static import static
from django.views.decorators.cache import cache_control

from .models import Dua

APP_VERSION = "1.0.0"


def index(request):
    return render(request, "core/index.html")


@cache_control(max_age=3600)
def manifest(request):
    data = {
        "name": "ইবাদত",
        "short_name": "ইবাদত",
        "description": "সেহরি-ইফতার, নামাজের সময়, দোয়া, তাসবিহ, যাকাত ও কাছের মসজিদ",
        "start_url": "/",
        "scope": "/",
        "display": "standalone",
        "background_color": "#03241a",
        "theme_color": "#053a27",
        "lang": "bn",
        "icons": [
            {"src": static("core/icon-192.png"), "sizes": "192x192", "type": "image/png"},
            {"src": static("core/icon-512.png"), "sizes": "512x512", "type": "image/png", "purpose": "any maskable"},
            {"src": static("core/icon.svg"), "sizes": "any", "type": "image/svg+xml"},
        ],
    }
    return HttpResponse(json.dumps(data, ensure_ascii=False), content_type="application/manifest+json; charset=utf-8")


@cache_control(no_cache=True)
def service_worker(request):
    files = ["/"] + [static(f"core/{f}") for f in ("app.css", "app.js", "data.js", "icon.svg", "icon-192.png", "icon-512.png")]
    js = f"""const C='ibadat-{APP_VERSION}',FILES={json.dumps(files)};
self.addEventListener('install',e=>{{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()}});
self.addEventListener('fetch',e=>{{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(r.mode==='navigate'){{e.respondWith(fetch(r).then(res=>{{const cp=res.clone();caches.open(C).then(c=>c.put('/',cp));return res}}).catch(()=>caches.match('/')));return}}
  if(u.pathname.startsWith('/api/')){{e.respondWith(fetch(r).catch(()=>new Response('{{"duas":[]}}',{{headers:{{'Content-Type':'application/json'}}}})));return}}
  e.respondWith(caches.match(r).then(c=>c||fetch(r).then(res=>{{if(res.ok&&(u.origin===location.origin||u.hostname.endsWith('gstatic.com')||u.hostname.endsWith('googleapis.com'))){{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}}return res}})))
}});
self.addEventListener('notificationclick',e=>{{e.notification.close();
  e.waitUntil(clients.matchAll({{type:'window',includeUncontrolled:true}}).then(cs=>{{const c=cs[0];if(c){{c.postMessage({{action:e.action||'open'}});return c.focus()}}return clients.openWindow('/')}}))}});
"""
    resp = HttpResponse(js, content_type="application/javascript; charset=utf-8")
    resp["Service-Worker-Allowed"] = "/"
    return resp


def api_duas(request):
    duas = [
        {
            "id": d.id,
            "category": d.category,
            "title": d.title,
            "arabic": d.arabic,
            "pronunciation": d.pronunciation,
            "meaning": d.meaning,
            "source": d.source,
        }
        for d in Dua.objects.filter(active=True)
    ]
    return JsonResponse({"duas": duas}, json_dumps_params={"ensure_ascii": False})
