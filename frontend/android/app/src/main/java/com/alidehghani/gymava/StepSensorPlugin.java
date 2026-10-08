package com.alidehghani.gymava;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Native Android Step Counter plugin for Gymava.
 * Connects directly to hardware step counter and step detector sensors (Sensor.TYPE_STEP_COUNTER),
 * the exact low-power hardware pipeline used by Samsung Health and Google Health.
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
public class StepSensorPlugin extends Plugin implements SensorEventListener {

    public static final String ACTIVITY_RECOGNITION = "activityRecognition";
    private static final String PREFS_NAME = "gymava_step_sensor";

    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private Sensor stepDetectorSensor;
    private boolean isListening = false;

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
        }
    }

    private String getTodayDateString() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    private boolean hasRecognitionPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            return true;
        }
        return ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.ACTIVITY_RECOGNITION
        ) == PackageManager.PERMISSION_GRANTED;
    }

    private int updateDailySteps(float rawTotalSteps) {
        Context ctx = getContext();
        if (ctx == null) return 0;

        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String today = getTodayDateString();
        String savedDate = prefs.getString("baseline_date", "");

        float baseline;
        if (!today.equals(savedDate)) {
            // New day: current sensor reading becomes today's baseline
            baseline = rawTotalSteps;
            prefs.edit()
                .putString("baseline_date", today)
                .putFloat("baseline_steps", baseline)
                .putInt("today_steps", 0)
                .putFloat("last_sensor_reading", rawTotalSteps)
                .apply();
            return 0;
        } else {
            baseline = prefs.getFloat("baseline_steps", rawTotalSteps);
            // In case device was rebooted and sensor counter reset to 0
            if (rawTotalSteps < baseline) {
                baseline = 0;
                prefs.edit().putFloat("baseline_steps", 0).apply();
            }
            int steps = Math.max(0, Math.round(rawTotalSteps - baseline));
            prefs.edit()
                .putInt("today_steps", steps)
                .putFloat("last_sensor_reading", rawTotalSteps)
                .apply();
            return steps;
        }
    }

    private int getStoredTodaySteps() {
        Context ctx = getContext();
        if (ctx == null) return 0;
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String today = getTodayDateString();
        String savedDate = prefs.getString("baseline_date", "");
        if (!today.equals(savedDate)) {
            return 0;
        }
        return prefs.getInt("today_steps", 0);
    }

    @PluginMethod
    public void getStepStatus(PluginCall call) {
        boolean available = (stepCounterSensor != null || stepDetectorSensor != null);
        boolean permission = hasRecognitionPermission();
        int steps = getStoredTodaySteps();

        JSObject ret = new JSObject();
        ret.put("available", available);
        ret.put("hasPermission", permission);
        ret.put("steps", steps);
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
        JSObject ret = new JSObject();
        ret.put("granted", true);
        call.resolve(ret);
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        boolean granted = hasRecognitionPermission();
        if (granted) {
            registerSensorListener();
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    private void registerSensorListener() {
        if (sensorManager == null || isListening) return;
        if (!hasRecognitionPermission()) return;

        if (stepCounterSensor != null) {
            sensorManager.registerListener(this, stepCounterSensor, SensorManager.SENSOR_DELAY_NORMAL);
            isListening = true;
        } else if (stepDetectorSensor != null) {
            sensorManager.registerListener(this, stepDetectorSensor, SensorManager.SENSOR_DELAY_NORMAL);
            isListening = true;
        }
    }

    @PluginMethod
    public void getTodaySteps(PluginCall call) {
        registerSensorListener();
        int steps = getStoredTodaySteps();
        JSObject ret = new JSObject();
        ret.put("steps", steps);
        ret.put("available", stepCounterSensor != null || stepDetectorSensor != null);
        ret.put("hasPermission", hasRecognitionPermission());
        call.resolve(ret);
    }

    @PluginMethod
    public void startLiveTracking(PluginCall call) {
        registerSensorListener();
        JSObject ret = new JSObject();
        ret.put("tracking", isListening);
        ret.put("steps", getStoredTodaySteps());
        call.resolve(ret);
    }

    @PluginMethod
    public void stopLiveTracking(PluginCall call) {
        if (sensorManager != null && isListening) {
            sensorManager.unregisterListener(this);
            isListening = false;
        }
        JSObject ret = new JSObject();
        ret.put("tracking", false);
        call.resolve(ret);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null) return;
        int steps = 0;
        if (event.sensor.getType() == Sensor.TYPE_STEP_COUNTER) {
            float total = event.values[0];
            steps = updateDailySteps(total);
        } else if (event.sensor.getType() == Sensor.TYPE_STEP_DETECTOR) {
            Context ctx = getContext();
            if (ctx != null) {
                SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                String today = getTodayDateString();
                String savedDate = prefs.getString("baseline_date", "");
                int current = today.equals(savedDate) ? prefs.getInt("today_steps", 0) : 0;
                current += 1;
                prefs.edit().putString("baseline_date", today).putInt("today_steps", current).apply();
                steps = current;
            }
        }

        JSObject data = new JSObject();
        data.put("steps", steps);
        notifyListeners("stepChange", data);
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // no-op
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (hasRecognitionPermission()) {
            registerSensorListener();
        }
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (sensorManager != null && isListening) {
            sensorManager.unregisterListener(this);
            isListening = false;
        }
    }
}
