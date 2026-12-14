# SOFIA FLOWERS • mobil do‘kon

Flutter 3.50.3 va Dart 3.14.3. Android paketi `uz.sofiaflowers.sofia_flowers`. Kod Android va iOS uchun. iOS uchun imzolash sozlamalari quyida.

## Ishga tushirish

Android SDK 36, JDK 21 va Flutter stable kerak. Repozitoriydagi mobile papkasida, faqat birinchi marta, Firebase ulanmagan bo‘lsa, bo‘sh sozlamalar faylini yarating. Mavjud Firebase faylini almashtirmang.

```sh
test -f lib/firebase_options.dart || cp tool/firebase_options.example lib/firebase_options.dart
flutter doctor
flutter pub get
flutter analyze
flutter test
flutter run
```

Windows PowerShell uchun birinchi qator o‘rniga `if (!(Test-Path lib/firebase_options.dart)) { Copy-Item tool/firebase_options.example lib/firebase_options.dart }` ishlating.

## Do‘kon bilan aloqa

- Katalog va yetkazish variantlari https://gullar-landing.vercel.app/api/products orqali olinadi. Yangilash uchun sahifani pastga torting.
- Mijoz tasdiqlagandan keyin ilova /api/orders ga haqiqiy buyurtma yuboradi. Savat faqat server buyurtma raqamini qaytargandan keyin tozalanadi. Tarmoq uzilsa qayta yuborishdan avval do‘kondan tekshiring.
- Hozir barcha buyurtmalar mehmon sifatida jo‘natiladi. To‘lov naqd. Serverdagi Supabase akkaunti bilan Firebase akkaunti birlashtirilmagan. Keshbek va jonli holat yo‘q. Telefonda oxirgi 50 ta kvitansiya keshlanadi, kesh tozalansa o‘chadi. Savat operativ xotirada.
- Testlar mahalliy HTTP serveridan foydalanadi. Do‘konga test buyurtmasi yuborilmaydi.

## Firebase

Firebase Console ichida ilova paketini ro‘yxatdan o‘tkazing. Firebase CLI va FlutterFire CLI yordamida kerakli loyiha uchun quyidagilarni bajaring.

```sh
firebase login
flutterfire configure --platforms=android,ios --out=lib/firebase_options.dart
```

Bo‘sh namunani haqiqiy konfiguratsiya bilan almashtiring. Firebase Auth ichida email/parol va Phone usullarini yoqing. SMS uchun imzolash sertifikatining SHA-1 va SHA-256 qiymatlarini ulang. Firestore qoidalari docs/firestore.rules ichida. Faqat ajratilgan mobil bazada tekshirib, so‘ng Firebase Console orqali o‘rnating. Server kalitlarini APK yoki Git ichiga qo‘ymang.

Profil nomi va bildirishnoma identifikatori yozilishi uchun kod mavjud. Google orqali kirish, avatar yuklash, Firebase foydalanuvchilarini veb akkauntlarga bog‘lash, ballar va FCM yuboruvchi server hali tayyor emas. Admin panelning mavjud bildirishnomalari sayt sozlamalariga bog‘liq.

## APK

```sh
flutter build apk --release
flutter build apk --release --target-platform android-arm64
```

Birinchi buyruq umumiy APK, ikkinchisi ARM64 uchun. Natija build/app/outputs/flutter-apk/app-release.apk. Imzolash uchun quyidagi bo‘limni ko‘ring.

Modellar o‘zgarsa `dart run build_runner build` bajaring.

## Do‘kon uchun imzolash

Android release sozlamasi android/key.properties ichidan storeFile, storePassword, keyAlias va keyPassword qiymatlarini oladi. storeFile uchun yuklash kalitining to‘liq lokal yo‘lini yozing. Faylni Git’ga yubormang. Kalit yo‘q bo‘lsa release imzolanmaydi. Faqat sinov APK uchun SOFIA_TEST_APK=1 flutter build apk --release ishlating. Google Play paketi uchun flutter build appbundle --release ishlating. Imzolangan paketni joylashdan oldin jarsigner -verify bilan tekshiring.

iOS uchun macOS’da ios/Runner.xcworkspace ni ochib, Runner target ichida Signing & Capabilities orqali vakolatli Apple jamoasini tanlang. Bundle ID uz.sofiaflowers.sofiaFlowers. Xcode 26 yoki yangirog‘i bilan bash tool/archive_ios.sh buyrug‘i build/ios/ipa ichida imzolangan arxiv tayyorlaydi. Build raqamini BUILD_NUMBER orqali belgilash mumkin. Skript o‘zi do‘konga yuklamaydi.

Do‘kon tavsifi va nashrga tayyorgarlik uchun docs/store.md faylini ko‘ring.
