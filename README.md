# Study Clock — الساعة

ساعة مكتب ومذاكرة لويندوز، مبنية بـ Electron وتشتغل أوفلاين بالكامل. الشاشة تفضل صاحية، والتطبيق يفضل فوق كل النوافذ، و١٨ وش ساعة بتتقلب بينهم بالسحب.

A desk and focus clock for Windows, built with Electron and fully offline. It keeps the display awake, stays on top of other windows, and has 18 clock faces you swipe between.

## تحميل · Download

أحدث نسخة من صفحة الـReleases: **[Study Clock — Windows v1.0.0](https://github.com/proahmedhafez/study-clock-windows/releases/tag/v1.0.0)**

- `StudyClock-Setup-1.0.0.exe` — مثبت للمستخدم، مش محتاج صلاحيات أدمن.
- `StudyClock-1.0.0.exe` — نسخة محمولة، ملف واحد بدون تثبيت.

**Android / أندرويد:** [proahmedhafez/study-clock-android](https://github.com/proahmedhafez/study-clock-android) — نسخة الأندرويد من نفس التطبيق (النسخة الأولى بـFlutter، محفوظة كأرشيف).

![الساعة](screenshots/face-00.png)

---

## المميزات

- **١٨ وش ساعة**: رقمي كبير، عقارب بسيطة، عقارب بأرقام، قلاب، حلقات، بالحروف، وقت وتاريخ، عمودي، نقطي، بومودورو، الامتحان، عقارب وثواني، يومك، مدن، توهج، سطر واحد، مذاكرة، قوس.
- **التنقل**: سحب يمين/شمال بين الأوشة، أو عجلة الماوس، أو أسهم الكيبورد. ضغطة مطولة على الشاشة ترجّعك للساعة.
- **بومودورو**: ٢٥/٥ قابلين للتغيير، عدّاد جلسات، ودقايق مذاكرة النهاردة.
- **أصوات تركيز**: مطر، طبيعة، مياه، نار — تشتغل مع بعض (٢–٣ في نفس الوقت) بمستوى مستقل لكل صوت + مستوى عام. التكة مستقلة ومش بتوقف الأصوات.
- **تيك**: كل ثانية أو دقيقة أو ساعة، بأربع نغمات (تكة، جرس خفيف، نغمة، عقارب).
- **المواد**: إضافة/تعديل/حذف/ترتيب بالسحب، ونجمة للمادة الحالية.
- **عدّاد الامتحان**: تنازلي بالأيام والساعات والدقايق والثواني مع اسم الامتحان.
- **الشكل**: وضع ليلي دافي، تحكم في إظهار الساعات/الدقايق/الثواني/الأيام، نظام ١٢/٢٤ ساعة، زجاج سائل وخط IBM Plex Sans Arabic.
- **الاستخدام**: منع نوم الشاشة، دايماً فوق كل النوافذ، ملء الشاشة بـ F11، والإعدادات والأصوات والمواد بتتحفظ محليًا (وضع portable: البيانات جنب الملف في مجلد `SaaClock-Data`).

## Features (English)

- **18 clock faces**: big digital, simple analog, analog with numerals, flip, rings, words, time and date, vertical, dotted, pomodoro, exam, analog with seconds, your day, cities, glow, single line, study, arc.
- **Navigation**: swipe left/right between faces, mouse wheel, or keyboard arrows. Long-press the screen to return to the clock.
- **Pomodoro**: 25/5 (adjustable), session counter, and today's focus minutes.
- **Focus sounds**: rain, nature, water, fire — mixable (2–3 at once) with an independent level per sound plus a master level. The tick is separate and never stops the sounds.
- **Tick**: every second, minute, or hour, with four tones (tick, light bell, chime, clock hands).
- **Subjects**: add, edit, delete and drag-reorder, with a star for the current subject.
- **Exam countdown**: days, hours, minutes and seconds, with the exam name.
- **Look**: warm night mode, toggles for hours/minutes/seconds/days, 12/24-hour format, liquid glass with IBM Plex Sans Arabic.
- **Everyday use**: prevents display sleep, always on top, F11 fullscreen, and settings, sounds and subjects are stored locally (portable mode keeps data next to the exe in `SaaClock-Data`).

---

## لقطات الشاشة — Screenshots

| | |
|---|---|
| ![رقمي كبير](screenshots/face-00.png) | ![عقارب بسيطة](screenshots/face-01.png) |
| ![قلاب](screenshots/face-03.png) | ![حلقات](screenshots/face-04.png) |
| ![بالحروف](screenshots/face-06.png) | ![نقطي](screenshots/face-08.png) |
| ![بومودورو](screenshots/face-09.png) | ![مدن](screenshots/face-13.png) |
| ![توهج](screenshots/face-14.png) | ![قوس](screenshots/face-17.png) |
| ![وضع ليلي](screenshots/night.png) | ![أصوات التركيز](screenshots/sheet-sounds.png) |

![الإعدادات](screenshots/sheet-settings.png)
![المواد](screenshots/sheet-subjects.png)
![المؤقت](screenshots/sheet-timer.png)

---

## التشغيل من المصدر — Run from source

محتاج Node.js 22 أو أحدث.

```bash
npm install
npm start
```

## بناء نسخة ويندوز — Build the Windows app

```bash
npm run dist:win
```

الناتج في `dist`: `StudyClock-1.0.0.exe` (ملف محمول يفتح من غير تثبيت) و`StudyClock-Setup-1.0.0.exe` (مثبت NSIS ليه اختصار على الديسكتوب وفي قائمة ابدأ، وبيتسطب للمستخدم من غير صلاحيات أدمن). ملف الـ workflow جاهز في `.github/workflows/windows.yml` (بيشتغل على push أو يدوي من تبويب Actions، وبيرفع الملفين كـ artifact).

The output is `dist/Saa-Clock-1.0.0.exe`, a single portable file that runs without installing. A GitHub Actions workflow is included in `.github/workflows/windows.yml` (runs on push or manually from the Actions tab and uploads the exe as an artifact).

## البنية — Structure

- `main.js` — النافذة، IPC، منع نوم الشاشة، وضع portable.
- `preload.js` — الجسر الآمن للواجهة.
- `src/index.html` + `src/styles.css` — الهيكل ونظام التصميم.
- `src/faces.js` — الأوشة الـ١٨.
- `src/audio.js` — محرك الصوت (Web Audio، خلط حقيقي وجدولة التيك).
- `src/app.js` — الحالة، الحفظ، السحب، الشيتات، الإعدادات.
- `assets/audio` — أصوات التركيز ونغمات التيك (مولّدة بـ `gen_audio.py`).
- `check.js` و `shot.js` — أدوات تطوير: فحص وقت التشغيل، وتصوير كل وش للمراجعة البصرية.

## الحقوق — Credits

جميع الحقوق محفوظة © أحمد عبد الحافظ

All rights reserved © Ahmed Abdelhafez
