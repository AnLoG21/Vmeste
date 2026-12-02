package space.vsevmeste.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * Auto-dials the barrier GSM number when a barrier_open FCM arrives,
 * even if the WebView is backgrounded. Other pushes fall through to default UX.
 */
public class BarrierFirebaseMessagingService extends FirebaseMessagingService {
    private static final String TAG = "BarrierFcm";
    private static final String CHANNEL_ID = MainActivity.CHANNEL_ID;

    @Override
    public void onMessageReceived(RemoteMessage message) {
        Map<String, String> data = message.getData();
        String kind = data != null ? data.get("kind") : null;
        if (!"barrier_open".equals(kind)) {
            // Let Capacitor / system handle non-barrier pushes.
            super.onMessageReceived(message);
            return;
        }

        String number = data.get("dial_number");
        String title = data.containsKey("title") ? data.get("title") : "Шлагбаум";
        String body = data.containsKey("body") ? data.get("body") : "Открыть";
        if (message.getNotification() != null) {
            if (message.getNotification().getTitle() != null) {
                title = message.getNotification().getTitle();
            }
            if (message.getNotification().getBody() != null) {
                body = message.getNotification().getBody();
            }
        }

        boolean dialed = false;
        if (number != null && !number.trim().isEmpty()) {
            dialed = tryPlaceCall(number.trim());
        }
        showNotification(title, dialed ? (body + " · звонок") : body, data);
    }

    private boolean tryPlaceCall(String number) {
        try {
            boolean canCall =
                ContextCompat.checkSelfPermission(this, Manifest.permission.CALL_PHONE)
                    == PackageManager.PERMISSION_GRANTED;
            Uri uri = Uri.parse("tel:" + number);
            Intent intent = new Intent(canCall ? Intent.ACTION_CALL : Intent.ACTION_DIAL, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
            Log.i(TAG, "barrier dial " + (canCall ? "CALL" : "DIAL") + " " + number);
            return canCall;
        } catch (Exception e) {
            Log.e(TAG, "barrier dial failed", e);
            return false;
        }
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
