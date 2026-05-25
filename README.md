# Дневник путешествий - кейс-задача № 5

Fullstack-приложение для ведения дневника путешествий. Пользователь может зарегистрироваться, войти в систему, создать запись о путешествии, редактировать и удалять свои записи, а также просматривать публичные путешествия других пользователей

![demo](./docs/imgs/demka.jpg)

## Стек

- Backend: Golang + Gin
- Frontend: ReactJS + TypeScript + Vite + Mantine UI
- База данных: **PostgreSQL** в `docker-compose.yml`

## Реализованные функции

1. Регистрация и вход пользователя с JWT-авторизацией
2. Просмотр текущего профиля пользователя
3. Создание записи о путешествии
4. Просмотр публичных путешествий других пользователей
5. Просмотр своих путешествий в отдельном разделе
6. Редактирование и удаление своих путешествий
7. Поиск публичных путешествий по названию, описанию, стране и городу
8. Настраиваемая публичность записи: публичная запись видна всем, приватная — только автору
9. Функции о путешествии из условия кейса:
   - местоположение с геопозицией: страна, город, широта и долгота
   - изображения мест через список URL
   - стоимость путешествия и валюта
   - места культурного наследия
   - места для посещения
   - оценки транспорта, безопасности, населённости и растительности

## Структура проекта

```
.
├── backend
│   ├── cmd
│   │   └── api
│   │       └── main.go
│   ├── go.mod
│   ├── go.sum
│   ├── internal
│   │   ├── auth
│   │   │   ├── jwt.go
│   │   │   └── password.go
│   │   ├── config
│   │   │   └── config.go
│   │   ├── db
│   │   │   └── db.go
│   │   ├── http
│   │   │   ├── handlers.go
│   │   │   ├── middleware.go
│   │   │   └── router.go
│   │   └── models
│   │       └── models.go
│   └── Makefile
├── docker-compose.yml
├── docs
│   └── imgs
│       └── demka.jpg
├── frontend
│   ├── index.html
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── src
│   │   ├── api
│   │   │   └── client.ts
│   │   ├── App.tsx
│   │   ├── components
│   │   │   └── JourneyCard.tsx
│   │   ├── main.tsx
│   │   ├── pages
│   │   │   ├── AuthPage.tsx
│   │   │   ├── ExplorePage.tsx
│   │   │   ├── JourneyDetailsPage.tsx
│   │   │   ├── JourneyFormPage.tsx
│   │   │   └── MyJourneysPage.tsx
│   │   ├── providers
│   │   │   └── AuthProvider.tsx
│   │   ├── styles.css
│   │   └── types.ts
│   ├── tsconfig.json
│   └── vite.config.ts
├── Makefile
└── README.md
```

## Быстрый запуск

### 1. Запуск БД

```bash
docker compose up -d
```

### 2. Запуск backend

```bash
cd backend
cp .env.example .env
make run
```
При старте API автоматически создаёт необходимые таблицы в PostgreSQL

### 3. Запуск frontend

```bash
cd frontend
pnpm i
pnpm dev
```

## API

### Auth

| Метод | URL | Описание |
|---|---|---|
| `POST` | `/api/auth/register` | Регистрация пользователя |
| `POST` | `/api/auth/login` | Вход пользователя |
| `GET` | `/api/me` | Профиль текущего пользователя |

### Journeys

| Метод | URL | Доступ | Описание |
|---|---|---|---|
| `GET` | `/api/journeys` | публичный | Список публичных путешествий |
| `GET` | `/api/journeys/:id` | публичный/автор | Просмотр путешествия |
| `GET` | `/api/me/journeys` | авторизованный | Мои путешествия |
| `POST` | `/api/journeys` | авторизованный | Создать путешествие |
| `PUT` | `/api/journeys/:id` | автор | Обновить путешествие |
| `DELETE` | `/api/journeys/:id` | автор | Удалить путешествие |

Пример тела запроса для создания путешествия:

```json
{
  "title": "Весенний Петербург",
  "description": "Маршрут на три дня по главным местам города.",
  "country": "Россия",
  "city": "Санкт-Петербург",
  "latitude": 59.9343,
  "longitude": 30.3351,
  "startDate": "2026-04-10",
  "endDate": "2026-04-13",
  "cost": 42000,
  "currency": "RUB",
  "images": ["https://example.com/spb.jpg"],
  "heritageSites": ["Эрмитаж", "Петропавловская крепость"],
  "placesToVisit": ["Новая Голландия", "Исаакиевский собор"],
  "transportRating": 8,
  "safetyRating": 9,
  "crowdRating": 7,
  "natureRating": 6,
  "isPublic": true
}
```

## Улучшения в планах

- Комментарии и лайки к публичным путешествиям.
- Подписки на пользователей и персональная лента путешествий.
- Загрузка фотографий через drag-and-drop.
- Интерактивная карта маршрута.
- Экспорт дневника в PDF.
- Фильтрация по бюджету, стране, оценкам и датам.
