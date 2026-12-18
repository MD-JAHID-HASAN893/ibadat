from django.db import models


class Dua(models.Model):
    """অ্যাডমিন প্যানেল থেকে যোগ করা দোয়া; সব ব্যবহারকারীর অ্যাপে দেখাবে।"""

    category = models.CharField("ক্যাটাগরি", max_length=40, default="অন্যান্য")
    title = models.CharField("শিরোনাম", max_length=120)
    arabic = models.TextField("আরবি", blank=True)
    pronunciation = models.TextField("উচ্চারণ", blank=True)
    meaning = models.TextField("অর্থ", blank=True)
    source = models.CharField("সূত্র", max_length=120, blank=True)
    order = models.PositiveIntegerField("ক্রম", default=0)
    active = models.BooleanField("চালু", default=True)

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "দোয়া"
        verbose_name_plural = "দোয়া সমূহ"

    def __str__(self):
        return self.title
