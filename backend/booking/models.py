from django.conf import settings
from django.db import models


def default_staff_permissions():
    return {
        "manage_bookings": True,
        "manage_intervals": False,
        "manage_services": False,
        "manage_chats": True,
        "manage_client_chats": True,
        "manage_staff": False,
        "can_delegate_permissions": False,
        "manage_inspections": False,
        "marketplace_view_keys": False,
        "marketplace_manage_orders": True,
        "marketplace_manage_catalog": False,
        # Кафе / ресторан
        "cafe_orders": True,
        "cafe_kitchen": False,
        "cafe_seating": True,
        "cafe_delivery": False,
        "cafe_menu": False,
        "cafe_settings": False,
    }


class AvailabilitySlot(models.Model):
    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="slots"
    )
    staff = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="staff_slots",
    )
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    is_booked = models.BooleanField(default=False)
    hold_label = models.CharField(max_length=120, blank=True, default="")
    anonymous_index = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        help_text="Номер «Без сотрудников N» при staff=null.",
    )
    service_ids = models.JSONField(
        blank=True,
        default=list,
        help_text="Для «Без сотрудников»: ID услуг, которые можно оказать в этом интервале. Пусто — все услуги.",
    )
    recurrence_group = models.CharField(max_length=64, blank=True, default="")
    location = models.ForeignKey(
        "locations.ProviderLocation",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="slots",
        help_text="Филиал; пусто — основной адрес организации.",
    )


class Booking(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "New"
        CONFIRMED = "confirmed", "Confirmed"
        ARRIVED = "arrived", "Клиент пришёл"
        NO_SHOW = "no_show", "Не пришёл"
        CANCELLED = "cancelled", "Cancelled"
        DONE = "done", "Done"

    client = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="client_bookings"
    )
    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="provider_bookings"
    )
    service = models.ForeignKey("catalog.Service", on_delete=models.PROTECT, related_name="bookings")
    slot = models.OneToOneField(
        AvailabilitySlot,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="booking",
    )
    staff = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="staff_bookings",
    )
    location = models.ForeignKey(
        "locations.ProviderLocation",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="bookings",
        help_text="Филиал записи (копируется со слота).",
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    comment = models.CharField(max_length=250, blank=True)
    selected_options = models.JSONField(
        blank=True,
        default=list,
        help_text="Снимок выбранных допов: [{id,name,price,extra_minutes}, …]",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    payment_status = models.CharField(
        max_length=20,
        default="none",
        choices=[
            ("none", "Без оплаты"),
            ("pending", "Ожидает оплату"),
            ("paid", "Оплачено"),
            ("expired", "Оплата не прошла"),
        ],
        db_index=True,
    )
    prepay_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    loyalty_points_redeemed = models.PositiveIntegerField(
        default=0,
        help_text="Сколько баллов списано при создании записи.",
    )
    loyalty_discount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Скидка в рублях за списанные баллы (учитывается в предоплате).",
    )
    yookassa_payment_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    payment_url = models.URLField(blank=True, default="")
    paid_at = models.DateTimeField(null=True, blank=True)
    reminder_24h_sent = models.BooleanField(default=False)
    reminder_2h_sent = models.BooleanField(default=False)
    client_package = models.ForeignKey(
        "ClientPackage",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="bookings_used",
        help_text="Абонемент, списанный при оплате/записи.",
    )
    client_confirm_token = models.CharField(
        max_length=64,
        blank=True,
        default="",
        db_index=True,
        help_text="Токен публичной ссылки «подтвердить визит».",
    )
    client_confirmed_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="Когда клиент подтвердил визит по ссылке.",
    )


