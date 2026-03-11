# Donanım Kıyasla - Mobile Frontend 📱

Bu depo, **Donanım Kıyasla** uygulamasının sadece **mobil (frontend)** kodlarını içermektedir. Bu proje, bilgisayar donanımlarının (GPU, CPU, Laptop) performanslarını karşılaştırmak ve oyunlardaki tahmini FPS değerlerini görüntülemek için React Native (Expo) kullanılarak geliştirilmiştir.

> [!IMPORTANT]
> Bu repository sadece **Frontend** kodlarını içermektedir. Backend servisleri ve veri tabanı yönetimi bu repo kapsamında değildir.

---

## ✨ Özellikler

- **GPU Kıyaslama:** Grafik kartlarının benchmark skorlarını ve teknik özelliklerini karşılaştırın.
- **CPU Kıyaslama:** İşlemcilerin performans değerlerini ve nesil farklarını inceleyin.
- **Laptop Karşılaştırma:** Farklı dizüstü bilgisayarların donanım güçlerini kıyaslayın.
- **PC Builder:** Kendi sisteminizi toplayın ve uyumluluk/performans analizi yapın.
- **Benchmark Sıralamaları:** Güncel donanımların dünya çapındaki performans sıralamalarını görün.
- **FPS Tahmini:** Seçilen donanımlarla popüler oyunlarda ne kadar FPS alabileceğinizi yaklaşık olarak görün.
- **Çoklu Dil Desteği:** i18next entegrasyonu ile yerelleştirme.
- **Karanlık/Aydınlık Tema:** Modern ve göz yormayan arayüz seçenekleri.
- **Anlık Bildirimler:** Önemli güncellemeler ve haberler için Expo Notifications.

---

## 🚀 Kullanılan Teknolojiler

- **Framework:** [Expo](https://expo.dev/) / [React Native](https://reactnative.dev/)
- **Navigation:** `@react-navigation/native` & `@react-navigation/stack`
- **UI & Görsellik:**
  - `expo-linear-gradient` (Şık degrade geçişler)
  - `lottie-react-native` (Akıcı animasyonlar)
  - `expo-blur` (Modern tasarım efektleri)
- **Veri & API:** `axios`
- **Yerelleştirme:** `i18next` & `react-i18next`
- **Bildirimler:** `expo-notifications`
- **Reklam Entegrasyonu:** `react-native-google-mobile-ads`
- **Depolama:** `@react-native-async-storage/async-storage`

---

## 🏗️ Proje Yapısı

```text
/src
  /assets      # Görseller, ikonlar ve animasyon dosyaları (Lottie)
  /components  # Yeniden kullanılabilir UI bileşenleri
  /constants   # Tema renkleri, boyutlar ve sabit veriler
  /context     # Global state yönetimi (Tema vb.)
  /locales     # Çoklu dil dosyaları (TR/EN)
  /navigation  # Sayfa yönlendirme yapılandırması
  /screens     # Uygulama ekranları (Home, Compare, Rankings vb.)
  /services    # API istekleri, push bildirimleri ve diğer servisler
```

---

## 📦 Kurulum ve Çalıştırma

Projeyi yerel ortamınızda çalıştırmak için aşağıdaki adımları izleyin:

1. **Repoyu Klonlayın:**
   ```bash
   git clone [repo-url]
   cd gpu-compare-frontend
   ```

2. **Bağımlılıkları Yükleyin:**
   ```bash
   npm install
   # veya
   yarn install
   ```

3. **Uygulamayı Başlatın:**
   ```bash
   npx expo start
   ```

4. **Test Etme:**
   - QR kodu **Expo Go** uygulaması ile telefonunuzdan okutun.
   - Veya simülatör kullanıyorsanız `a` (Android) veya `i` (iOS) tuşlarına basın.

---

## 🛠️ Geliştirme Notları

- **Google Services:** Android ve iOS için gerekli olan `google-services.json` ve `GoogleService-Info.plist` dosyaları proje kök dizinine eklenmelidir.
- **EAS Build:** Uygulama yayına çıkarken [EAS](https://expo.dev/eas) araçları kullanılmaktadır. `eas.json` yapılandırması mevcuttur.

---

## 📄 Lisans

Bu proje kişisel kullanım ve sergileme amacıyla paylaşılmıştır. Ticari kullanım için lütfen iletişime geçiniz.

---

**Develop by [Enes Sakmehmet](https://github.com/enesakmehmet)**
