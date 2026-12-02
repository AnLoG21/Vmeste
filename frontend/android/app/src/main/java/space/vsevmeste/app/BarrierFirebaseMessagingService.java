package space.vsevmeste.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * On barrier_open: place a real call even if the phone is locked / app backgrounded.
 */
public class BarrierFirebaseMessagingService extends FirebaseMessagingService {
    private static final String TAG = "BarrierFcm";
    private static final String CHANNEL_ID = MainActivity.CHANNEL_ID;

    @Override
    public void onMessageReceived(RemoteMessage message) {
        Map<String, String> data = message.getData();
        String kind = data != null ? data.get("kind") : null;
        if (!"barrier_open".equals(kind)) {
            super.onMessageReceived(message);
            return;
        }

        String number = data.get("dial_number");
        String title = data.containsKey("title") ? data.get("title") : "Шлагбаум";
        String body = data.containsKey("body") ? data.get("body") : "Открыть";

        boolean dialed = false;
        if (number != null && !number.trim().isEmpty()) {
            try {
                if (BarrierCallHelper.hasCallPermission(this)) {
                    BarrierCallHelper.placeCallOverLock(this, number.trim());
                    dialed = true;
                } else {
                    Log.w(TAG, "CALL_PHONE missing — cannot auto-call");
                }
            } catch (Exception e) {
                Log.e(TAG, "auto-call failed", e);
            }
        }
        showNotification(title, dialed ? (body + " · звонок") : (body + " · нет разрешения на звонки"), data);
    }

    private void showNotification(String title, String body, Map<String, String> data) {
        ensureChannel();
        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (data != null) {
            for (Map.Entry<String, String> e : data.entrySet()) {
                open.putExtra(e.getKey(), e.getValue());
            }
        }
        PendingIntent pi = PendingIntent.getActivity(
            this,
            77001,
            open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title != null ? title : "Шлагбаум")
            .setContentText(body != null ? body : "Открыть")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setAutoCancel(true)
            .setContentIntent(pi);
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) {
            nm.notify(77001, builder.build());
        }
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            "Вместе",
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("Записи, заказы, чаты, шлагбаум");
        channel.enableVibration(true);
        nm.createNotificationChannel(channel);
    }
}