class ProviderAcquiring(models.Model):
    class PrepayMode(models.TextChoices):
        OFF = "off", "Выключена"
        PERCENT = "percent", "Частичная"
        FULL = "full", "Полная"

    provider = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="acquiring",
    )
    payment_provider = models.CharField(
        max_length=32,
        default="yookassa",
        choices=[
            ("yookassa", "ЮKassa"),
            ("tbank", "Т‑Банк"),
            ("cloudpayments", "CloudPayments"),
            ("robokassa", "Robokassa"),
        ],
    )
    yookassa_shop_id = models.CharField(max_length=64, blank=True, default="")
    yookassa_secret_key = models.CharField(max_length=128, blank=True, default="")
    tbank_terminal_key = models.CharField(max_length=128, blank=True, default="")
    tbank_password = models.CharField(max_length=128, blank=True, default="")
    cloudpayments_public_id = models.CharField(max_length=128, blank=True, default="")
    cloudpayments_api_secret = models.CharField(max_length=128, blank=True, default="")
    robokassa_merchant_login = models.CharField(max_length=128, blank=True, default="")
    robokassa_password1 = models.CharField(max_length=128, blank=True, default="")
    robokassa_password2 = models.CharField(max_length=128, blank=True, default="")
    calendar_ics_token = models.CharField(max_length=64, blank=True, default="", db_index=True)
    prepay_mode = models.CharField(
        max_length=16,
        choices=PrepayMode.choices,
        default=PrepayMode.OFF,
    )
    prepay_percent = models.PositiveSmallIntegerField(
        default=50,
        help_text="Процент предоплаты при режиме «частичная» (1–100).",
    )
    fiscal_receipts_enabled = models.BooleanField(
        default=False,
        help_text="Передавать объект receipt в ЮKassa (54‑ФЗ). Несовместимо с «Мой налог».",
    )
    fiscal_tax_system_code = models.PositiveSmallIntegerField(
        default=2,
        help_text="СНО для чека ЮKassa: 1 ОСН, 2 УСН доход, 3 УСН доход-расход, 4 ЕНВД, 5 ЕСХН, 6 патент.",
    )
    fiscal_vat_code = models.PositiveSmallIntegerField(
        default=6,
        help_text="Код НДС ЮKassa: 1=20%, 2=10%, 3=20/120, 4=10/110, 5=0%, 6=без НДС.",
    )
    updated_at = models.DateTimeField(auto_now=True)

    def has_yookassa(self) -> bool:
        return bool((self.yookassa_shop_id or "").strip() and (self.yookassa_secret_key or "").strip())

    def payment_creds(self) -> dict:
        return {
            "shop_id": self.yookassa_shop_id,
            "secret_key": self.yookassa_secret_key,
            "terminal_key": self.tbank_terminal_key,
            "password": self.tbank_password,
            "public_id": self.cloudpayments_public_id,
            "api_secret": self.cloudpayments_api_secret,
            "merchant_login": self.robokassa_merchant_login,
            "password1": self.robokassa_password1,
            "password2": self.robokassa_password2,
        }

    def has_payment_keys(self) -> bool:
        from payments.gateway import provider_ready

        return provider_ready(self.payment_provider, self.payment_creds())


DEFAULT_REMINDER_TEMPLATE = (
    "Напоминание: запись в {org} на {service} — {date}. Ждём вас! Вместе"
)
DEFAULT_NEW_BOOKING_TEMPLATE = "Новая запись в {org}: {service} — {date}."
DEFAULT_CLIENT_NEW_BOOKING_TEMPLATE = (
    "Вы записаны в {org} на {service} — {date}. Подтвердите визит в кабинете Вместе."
)
DEFAULT_WINBACK_TEMPLATE = (
    "Давно не виделись в {org}! Последний визит был {weeks} нед. назад. "
    "Запишитесь снова — мы будем рады. Вместе"
)


