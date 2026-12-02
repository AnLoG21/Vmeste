package space.vsevmeste.app;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Places a phone call (ACTION_CALL) — Automate-like gateway for the barrier microservice.
 * Requires CALL_PHONE; falls back to ACTION_DIAL if permission is denied.
 */
@CapacitorPlugin(
    name = "BarrierDial",
    permissions = {
        @Permission(
            alias = "phone",
            strings = { Manifest.permission.CALL_PHONE }
        )
    }
)
public class BarrierDialPlugin extends Plugin {

    @PluginMethod
    public void dial(PluginCall call) {
        String number = call.getString("number", "");
        if (number == null || number.trim().isEmpty()) {
            call.reject("number required");
            return;
        }
        String cleaned = number.trim();
        if (getPermissionState("phone") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("phone", call, "phonePermsCallback");
            return;
        }
        placeCall(call, cleaned, true);
    }

    @PermissionCallback
    private void phonePermsCallback(PluginCall call) {
        String number = call.getString("number", "");
        boolean granted = getPermissionState("phone") == com.getcapacitor.PermissionState.GRANTED;
        placeCall(call, number == null ? "" : number.trim(), granted);
    }

    @PluginMethod
    public void checkPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("phone") == com.getcapacitor.PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (getPermissionState("phone") == com.getcapacitor.PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("phone", call, "requestOnlyCallback");
    }

    @PermissionCallback
    private void requestOnlyCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("phone") == com.getcapacitor.PermissionState.GRANTED);
        call.resolve(ret);
    }

    private void placeCall(PluginCall call, String number, boolean autoCall) {
        if (number.isEmpty()) {
            call.reject("number required");
            return;
        }
        try {
            Uri uri = Uri.parse("tel:" + number);
            Intent intent = new Intent(autoCall ? Intent.ACTION_CALL : Intent.ACTION_DIAL, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("mode", autoCall ? "call" : "dial");
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "dial failed");
        }
    }
}
