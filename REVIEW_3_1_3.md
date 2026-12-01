# v3.1.3 — проверка
- Заменён ночной баннер на предоставленное изображение, WebP 2048×682.
- Исправлен конфликт CSS background: размер, позиция, повтор; мобильное правило сохранено.
- 19 JS файлов: node --check без ошибок.
- 30 CSS файлов: верхнеуровневый синтаксический разбор tinycss2 без ошибок (не проверка всех деклараций).
- Два HTML: нет повторяющихся ID и отсутствующих локальных script/link/img.
- Chromium запускается, но навигация на локальный HTTP заблокирована политикой среды. Полноценные сценарии, дизайн, производительность и RLS на действующей базе не подтверждены.
- SQL и бизнес-логика не изменены.


## v3.1.5 follow-up
- Fixed light-theme text and navigation cards on the workshop landing screen.
- Added a separate current-day marker in the calendar, independent of the selected day.
- Added night-theme calendar colors and a clear gold current-day indicator.
