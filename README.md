# UX Doktor - Chrome Extension 🔍

Don Norman'ın UX prensipleri ile web sayfalarını analiz eden Chrome eklentisi.

## ✨ Özellikler

### Don Norman'ın 6 Temel İlkesi
1. **Visibility** (Görünürlük) - Form labels, alt text, ARIA attributes
2. **Feedback** (Geri Bildirim) - Submit buttons, button labels
3. **Constraints** (Kısıtlamalar) - Form validasyonları
4. **Consistency** (Tutarlılık) - Heading hiyerarşisi, semantic HTML
5. **Affordance** - Cursor stilleri, tıklanabilirlik
6. **Mapping** - Semantic HTML elementleri

### Analiz Yetenekleri
- ✅ Erişilebilirlik kontrolü
- ✅ Form analizi
- ✅ İnteraktif element kontrolü
- ✅ Semantic HTML yapısı
- ✅ n8n webhook entegrasyonu
- ✅ Gerçek zamanlı skorlama

## 🚀 Kurulum

### 1. Ortam Değişkenlerini Ayarla

1. `.env.example` dosyasını `.env` olarak kopyala (eğer yoksa):
   ```bash
   copy .env.example .env
   ```
2. `.env` dosyasını aç ve kendi webhook URL'inizi girin:
   ```
   WEBHOOK_URL=https://your-n8n-instance.com/webhook/uxdoctor
   ```

**ÖNEMLİ**: `.env` dosyası `.gitignore` sayesinde GitHub'a yüklenmez. Webhook URL'iniz güvende kalır! 🔒

### 2. Chrome'a Yükle

1. Chrome'da `chrome://extensions/` adresine git
2. Sağ üstte **Developer mode**'u aç
3. **Load unpacked** butonuna tıkla
4. `ux-doktor-chrome` klasörünü seç

### 3. Webhook Ayarla (Opsiyonel)

Extension'dan webhook URL'ini değiştirebilirsiniz:
1. Eklenti ikonuna tıkla
2. **Ayarlar** butonuna bas
3. Yeni webhook URL'ini gir
4. **Kaydet**

**Not**: Production için `.env` dosyasındaki değeri kullanın.

## 📖 Kullanım

1. Analiz etmek istediğin web sayfasına git
2. Eklenti ikonuna tıkla
3. **Sayfayı Analiz Et** butonuna bas
4. Sonuçları incele!

## 📊 Analiz Kriterleri

### Visibility (Görünürlük)
- Form input'larında label kontrolü
- Görsellerde alt text kontrolü
- ARIA attributes varlığı

### Feedback (Geri Bildirim)
- Form submit butonları
- Button text'leri
- Kullanıcı etkileşimi geri bildirimleri

### Constraints (Kısıtlamalar)
- Form validasyonları (required, pattern, min/max)
- Input kısıtlamaları

### Consistency (Tutarlılık)
- H1 başlık kontrolü
- Heading hiyerarşisi
- Tutarlı yapı

### Affordance
- Cursor pointer stilleri
- Tıklanabilir elementlerin belirginliği

### Mapping
- Semantic HTML (nav, main, header, footer)
- Mantıksal sayfa yapısı

## 🎯 Skorlama

- **80-100**: Mükemmel ✓
- **60-79**: İyi ✓
- **50-59**: İyileştirme gerekli ⚠
- **0-49**: Kritik sorunlar ✗

## 🔗 n8n Webhook Formatı

### Gönderilen Veri
```json
{
  "url": "https://example.com",
  "title": "Page Title",
  "analysis": {
    "elementsCount": {...},
    "accessibility": {...},
    "structure": {...},
    "forms": {...}
  },
  "timestamp": "2025-12-29T..."
}
```

### Beklenen Response
```json
{
  "score": 85,
  "issues": [
    {
      "principle": "Visibility",
      "severity": "warning",
      "description": "Sorun açıklaması",
      "suggestion": "Önerilen çözüm"
    }
  ],
  "principles": {
    "visibility": "✓ İyi",
    "feedback": "⚠ İyileştirme gerekli",
    ...
  }
}
```

## 📁 Dosya Yapısı

```
ux-doktor-chrome/
├── manifest.json          # Chrome extension manifest
├── popup.html            # Ana popup arayüzü
├── popup.css             # Popup stilleri
├── popup.js              # Popup kontrol scripti
├── content.js            # Sayfa analiz scripti
├── background.js         # Service worker
├── analyzer.js           # UX analiz motoru
├── config.js             # Konfigürasyon dosyası
├── .env                  # Webhook URL (GIT'E GİTMEZ)
├── .env.example          # Örnek environment dosyası
├── .gitignore            # Git ignore kuralları
├── icons/                # Eklenti ikonları
└── README.md            # Dokümantasyon
```

## 🛠️ Geliştirme

Kod değişikliği yaptıktan sonra:
1. `chrome://extensions/` sayfasına git
2. Eklentinin yanındaki **Reload** butonuna tıkla

## 💡 İpuçları

- Eklenti tüm web sayfalarında çalışır
- Lokal HTML dosyalarını analiz edebilir
- Webhook olmadan da çalışır (lokal analiz)
- Detaylı raporlar için webhook kullanın

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun
3. Commit edin
4. Pull request açın

## 📄 Lisans

MIT License

## 👨‍💻 Geliştirici

UX Doktor - Don Norman prensipleriyle daha iyi web deneyimleri ✨

---

**Not**: Bu eklenti web sayfalarının DOM yapısını analiz eder. Dinamik içerik için sayfa tam yüklendiğinde analiz yapın.
