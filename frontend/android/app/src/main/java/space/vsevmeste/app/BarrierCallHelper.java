package space.vsevmeste.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.telecom.TelecomManager;
import android.util.Log;

import androidx.core.content.ContextCompat;

/**
 * Places a real phone call (not dialer UI). Prefer TelecomManager.placeCall from any
 * context (including FCM service) — starting an Activity from background is blocked on
 * Android 10+ when the app is not visible.
 */
public final class BarrierCallHelper {
    private static final String TAG = "BarrierCall";

    private BarrierCallHelper() {}

    public static boolean hasCallPermission(Context context) {
        return ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE)
            == PackageManager.PERMISSION_GRANTED;
    }

    /**
     * Place the call without launching UI. Safe from FirebaseMessagingService / background.
     */
    public static boolean placeCall(Context context, String rawNumber) {
        String number = rawNumber == null ? "" : rawNumber.trim();
        if (number.isEmpty()) return false;
        if (!hasCallPermission(context)) {
            Log.w(TAG, "CALL_PHONE not granted");
            return false;
        }

        Context app = context.getApplicationContext();
        wakeScreen(app);

        Uri uri = Uri.parse("tel:" + number);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                TelecomManager tm = (TelecomManager) app.getSystemService(Context.TELECOM_SERVICE);
                if (tm != null) {
                    Bundle extras = new Bundle();
                    tm.placeCall(uri, extras);
                    Log.i(TAG, "TelecomManager.placeCall " + number);
                    return true;
                }
            }
        } catch (SecurityException se) {
            Log.e(TAG, "placeCall security", se);
        } catch (Exception e) {
            Log.e(TAG, "placeCall failed, fallback ACTION_CALL", e);
        }

        try {
            Intent intent = new Intent(Intent.ACTION_CALL, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            app.startActivity(intent);
            Log.i(TAG, "ACTION_CALL " + number);
            return true;
        } catch (Exception e) {
            Log.e(TAG, "ACTION_CALL failed", e);
            return false;
        }
    }

    /**
     * Best-effort: dial via Telecom first, then try lock-screen activity as a wake assist.
     * Activity start may be ignored in background — that is OK if placeCall already succeeded.
     */
    public static boolean placeCallReliable(Context context, String number) {
        boolean dialed = placeCall(context, number);
        try {
            placeCallOverLock(context, number);
        } catch (Exception e) {
            Log.w(TAG, "placeCallOverLock (non-fatal)", e);
        }
        return dialed;
    }

    /** Launch translucent activity that can show over lock screen, then call. */
    public static void placeCallOverLock(Context context, String number) {
        Intent i = new Intent(context.getApplicationContext(), BarrierCallActivity.class);
        i.putExtra(BarrierCallActivity.EXTRA_NUMBER, number);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP
            | Intent.FLAG_ACTIVITY_NO_USER_ACTION | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS);
        context.getApplicationContext().startActivity(i);
    }

    public static boolean isIgnoringBatteryOptimizations(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm == null) return true;
            return pm.isIgnoringBatteryOptimizations(context.getPackageName());
        } catch (Exception e) {
            return true;
        }
    }

    /** Opens system sheet to disable battery optimization for reliable background FCM dial. */
    public static Intent batteryOptimizationSettingsIntent(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return new Intent(Settings.ACTION_SETTINGS);
        }
        try {
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            i.setData(Uri.parse("package:" + context.getPackageName()));
            return i;
        } catch (Exception e) {
            Intent i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            return i;
        }
    }

    private static void wakeScreen(Context context) {
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm == null) return;
            @SuppressWarnings("deprecation")
            PowerManager.WakeLock wl = pm.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK
                    | PowerManager.ACQUIRE_CAUSES_WAKEUP
                    | PowerManager.ON_AFTER_RELEASE,
                "vmeste:barrier_call"
            );
            wl.acquire(8000);
        } catch (Exception e) {
            Log.w(TAG, "wakeScreen", e);
        }
    }
}
