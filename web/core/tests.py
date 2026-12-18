from django.test import TestCase

from .models import Dua


class AppTests(TestCase):
    def test_pages(self):
        self.assertContains(self.client.get("/"), "ইবাদত")
        r = self.client.get("/manifest.webmanifest")
        self.assertEqual(r.status_code, 200)
        self.assertIn("standalone", r.content.decode())
        r = self.client.get("/sw.js")
        self.assertEqual(r["Content-Type"].split(";")[0], "application/javascript")

    def test_api_duas(self):
        Dua.objects.create(title="পরীক্ষা", category="অন্যান্য")
        Dua.objects.create(title="বন্ধ", active=False)
        j = self.client.get("/api/duas/").json()
        self.assertEqual([d["title"] for d in j["duas"]], ["পরীক্ষা"])
