from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        CLIENT = "client", "Клиент"
        PROVIDER = "provider", "Исполнитель"
        STAFF = "staff", "Сотрудник"

    class ProviderSphere(models.TextChoices):
        HAIR_SALON = "hair_salon", "Салон красоты"
        SERVICE_CENTER = "service_center", "Автосервис"
        DRIVING_INSTRUCTOR = "driving_instructor", "Автоинструктор"
        CAFE_RESTAURANT = "cafe_restaurant", "Кафе и рестораны"
        MARKETPLACES = "marketplaces", "Маркетплейсы"
        SHOPS = "shops", "Магазины"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CLIENT)
    phone = models.CharField(max_length=30, blank=True)
    patronymic = models.CharField(max_length=150, blank=True)
    email_verification_token = models.CharField(max_length=64, blank=True)
    email_verified = models.BooleanField(default=False)
    organization_name = models.CharField(max_length=180, blank=True)
    organization_address = models.TextField(blank=True, default="")
    organization_entrance = models.CharField(max_length=32, blank=True, default="")
    organization_floor = models.CharField(max_length=32, blank=True, default="")
    organization_apartment = models.CharField(max_length=64, blank=True, default="")
    organization_intercom = models.CharField(max_length=64, blank=True, default="")
    organization_address_extra = models.CharField(max_length=255, blank=True, default="")
    organization_latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    organization_longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    provider_sphere = models.CharField(
        max_length=30, choices=ProviderSphere.choices, blank=True
    )
    last_seen_at = models.DateTimeField(null=True, blank=True)
    booking_confirm_message_default = models.TextField(
        blank=True,
        default="",
        help_text="Сообщение клиенту при подтверждении записи.",
    )
    booking_cancel_message_default = models.TextField(
        blank=True,
        default="",
        help_text="Сообщение клиенту при отмене записи организацией.",
    )
    booking_done_message_default = models.TextField(
        blank=True,
        default="",
        help_text="Сообщение клиенту при отметке «услуга оказана».",
    )
    organization_working_hours = models.JSONField(
        blank=True,
        default=dict,
        help_text="Расписание: ключи mon..sun, значения {open, close, closed}.",
    )
    organization_phones = models.JSONField(
        blank=True,
        default=list,
        help_text="Телефоны организации для клиентов.",
    )
    organization_websites = models.JSONField(
        blank=True,
        default=list,
        help_text="Сайты организации для клиентов (URL).",
    )
    organization_card_note = models.TextField(
        blank=True,
        default="",
        help_text="Дополнительная информация в карточке организации.",
    )
    anonymous_seat_count = models.PositiveSmallIntegerField(
        default=0,
        help_text="Сколько мест «Без сотрудников N» доступно в календаре интервалов.",
    )
    consent_privacy_at = models.DateTimeField(null=True, blank=True)
    consent_offer_at = models.DateTimeField(null=True, blank=True)
    age_confirmed_at = models.DateTimeField(null=True, blank=True)
    consent_privacy_version = models.CharField(max_length=32, blank=True, default="")
    consent_offer_version = models.CharField(max_length=32, blank=True, default="")
    consent_ip = models.GenericIPAddressField(null=True, blank=True)
    consent_user_agent = models.CharField(max_length=512, blank=True, default="")
    account_deleted_at = models.DateTimeField(null=True, blank=True)
    organization_slug = models.SlugField(
        max_length=80,
        unique=True,
        null=True,
        blank=True,
        help_text="Публичный URL /o/<slug>/",
    )
    is_demo = models.BooleanField(
        default=False,
        db_index=True,
        help_text="Общий демо-аккаунт: при выходе из демо пользовательские данные откатываются.",
    )
    map_hidden = models.BooleanField(
        default=False,
        db_index=True,
        help_text="Скрыть организацию на карте и в публичном каталоге (тестовые аккаунты).",
    )
    provider_authority_confirmed_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="Подтверждение права оказывать услуги / лицензии (если требуется).",
    )
    provider_license_number = models.CharField(
        max_length=120,
        blank=True,
        default="",
        help_text="Номер лицензии организации (необязательно).",
    )
    notify_booking_reminders = models.BooleanField(
        default=True,
        help_text="Клиент: получать напоминания о записи (24ч / 2ч).",
    )
    notify_booking_status = models.BooleanField(
        default=True,
        help_text="Клиент: уведомления о подтверждении / отмене / завершении.",
    )
    platform_tour_completed = models.BooleanField(
        default=False,
        help_text="Онбординг: пользователь завершил или пропустил тур по кабинету.",
    )
    telegram_chat_id = models.CharField(
        max_length=64,
        blank=True,
        default="",
        db_index=True,
        help_text="Telegram chat_id после /start у бота организации или платформы.",
    )
    max_user_id = models.CharField(
        max_length=64,
        blank=True,
        default="",
        db_index=True,
        help_text="MAX user id после привязки.",
    )
    telegram_link_token = models.CharField(max_length=64, blank=True, default="")
    yandex_id = models.CharField(
        max_length=64,
        blank=True,
        default="",
        db_index=True,
        help_text="ID аккаунта Яндекс ID.",
    )
    vk_id = models.CharField(
        max_length=64,
        blank=True,
        default="",
        db_index=True,
        help_text="ID VK ID (вход через VK, ОК или Mail).",
    )
    avatar_image = models.ImageField(
        upload_to="user_avatars/%Y/%m/",
        blank=True,
        null=True,
        help_text="Аватар пользователя (чаты, база клиентов, профиль).",
    )

    def username_is_provisional(self) -> bool:
        """Служебный логин после OAuth (vk_123, ya_…, tg_…) — нужно заменить своим."""
        import re

        name = (self.username or "").strip()
        return bool(re.match(r"^(vk|ya|tg|user)_\d+$", name, re.IGNORECASE))

    def needs_credentials_setup(self) -> bool:
        """После соцвхода нужно задать свой логин и/или пароль для входа логин+пароль."""
        if getattr(self, "is_demo", False):
            return False
        if not self.has_usable_password():
            return True
        return self.username_is_provisional()

    def profile_is_complete(self) -> bool:
        if getattr(self, "is_demo", False):
            return True
        if self.role == self.Role.STAFF:
            return True
        if not (self.first_name or "").strip() or not (self.last_name or "").strip():
            return False
        if self.role != self.Role.PROVIDER:
            return True
        if not (self.provider_sphere or "").strip():
            return False
        if not (self.organization_name or "").strip():
            return False
        if self.provider_sphere != self.ProviderSphere.MARKETPLACES:
            if not (self.organization_address or "").strip():
                return False
        return bool(self.provider_authority_confirmed_at)


class ProviderGalleryPhoto(models.Model):
    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="gallery_photos",
    )
    image = models.ImageField(upload_to="org_gallery/%Y/%m/")
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "id"]
