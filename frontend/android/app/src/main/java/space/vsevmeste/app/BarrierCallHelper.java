package space.vsevmeste.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.telecom.TelecomManager;
import android.util.Log;

import androidx.core.content.ContextCompat;

/**
 * Places a real phone call (not dialer UI). Prefer TelecomManager.placeCall.
 */
public final class BarrierCallHelper {
    private static final String TAG = "BarrierCall";

    private BarrierCallHelper() {}

    public static boolean hasCallPermission(Context context) {
        return ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE)
            == PackageManager.PERMISSION_GRANTED;
    }

    public static boolean placeCall(Context context, String rawNumber) {
        String number = rawNumber == null ? "" : rawNumber.trim();
        if (number.isEmpty()) return false;
        if (!hasCallPermission(context)) {
            Log.w(TAG, "CALL_PHONE not granted");
            return false;
        }

        wakeScreen(context);

        Uri uri = Uri.parse("tel:" + number);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                TelecomManager tm = (TelecomManager) context.getSystemService(Context.TELECOM_SERVICE);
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
            context.startActivity(intent);
            Log.i(TAG, "ACTION_CALL " + number);
            return true;
        } catch (Exception e) {
            Log.e(TAG, "ACTION_CALL failed", e);
            return false;
        }
    }

    /** Launch translucent activity that can show over lock screen, then call. */
    public static void placeCallOverLock(Context context, String number) {
        Intent i = new Intent(context, BarrierCallActivity.class);
        i.putExtra(BarrierCallActivity.EXTRA_NUMBER, number);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP
            | Intent.FLAG_ACTIVITY_NO_USER_ACTION | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS);
        context.startActivity(i);
    }

    private static void wakeScreen(Context context) {
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm == null) return;
            @SuppressWarnings("deprecation")
            PowerManager.WakeLock wl = pm.newWakeLock(
                PowerManager.FULL_WAKE_LOCK
                    | PowerManager.ACQUIRE_CAUSES_WAKEUP
                    | PowerManager.ON_AFTER_RELEASE,
                "vmeste:barrier_call"
            );
            wl.acquire(4000);
        } catch (Exception e) {
            Log.w(TAG, "wakeScreen", e);
        }
    }
}