class ProviderMessagingSettings(models.Model):
    provider = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="messaging_settings",
    )
    remind_clients = models.BooleanField(default=True)
    remind_org = models.BooleanField(default=True)
    notify_org_on_new = models.BooleanField(default=True)
    notify_client_on_new = models.BooleanField(
        default=True,
        help_text="Автоматически сообщать клиенту о новой записи (подтверждение / детали).",
    )
    send_client_confirm_link = models.BooleanField(
        default=True,
        help_text="Вкладывать в сообщение клиенту ссылку на подтверждение визита.",
    )
    client_new_booking_template = models.TextField(blank=True, default="")
    winback_enabled = models.BooleanField(
        default=False,
        help_text="Напоминать клиентам, которые давно не были.",
    )
    winback_weeks = models.PositiveSmallIntegerField(
        default=4,
        help_text="Сколько недель без визита, чтобы отправить напоминание.",
    )
    winback_template = models.TextField(blank=True, default="")
    enable_telegram = models.BooleanField(default=False)
    enable_max = models.BooleanField(default=False)
    enable_whatsapp = models.BooleanField(default=False)
    enable_sms = models.BooleanField(default=False)
    enable_email = models.BooleanField(
        default=True,
        help_text="Письма клиентам о записи (если указан email).",
    )
    telegram_bot_token = models.CharField(max_length=128, blank=True, default="")
    telegram_notify_chat_id = models.CharField(max_length=64, blank=True, default="")
    max_bot_token = models.CharField(max_length=128, blank=True, default="")
    max_notify_chat_id = models.CharField(max_length=64, blank=True, default="")
    wa_api_url = models.CharField(max_length=255, blank=True, default="https://api.green-api.com")
    wa_id_instance = models.CharField(max_length=64, blank=True, default="")
    wa_api_token = models.CharField(max_length=128, blank=True, default="")
    sms_api_id = models.CharField(max_length=128, blank=True, default="")
    reminder_template = models.TextField(blank=True, default="")
    new_booking_template = models.TextField(blank=True, default="")
    telegram_org_link_token = models.CharField(max_length=64, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    def reminder_text(self) -> str:
        return (self.reminder_template or "").strip() or DEFAULT_REMINDER_TEMPLATE

    def new_booking_text(self) -> str:
        return (self.new_booking_template or "").strip() or DEFAULT_NEW_BOOKING_TEMPLATE

    def client_new_booking_text(self) -> str:
        return (self.client_new_booking_template or "").strip() or DEFAULT_CLIENT_NEW_BOOKING_TEMPLATE

    def winback_text(self) -> str:
        return (self.winback_template or "").strip() or DEFAULT_WINBACK_TEMPLATE

    def resolved_telegram_bot_token(self) -> str:
        """Org token, else platform TELEGRAM_BOT_TOKEN from .env."""
        org = (self.telegram_bot_token or "").strip()
        if org:
            return org
        from django.conf import settings as dj_settings

        return (getattr(dj_settings, "TELEGRAM_BOT_TOKEN", None) or "").strip()

    def has_telegram(self) -> bool:
        return bool(self.resolved_telegram_bot_token() and (self.telegram_notify_chat_id or "").strip())

    def has_max(self) -> bool:
        return bool((self.max_bot_token or "").strip() and (self.max_notify_chat_id or "").strip())

    def has_whatsapp(self) -> bool:
        return bool((self.wa_id_instance or "").strip() and (self.wa_api_token or "").strip())

    def has_sms_org(self) -> bool:
        return bool((self.sms_api_id or "").strip())


class ProviderStaff(models.Model):
    class InvitationStatus(models.TextChoices):
        PENDING = "pending", "Ожидает подтверждения"
        ACCEPTED = "accepted", "Принято"
        REJECTED = "rejected", "Отклонено"

    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="staff_links"
    )
    staff = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="provider_links"
    )
    display_name = models.CharField(max_length=120, blank=True)
    job_title = models.CharField(max_length=120, blank=True)
    avatar_image = models.ImageField(
        upload_to="staff_avatars/%Y/%m/",
        null=True,
        blank=True,
    )
    bio = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)
    invitation_status = models.CharField(
        max_length=20,
        choices=InvitationStatus.choices,
        default=InvitationStatus.ACCEPTED,
    )
    permissions = models.JSONField(blank=True, default=default_staff_permissions)
    assigned_services = models.ManyToManyField(
        "catalog.Service", blank=True, related_name="staff_assignments"
    )
    assigned_categories = models.ManyToManyField(
        "catalog.ServiceCategory", blank=True, related_name="staff_assignments"
    )

    class Meta:
        unique_together = [("provider", "staff")]


class ProviderStaffPortfolioPhoto(models.Model):
    staff_link = models.ForeignKey(
        ProviderStaff,
        on_delete=models.CASCADE,
        related_name="portfolio_photos",
    )
    image = models.ImageField(upload_to="staff_portfolio_photos/%Y/%m/")
    created_at = models.DateTimeField(auto_now_add=True)


class WinbackReminderLog(models.Model):
    """Last win-back reminder per (provider, client) to avoid spam."""

    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="winback_logs",
    )
    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="winback_received",
    )
    last_sent_at = models.DateTimeField(auto_now=True)
    weeks_at_send = models.PositiveSmallIntegerField(default=4)

    class Meta:
        unique_together = [("provider", "client")]


class VisitPackage(models.Model):
    """Абонемент / пакет визитов (шаблон, который продаёт салон)."""

    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="visit_packages",
    )
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True, default="")
    visits_count = models.PositiveSmallIntegerField(default=5)
    price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    validity_days = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        help_text="Срок действия с покупки, дней. Пусто — без срока.",
    )
    services = models.ManyToManyField(
        "catalog.Service",
        blank=True,
        related_name="visit_packages",
        help_text="Пусто — любой визит к этой организации.",
    )
    is_active = models.BooleanField(default=True)
    cover_image = models.ImageField(
        upload_to="visit_packages/%Y/%m/",
        null=True,
        blank=True,
        help_text="Обложка абонемента для карточки организации.",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]


