package space.vsevmeste.app;

import android.Manifest;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Places a real outgoing call (TelecomManager / ACTION_CALL). Never opens dialer-only UI.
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
        if (getPermissionState("phone") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("phone", call, "phonePermsCallback");
            return;
        }
        doCall(call, number.trim());
    }

    @PermissionCallback
    private void phonePermsCallback(PluginCall call) {
        String number = call.getString("number", "");
        if (getPermissionState("phone") != com.getcapacitor.PermissionState.GRANTED) {
            call.reject("Нужно разрешение «Телефон / звонки» для автооткрытия шлагбаума");
            return;
        }
        doCall(call, number == null ? "" : number.trim());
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

    private void doCall(PluginCall call, String number) {
        if (number.isEmpty()) {
            call.reject("number required");
            return;
        }
        try {
            // Over-lock activity so a locked phone still places the call.
            BarrierCallHelper.placeCallOverLock(getContext(), number);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("mode", "call");
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "call failed");
        }
    }
}
