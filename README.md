# Rick Astley Live - Веб-приложение бронирования и покупки билетов

Клиентское веб-приложение для просмотра расписания концертов, фильтрации цен, выбора мест на интерактивной схеме зала, работы с личным кабинетом и администрирования концертов с интеграцией Firebase Realtime Database / Auth и REST API (`fetch`).

## Ссылка на опубликованное приложение
- Деплой: `https://AzilkhanMaker.github.io/Acters_agregator/` *([или ссылка на Vercel / Netlify](https://actersagregator.vercel.app/))*

## Структура проекта
- `index.html` - главная страница с быстрой навигацией.
- `prices.html` - расписание концертов, фильтрация по городу, поиску и максимальной цене, категории билетов.
- `register.html` - регистрация пользователя, опциональный выбор мест на схеме зала и оформление заказа.
- `login.html` - вход в аккаунт и восстановление пароля через почту.
- `account.html` - личный кабинет, история заказов, интерактивная схема зала для покупки/брони и активация прав администратора.
- `admin-console.html` - консоль администратора для добавления артистов, настройки схемы зала и создания концертов.
- `css/style.css` - единые стили, адаптивность, схема зала, спиннер загрузки и уведомления (`toast`).
- `js/script.js` - клиентская логика, работа с Firebase и REST API (`async/await`, `fetch`, `try...catch`).

## API и источники данных
- **Firebase Realtime Database & Authentication** (`https://rick-46516-default-rtdb.europe-west1.firebasedatabase.app`):
  - `actors`, `concerts`, `tickets`, `orders`, `user_profiles`, `user_roles`, `user_cards` - чтение и обновление данных о концертах, местах, заказах и профилях.
- **REST API (`Fetch API`)**:
  - `GET https://jsonplaceholder.typicode.com/posts?_limit=2` - асинхронный GET-запрос при загрузке раздела расписания.
  - `POST https://jsonplaceholder.typicode.com/posts` - асинхронный POST-запрос при создании концерта с обработкой сетевых ошибок и индикатором загрузки.