class ClientPackage(models.Model):
    """Купленный абонемент клиента."""

    class Status(models.TextChoices):
        ACTIVE = "active", "Активен"
        EXHAUSTED = "exhausted", "Израсходован"
        EXPIRED = "expired", "Истёк"
        CANCELLED = "cancelled", "Отменён"

    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="client_packages",
    )
    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="owned_packages",
    )
    package = models.ForeignKey(
        VisitPackage,
        on_delete=models.PROTECT,
        related_name="purchases",
    )
    visits_total = models.PositiveSmallIntegerField()
    visits_remaining = models.PositiveSmallIntegerField()
    purchased_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    note = models.CharField(max_length=250, blank=True, default="")
    reminder_1d_sent = models.BooleanField(default=False)

    class Meta:
        ordering = ["-purchased_at"]


class LoyaltySettings(models.Model):
    provider = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="loyalty_settings",
    )
    enabled = models.BooleanField(default=False)
    points_per_visit = models.PositiveIntegerField(
        default=1,
        help_text="Баллы за каждый завершённый визит.",
    )
    points_per_100_rub = models.PositiveIntegerField(
        default=0,
        help_text="Доп. баллы за каждые 100 ₽ чека (0 — выкл).",
    )
    rub_per_point = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=1,
        help_text="Сколько рублей скидки даёт 1 балл при списании.",
    )
    welcome_bonus = models.PositiveIntegerField(default=0)
    # Какие поля показывать в CRM «Помнить всё» (галочки мастера)
    client_memory_fields = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class LoyaltyAccount(models.Model):
    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="loyalty_accounts",
    )
    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="loyalty_balances",
    )
    balance = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [("provider", "client")]


class ProviderClientCard(models.Model):
    """CRM-память мастера о клиенте: техкарта + личные предпочтения."""

    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="client_memory_cards",
    )
    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="provider_memory_cards",
    )
    # Структурированная техкарта (краска, ресницы, ногти, воск…)
    tech = models.JSONField(default=dict, blank=True)
    # Личные особенности (музыка, напиток, аллергии, темы разговора…)
    personal = models.JSONField(default=dict, blank=True)
    technical_notes = models.TextField(blank=True, default="")
    preferences_notes = models.TextField(blank=True, default="")
    # Надёжность / чёрный список / источник привлечения
    is_blocked = models.BooleanField(
        default=False,
        help_text="Блокировка онлайн-записи (чёрный список).",
    )
    no_show_count = models.PositiveSmallIntegerField(
        default=0,
        help_text="Сколько раз клиент не пришёл без предупреждения.",
    )
    acquisition_source = models.CharField(
        max_length=120,
        blank=True,
        default="",
        help_text="Откуда пришёл: соцсети, рекомендация, реклама…",
    )
    hidden = models.BooleanField(
        default=False,
        help_text="Скрыть из базы клиентов организации.",
    )
    updated_at = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["provider", "client"], name="uniq_provider_client_memory"),
        ]
        ordering = ["-updated_at"]


class LoyaltyLedger(models.Model):
    account = models.ForeignKey(
        LoyaltyAccount,
        on_delete=models.CASCADE,
        related_name="entries",
    )
    delta = models.IntegerField()
    reason = models.CharField(max_length=64)
    booking = models.ForeignKey(
        Booking,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="loyalty_entries",
    )
    note = models.CharField(max_length=250, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class WaitlistEntry(models.Model):
    """Лист ожидания: клиент ждёт освобождения слота по услуге."""

    class Status(models.TextChoices):
        WAITING = "waiting", "Ждёт"
        NOTIFIED = "notified", "Уведомлён"
        BOOKED = "booked", "Записался"
        CANCELLED = "cancelled", "Отменён"

    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="waitlist_entries",
    )
    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="client_waitlist",
    )
    service = models.ForeignKey(
        "catalog.Service",
        on_delete=models.CASCADE,
        related_name="waitlist_entries",
    )
    staff = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="staff_waitlist",
    )
    preferred_date = models.DateField(null=True, blank=True)
    comment = models.CharField(max_length=250, blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.WAITING, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    notified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["created_at"]


class ClientMigrateRequest(models.Model):
    """Заявка мастера на перенос базы клиентов (оператор импортирует вручную)."""

    class Status(models.TextChoices):
        NEW = "new", "Новая"
        IN_PROGRESS = "in_progress", "В работе"
        DONE = "done", "Готово"
        REJECTED = "rejected", "Отклонена"

    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="client_migrate_requests",
    )
    file = models.FileField(upload_to="client_migrate/%Y/%m/", blank=True)
    source_note = models.TextField(
        blank=True,
        default="",
        help_text="Откуда переносим / комментарий мастера.",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )
    result_detail = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Migrate#{self.pk} provider={self.provider_id} {self.status}"
