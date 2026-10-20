package com.alidehghani.gymava;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.HashSet;
import java.util.Set;

/**
 * Native Android Step Counter plugin for Gymava.
 * Works seamlessly with StepService to provide 100% accurate, continuous,
 * low-power background step tracking (Samsung Health & Google Health style),
 * even when the app is closed, killed, or hasn't been opened for days.
 */
@CapacitorPlugin(
    name = "StepSensor",
    permissions = {
        @Permission(
            strings = { Manifest.permission.ACTIVITY_RECOGNITION },
            alias = StepSensorPlugin.ACTIVITY_RECOGNITION
        )
    }
)
public class StepSensorPlugin extends Plugin {

    public static final String ACTIVITY_RECOGNITION = "activityRecognition";
    private static final String PREFS_NAME = StepService.PREFS_NAME;

    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private Sensor stepDetectorSensor;

    @Override
    public void load() {
        super.load();
        Context ctx = getContext();
        if (ctx != null) {
            sensorManager = (SensorManager) ctx.getSystemService(Context.SENSOR_SERVICE);
            if (sensorManager != null) {
                stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
                stepDetectorSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR);
            }

            StepService.performDayCheck(ctx);
            if (hasRecognitionPermission() && StepService.isServiceEnabled(ctx)) {
                StepService.start(ctx);
            }

            attachServiceListener();
        }
    }

    private void attachServiceListener() {
        StepService.setStepUpdateListener(todaySteps -> {
            JSObject data = new JSObject();
            data.put("steps", todaySteps);
            notifyListeners("stepChange", data);
        });
    }

    private boolean hasRecognitionPermission() {
        Context ctx = getContext();
        if (ctx == null) return false;
        return StepService.hasRecognitionPermission(ctx);
    }

    private int getStoredTodaySteps() {
        Context ctx = getContext();
        if (ctx == null) return 0;
        StepService.performDayCheck(ctx);

        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String today = StepService.getTodayDateString();
        String savedDate = prefs.getString(StepService.KEY_TODAY_DATE, "");
        if (!today.equals(savedDate)) {
            return 0;
        }
        return prefs.getInt(StepService.KEY_TODAY_STEPS, 0);
    }

    private JSObject getHistoryObject() {
        Context ctx = getContext();
        JSObject history = new JSObject();
        if (ctx == null) return history;

        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        Set<String> dates = prefs.getStringSet(StepService.KEY_HISTORY_DATES, new HashSet<>());
        for (String d : dates) {
            int steps = prefs.getInt(StepService.KEY_HISTORY_PREFIX + d, 0);
            if (steps > 0) {
                history.put(d, steps);
            }
        }
        return history;
    }

    @PluginMethod
    public void getStepStatus(PluginCall call) {
        Context ctx = getContext();
        boolean available = (stepCounterSensor != null || stepDetectorSensor != null);
        boolean permission = hasRecognitionPermission();
        int steps = getStoredTodaySteps();
        boolean backgroundTracking = StepService.isServiceEnabled(ctx);
        boolean isRunning = StepService.isRunning();

        JSObject ret = new JSObject();
        ret.put("available", available);
        ret.put("hasPermission", permission);
        ret.put("steps", steps);
        ret.put("backgroundTracking", backgroundTracking);
        ret.put("isServiceRunning", isRunning);
        ret.put("history", getHistoryObject());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            if (!hasRecognitionPermission()) {
                requestPermissionForAlias(ACTIVITY_RECOGNITION, call, "permissionCallback");
                return;
            }
        }
        startBackgroundServiceIfAllowed();
        JSObject ret = new JSObject();
        ret.put("granted", true);
        call.resolve(ret);
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        boolean granted = hasRecognitionPermission();
        if (granted) {
            startBackgroundServiceIfAllowed();
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    private void startBackgroundServiceIfAllowed() {
        Context ctx = getContext();
        if (ctx != null && hasRecognitionPermission() && StepService.isServiceEnabled(ctx)) {
            StepService.start(ctx);
            attachServiceListener();
        }
    }

    @PluginMethod
    public void getTodaySteps(PluginCall call) {
        startBackgroundServiceIfAllowed();
        int steps = getStoredTodaySteps();

        JSObject ret = new JSObject();
        ret.put("steps", steps);
        ret.put("available", stepCounterSensor != null || stepDetectorSensor != null);
        ret.put("hasPermission", hasRecognitionPermission());
        ret.put("history", getHistoryObject());
        call.resolve(ret);
    }

    @PluginMethod
    public void startLiveTracking(PluginCall call) {
        startBackgroundServiceIfAllowed();
        attachServiceListener();

        JSObject ret = new JSObject();
        ret.put("tracking", true);
        ret.put("steps", getStoredTodaySteps());
        call.resolve(ret);
    }

    @PluginMethod
    public void stopLiveTracking(PluginCall call) {
        // Keeps the background service running, but UI ceases to register active listener
        JSObject ret = new JSObject();
        ret.put("tracking", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void setBackgroundTracking(PluginCall call) {
        Context ctx = getContext();
        boolean enabled = call.getBoolean("enabled", true);
        StepService.setServiceEnabled(ctx, enabled);
        JSObject ret = new JSObject();
        ret.put("enabled", enabled);
        call.resolve(ret);
    }

    @PluginMethod
    public void isBatteryOptimizationIgnored(PluginCall call) {
        Context ctx = getContext();
        boolean ignored = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && ctx != null) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                ignored = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
            }
        }
        JSObject ret = new JSObject();
        ret.put("ignored", ignored);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestIgnoreBatteryOptimization(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && ctx != null) {
            try {
                String pkg = ctx.getPackageName();
                PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                if (pm != null && !pm.isIgnoringBatteryOptimizations(pkg)) {
                    Intent intent = new Intent();
                    intent.setAction(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + pkg));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                }
            } catch (Exception e) {
                try {
                    Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                } catch (Exception ignored) {}
            }
        }
        JSObject ret = new JSObject();
        ret.put("requested", true);
        call.resolve(ret);
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        Context ctx = getContext();
        if (ctx != null) {
            StepService.performDayCheck(ctx);
            if (hasRecognitionPermission() && StepService.isServiceEnabled(ctx)) {
                StepService.start(ctx);
            }
            attachServiceListener();
        }
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        StepService.setStepUpdateListener(null);
    }
}
