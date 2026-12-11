# Generated manually: driving_instructor sphere

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0022_user_avatar_image"),
    ]

    operations = [
        migrations.AlterField(
            model_name="user",
            name="provider_sphere",
            field=models.CharField(
                blank=True,
                choices=[
                    ("hair_salon", "Салон красоты"),
                    ("service_center", "Автосервис"),
                    ("driving_instructor", "Автоинструктор"),
                    ("cafe_restaurant", "Кафе и рестораны"),
                    ("marketplaces", "Маркетплейсы"),
                    ("shops", "Магазины"),
                ],
                max_length=30,
            ),
        ),
    ]
