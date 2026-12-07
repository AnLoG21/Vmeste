package space.vsevmeste.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;

import com.capacitorjs.plugins.pushnotifications.PushNotificationsPlugin;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * Owns FCM delivery for the app (Capacitor MessagingService is removed in the merge).
 * On barrier_open: dial via TelecomManager even when the phone is locked / app is backgrounded.
 * Starting activities from background is restricted on Android 10+ — do not rely on that alone.
 */
public class BarrierFirebaseMessagingService extends FirebaseMessagingService {
    private static final String TAG = "BarrierFcm";
    private static final String CHANNEL_ID = MainActivity.CHANNEL_ID;
    private static final String BARRIER_CHANNEL_ID = "vmeste_barrier_calls";
    private static final int NOTIFY_ID = 77001;

    @Override
    public void onNewToken(@NonNull String token) {
        super.onNewToken(token);
        try {
            PushNotificationsPlugin.onNewToken(token);
        } catch (Exception e) {
            Log.w(TAG, "forward onNewToken", e);
        }
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        Map<String, String> data = message.getData();
        String kind = data != null ? data.get("kind") : null;

        if ("barrier_open".equals(kind)) {
            handleBarrierOpen(data);
            try {
                PushNotificationsPlugin.sendRemoteMessage(message);
            } catch (Exception e) {
                Log.w(TAG, "forward barrier to Cap", e);
            }
            return;
        }

        try {
            PushNotificationsPlugin.sendRemoteMessage(message);
        } catch (Exception e) {
            Log.w(TAG, "forward to Cap", e);
            super.onMessageReceived(message);
        }
    }

    private void handleBarrierOpen(Map<String, String> data) {
        String number = data != null ? data.get("dial_number") : null;
        String title = data != null && data.containsKey("title") ? data.get("title") : "Шлагбаум";
        String body = data != null && data.containsKey("body") ? data.get("body") : "Открыть";

        boolean dialed = false;
        if (number != null && !number.trim().isEmpty()) {
            try {
                if (BarrierCallHelper.hasCallPermission(this)) {
                    dialed = BarrierCallHelper.placeCallReliable(this, number.trim());
                    Log.i(TAG, "barrier auto-dial result=" + dialed + " num=" + number.trim());
                } else {
                    Log.w(TAG, "CALL_PHONE missing — cannot auto-call");
                }
            } catch (Exception e) {
                Log.e(TAG, "auto-call failed", e);
            }
        }
        String statusBody;
        if (dialed) {
            statusBody = body + " · звонок";
        } else if (!BarrierCallHelper.hasCallPermission(this)) {
            statusBody = body + " · нет разрешения на звонки";
        } else {
            statusBody = body + " · не удалось позвонить";
        }
        showBarrierNotification(title, statusBody, data, number, !dialed);
    }

    private void showBarrierNotification(
        String title,
        String body,
        Map<String, String> data,
        String number,
        boolean useFullScreen
    ) {
        ensureChannels();

        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (data != null) {
            for (Map.Entry<String, String> e : data.entrySet()) {
                open.putExtra(e.getKey(), e.getValue());
            }
        }
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            NOTIFY_ID,
            open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, BARRIER_CHANNEL_ID)
            .setSmallIcon(getNotificationIcon())
            .setContentTitle(title != null ? title : "Шлагбаум")
            .setContentText(body != null ? body : "Открыть")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(contentPi);

        if (number != null && !number.trim().isEmpty()) {
            Intent callIntent = new Intent(this, BarrierCallActivity.class);
            callIntent.putExtra(BarrierCallActivity.EXTRA_NUMBER, number.trim());
            callIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent fullScreenPi = PendingIntent.getActivity(
                this,
                NOTIFY_ID + 1,
                callIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            // Full-screen intent wakes locked phones when direct dial failed or OEM blocked it.
            if (useFullScreen) {
                builder.setFullScreenIntent(fullScreenPi, true);
            }
        }

        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) {
            nm.notify(NOTIFY_ID, builder.build());
        }
    }

    private int getNotificationIcon() {
        int res = getResources().getIdentifier("ic_stat_vmeste", "drawable", getPackageName());
        if (res != 0) return res;
        return R.mipmap.ic_launcher;
    }

    private void ensureChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;

        NotificationChannel general = new NotificationChannel(
            CHANNEL_ID,
            "Вместе",
            NotificationManager.IMPORTANCE_HIGH
        );
        general.setDescription("Записи, заказы, чаты");
        general.enableVibration(true);
        nm.createNotificationChannel(general);

        NotificationChannel barrier = new NotificationChannel(
            BARRIER_CHANNEL_ID,
            "Шлагбаум — звонки",
            NotificationManager.IMPORTANCE_HIGH
        );
        barrier.setDescription("Автозвонок для открытия шлагбаума (даже на блокировке)");
        barrier.enableVibration(true);
        barrier.setBypassDnd(true);
        barrier.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(barrier);
    }
}
