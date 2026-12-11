"""Шаблон каталога занятий для сферы «Автоинструктор»."""

from __future__ import annotations

from typing import Any

DRIVING_INSTRUCTOR_CATALOG: dict[str, Any] = {
    "sphere": "driving_instructor",
    "label": "Автоинструктор",
    "categories": [
        {
            "slug": "drive-city",
            "name": "Город",
            "subcategories": [
                {
                    "slug": "drive-city-basic",
                    "name": "Базовое вождение",
                    "services": [
                        {
                            "slug": "drive-city-60",
                            "name": "Занятие в городе · 60 мин",
                            "duration_minutes": 60,
                            "price": "1500",
                        },
                        {
                            "slug": "drive-city-90",
                            "name": "Занятие в городе · 90 мин",
                            "duration_minutes": 90,
                            "price": "2100",
                        },
                        {
                            "slug": "drive-city-120",
                            "name": "Занятие в городе · 120 мин",
                            "duration_minutes": 120,
                            "price": "2700",
                        },
                    ],
                },
                {
                    "slug": "drive-city-skills",
                    "name": "Навыки в городе",
                    "services": [
                        {
                            "slug": "drive-park",
                            "name": "Парковка и маневрирование",
                            "duration_minutes": 60,
                            "price": "1600",
                        },
                        {
                            "slug": "drive-rush",
                            "name": "Плотный трафик и перекрёстки",
                            "duration_minutes": 90,
                            "price": "2200",
                        },
                        {
                            "slug": "drive-night",
                            "name": "Вождение вечером / ночью",
                            "duration_minutes": 60,
                            "price": "1800",
                        },
                    ],
                },
            ],
        },
        {
            "slug": "drive-track",
            "name": "Трасса и площадка",
            "subcategories": [
                {
                    "slug": "drive-track-main",
                    "name": "Трасса",
                    "services": [
                        {
                            "slug": "drive-highway-90",
                            "name": "Занятие на трассе · 90 мин",
                            "duration_minutes": 90,
                            "price": "2300",
                        },
                        {
                            "slug": "drive-highway-120",
                            "name": "Занятие на трассе · 120 мин",
                            "duration_minutes": 120,
                            "price": "2900",
                        },
                    ],
                },
                {
                    "slug": "drive-yard",
                    "name": "Площадка",
                    "services": [
                        {
                            "slug": "drive-yard-60",
                            "name": "Площадка: старт / эстакада / змейка",
                            "duration_minutes": 60,
                            "price": "1400",
                        },
                        {
                            "slug": "drive-yard-90",
                            "name": "Площадка · расширенное · 90 мин",
                            "duration_minutes": 90,
                            "price": "1900",
                        },
                    ],
                },
            ],
        },
        {
            "slug": "drive-exam",
            "name": "Экзамен и сопровождение",
            "subcategories": [
                {
                    "slug": "drive-exam-prep",
                    "name": "Подготовка",
                    "services": [
                        {
                            "slug": "drive-exam-route",
                            "name": "Разбор экзаменационного маршрута",
                            "duration_minutes": 90,
                            "price": "2400",
                        },
                        {
                            "slug": "drive-exam-mock",
                            "name": "Пробный экзамен",
                            "duration_minutes": 60,
                            "price": "2000",
                        },
                        {
                            "slug": "drive-exam-support",
                            "name": "Сопровождение на экзамен в ГИБДД",
                            "duration_minutes": 180,
                            "price": "4500",
                        },
                    ],
                },
                {
                    "slug": "drive-theory",
                    "name": "Теория",
                    "services": [
                        {
                            "slug": "drive-theory-60",
                            "name": "Разбор ПДД · 60 мин",
                            "duration_minutes": 60,
                            "price": "1200",
                        },
                        {
                            "slug": "drive-tickets",
                            "name": "Билеты и ошибки · 60 мин",
                            "duration_minutes": 60,
                            "price": "1200",
                        },
                    ],
                },
            ],
        },
    ],
}
