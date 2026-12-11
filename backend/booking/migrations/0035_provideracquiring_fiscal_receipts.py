from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("booking", "0034_client_migrate_request"),
    ]

    operations = [
        migrations.AddField(
            model_name="provideracquiring",
            name="fiscal_receipts_enabled",
            field=models.BooleanField(
                default=False,
                help_text="Передавать объект receipt в ЮKassa (54‑ФЗ). Несовместимо с «Мой налог».",
            ),
        ),
        migrations.AddField(
            model_name="provideracquiring",
            name="fiscal_tax_system_code",
            field=models.PositiveSmallIntegerField(
                default=2,
                help_text="СНО для чека ЮKassa: 1 ОСН, 2 УСН доход, 3 УСН доход-расход, 4 ЕНВД, 5 ЕСХН, 6 патент.",
            ),
        ),
        migrations.AddField(
            model_name="provideracquiring",
            name="fiscal_vat_code",
            field=models.PositiveSmallIntegerField(
                default=6,
                help_text="Код НДС ЮKassa: 1=20%, 2=10%, 3=20/120, 4=10/110, 5=0%, 6=без НДС.",
            ),
        ),
    ]
