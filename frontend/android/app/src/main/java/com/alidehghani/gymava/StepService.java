package com.alidehghani.gymava;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Continuous Background Step Tracking Service for Gymava.
 * Runs as a low-power Health Foreground Service (Android 14+ compatible),
 * ensuring steps are never lost when the app is swiped away, closed,
 * or when the user hasn't opened Gymava for days.
 */
public class StepService extends Service implements SensorEventListener {

    public static final String CHANNEL_ID = "gymava_steps";
    public static final int NOTIFICATION_ID = 2001;

    public static final String PREFS_NAME = "gymava_step_sensor";
    public static final String KEY_SERVICE_ENABLED = "service_enabled";
    public static final String KEY_TODAY_DATE = "today_date";
    public static final String KEY_TODAY_STEPS = "today_steps";
    public static final String KEY_BASELINE_HARDWARE = "baseline_hardware_steps";
    public static final String KEY_REBOOT_OFFSET = "reboot_offset_steps";
    public static final String KEY_LAST_HARDWARE = "last_hardware_reading";
    public static final String KEY_HISTORY_PREFIX = "history_";
    public static final String KEY_HISTORY_DATES = "history_dates";

    public interface StepUpdateListener {
        void onStepUpdate(int todaySteps);
    }

    private static volatile StepUpdateListener stepUpdateListener = null;
    private static volatile boolean isServiceRunning = false;

    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private Sensor stepDetectorSensor;
    private boolean isSensorRegistered = false;

    private NotificationManager notificationManager;
    private int lastNotifiedSteps = -1;
    private long lastNotifiedTimeMs = 0;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    public static void setStepUpdateListener(StepUpdateListener listener) {
        stepUpdateListener = listener;
    }

    public static boolean isRunning() {
        return isServiceRunning;
    }

    public static String getTodayDateString() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    public static boolean hasRecognitionPermission(Context ctx) {
        if (ctx == null) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return true;
        return ContextCompat.checkSelfPermission(
                ctx, android.Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED;
    }

    public static boolean isServiceEnabled(Context ctx) {
        if (ctx == null) return false;
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_SERVICE_ENABLED, true);
    }

    public static void setServiceEnabled(Context ctx, boolean enabled) {
        if (ctx == null) return;
        ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(KEY_SERVICE_ENABLED, enabled)
                .apply();
        if (enabled) {
            start(ctx);
        } else {
            stop(ctx);
        }
    }

    public static void start(Context ctx) {
        if (ctx == null) return;
        if (!hasRecognitionPermission(ctx)) return;
        ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(KEY_SERVICE_ENABLED, true)
                .apply();
        try {
            Intent intent = new Intent(ctx, StepService.class);
            ContextCompat.startForegroundService(ctx, intent);
            scheduleMidnightAlarm(ctx);
        } catch (Exception ignored) {}
    }

    public static void stop(Context ctx) {
        if (ctx == null) return;
        try {
            ctx.stopService(new Intent(ctx, StepService.class));
        } catch (Exception ignored) {}
    }

    public static void onBootOrPackageReplaced(Context ctx) {
        if (ctx == null) return;
        if (isServiceEnabled(ctx) && hasRecognitionPermission(ctx)) {
            start(ctx);
        }
    }

    public static void scheduleMidnightAlarm(Context context) {
        if (context == null) return;
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Calendar nextMidnight = Calendar.getInstance();
        nextMidnight.add(Calendar.DAY_OF_YEAR, 1);
        nextMidnight.set(Calendar.HOUR_OF_DAY, 0);
        nextMidnight.set(Calendar.MINUTE, 0);
        nextMidnight.set(Calendar.SECOND, 1);
        nextMidnight.set(Calendar.MILLISECOND, 0);

        Intent intent = new Intent(context, StepAlarmReceiver.class);
        intent.setAction(StepAlarmReceiver.ACTION_MIDNIGHT_ROLLOVER);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pi = PendingIntent.getBroadcast(context, 9001, intent, flags);

        long triggerAtMillis = nextMidnight.getTimeInMillis();
        try {
            boolean canExact = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                canExact = am.canScheduleExactAlarms();
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (canExact) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            }
        } catch (Exception ignored) {}
    }

    public static void scheduleWatchdogAlarm(Context context) {
        if (context == null) return;
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent intent = new Intent(context, StepAlarmReceiver.class);
        intent.setAction(StepAlarmReceiver.ACTION_STEP_WATCHDOG);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pi = PendingIntent.getBroadcast(context, 9002, intent, flags);

        // Schedule periodic check every 3 hours
        long triggerAtMillis = SystemClock.elapsedRealtime() + (3 * 3600 * 1000L);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAtMillis, pi);
            } else {
                am.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAtMillis, pi);
            }
        } catch (Exception ignored) {}
    }

    /**
     * Checks if the calendar date has changed. If so, saves previous day's steps to history
     * and initializes today's tracking window. Handles multi-day gaps gracefully.
     */
    public static synchronized void performDayCheck(Context ctx) {
        if (ctx == null) return;
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String today = getTodayDateString();
        String savedDate = prefs.getString(KEY_TODAY_DATE, "");

        if (!today.equals(savedDate)) {
            SharedPreferences.Editor editor = prefs.edit();

            if (!savedDate.isEmpty()) {
                // Archive previous day's steps
                int prevSteps = prefs.getInt(KEY_TODAY_STEPS, 0);
                editor.putInt(KEY_HISTORY_PREFIX + savedDate, prevSteps);

                Set<String> dates = new HashSet<>(prefs.getStringSet(KEY_HISTORY_DATES, new HashSet<>()));
                dates.add(savedDate);
                dates.add(today);

                // If user didn't open the app for several days, bridge missing days into history
                try {
                    SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
                    Date dSaved = sdf.parse(savedDate);
                    Date dToday = sdf.parse(today);
                    if (dSaved != null && dToday != null) {
                        Calendar cal = Calendar.getInstance();
                        cal.setTime(dSaved);
                        cal.add(Calendar.DAY_OF_YEAR, 1);
                        while (cal.getTime().before(dToday)) {
                            String mid = sdf.format(cal.getTime());
                            dates.add(mid);
                            if (!prefs.contains(KEY_HISTORY_PREFIX + mid)) {
                                editor.putInt(KEY_HISTORY_PREFIX + mid, 0);
                            }
                            cal.add(Calendar.DAY_OF_YEAR, 1);
                        }
                    }
                } catch (Exception ignored) {}

                editor.putStringSet(KEY_HISTORY_DATES, dates);
            }

            float lastHardware = prefs.getFloat(KEY_LAST_HARDWARE, -1f);
            float baseline = lastHardware > 0 ? lastHardware : -1f;

            editor.putString(KEY_TODAY_DATE, today);
            editor.putInt(KEY_TODAY_STEPS, 0);
            editor.putInt(KEY_REBOOT_OFFSET, 0);
            editor.putFloat(KEY_BASELINE_HARDWARE, baseline);
            editor.apply();

            if (stepUpdateListener != null) {
                stepUpdateListener.onStepUpdate(0);
            }
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        isServiceRunning = true;
        notificationManager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        ensureNotificationChannel();

        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            // Prefer hardware wake-up sensors if exposed by device
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER, true);
            }
            if (stepCounterSensor == null) {
                stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                stepDetectorSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR, true);
            }
            if (stepDetectorSensor == null) {
                stepDetectorSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR);
            }
        }

        performDayCheck(this);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        performDayCheck(this);

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int currentSteps = prefs.getInt(KEY_TODAY_STEPS, 0);

        Notification notification = buildNotification(currentSteps);
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (Exception e) {
            // In case health foreground type restrictions occur, fallback without type
            try {
                startForeground(NOTIFICATION_ID, notification);
            } catch (Exception ignored) {}
        }

        registerSensor();
        scheduleMidnightAlarm(this);

        return START_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        super.onTaskRemoved(rootIntent);
        // When user swipes the app away from recents, ensure StepService is promptly rescheduled via broadcast
        try {
            Intent restartIntent = new Intent(getApplicationContext(), StepAlarmReceiver.class);
            restartIntent.setAction(StepAlarmReceiver.ACTION_RESTART_STEP_SERVICE);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent restartPendingIntent = PendingIntent.getBroadcast(
                getApplicationContext(), 101, restartIntent, flags
            );
            AlarmManager alarmService = (AlarmManager) getApplicationContext().getSystemService(Context.ALARM_SERVICE);
            if (alarmService != null) {
                alarmService.set(
                    AlarmManager.ELAPSED_REALTIME_WAKEUP,
                    SystemClock.elapsedRealtime() + 1500,
                    restartPendingIntent
                );
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        isServiceRunning = false;
        unregisterSensor();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void registerSensor() {
        if (sensorManager == null || isSensorRegistered) return;
        if (!hasRecognitionPermission(this)) return;

        // 10s max report latency batches steps efficiently in hardware FIFO
        if (stepCounterSensor != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                isSensorRegistered = sensorManager.registerListener(
                    this, stepCounterSensor, SensorManager.SENSOR_DELAY_NORMAL, 10_000_000
                );
            } else {
                isSensorRegistered = sensorManager.registerListener(
                    this, stepCounterSensor, SensorManager.SENSOR_DELAY_NORMAL
                );
            }
        }
        if (!isSensorRegistered && stepDetectorSensor != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                isSensorRegistered = sensorManager.registerListener(
                    this, stepDetectorSensor, SensorManager.SENSOR_DELAY_NORMAL, 10_000_000
                );
            } else {
                isSensorRegistered = sensorManager.registerListener(
                    this, stepDetectorSensor, SensorManager.SENSOR_DELAY_NORMAL
                );
            }
        }
    }

    private void unregisterSensor() {
        if (sensorManager != null && isSensorRegistered) {
            sensorManager.unregisterListener(this);
            isSensorRegistered = false;
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null) return;
        performDayCheck(this);

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int todaySteps = prefs.getInt(KEY_TODAY_STEPS, 0);

        if (event.sensor.getType() == Sensor.TYPE_STEP_COUNTER) {
            float raw = event.values[0];
            float baseline = prefs.getFloat(KEY_BASELINE_HARDWARE, -1f);
            float lastHardware = prefs.getFloat(KEY_LAST_HARDWARE, -1f);
            int rebootOffset = prefs.getInt(KEY_REBOOT_OFFSET, 0);

            if (baseline < 0) {
                // First reading of the day
                baseline = raw;
                rebootOffset = 0;
                todaySteps = 0;
            } else if (lastHardware > 0 && raw < lastHardware) {
                // Phone rebooted! Hardware step counter reset to 0.
                // Preserve whatever steps were counted so far today into rebootOffset.
                rebootOffset = todaySteps;
                baseline = raw;
            }

            int delta = Math.max(0, Math.round(raw - baseline));
            todaySteps = Math.max(todaySteps, rebootOffset + delta);

            prefs.edit()
                    .putFloat(KEY_BASELINE_HARDWARE, baseline)
                    .putFloat(KEY_LAST_HARDWARE, raw)
                    .putInt(KEY_REBOOT_OFFSET, rebootOffset)
                    .putInt(KEY_TODAY_STEPS, todaySteps)
                    .apply();

        } else if (event.sensor.getType() == Sensor.TYPE_STEP_DETECTOR) {
            todaySteps += 1;
            prefs.edit()
                    .putInt(KEY_TODAY_STEPS, todaySteps)
                    .apply();
        }

        final int finalSteps = todaySteps;

        // Throttled notification update
        long now = System.currentTimeMillis();
        if (lastNotifiedSteps < 0 || (finalSteps - lastNotifiedSteps) >= 10 || (now - lastNotifiedTimeMs) >= 15000 || finalSteps == 0) {
            updateNotification(finalSteps);
            lastNotifiedSteps = finalSteps;
            lastNotifiedTimeMs = now;
        }

        // Notify active foreground listener (Capacitor web view)
        if (stepUpdateListener != null) {
            mainHandler.post(() -> {
                if (stepUpdateListener != null) {
                    stepUpdateListener.onStepUpdate(finalSteps);
                }
            });
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // no-op
    }

    private void ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || notificationManager == null) return;
        if (notificationManager.getNotificationChannel(CHANNEL_ID) != null) return;

        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                getString(R.string.step_channel_name),
                NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription(getString(R.string.step_channel_desc));
        channel.setShowBadge(false);
        channel.enableVibration(false);
        channel.setSound(null, null);
        notificationManager.createNotificationChannel(channel);
    }

    private Notification buildNotification(int steps) {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pi = PendingIntent.getActivity(this, NOTIFICATION_ID + 10, open, flags);

        Locale locale = getResources().getConfiguration().locale;
        boolean isFa = locale != null && "fa".equals(locale.getLanguage());

        String formattedSteps = NumberFormat.getNumberInstance(isFa ? new Locale("fa", "IR") : Locale.US).format(steps);
        float km = Math.round(steps * 0.00078f * 10f) / 10f;
        String formattedKm = String.format(isFa ? new Locale("fa", "IR") : Locale.US, "%.1f", km);

        String title = getString(R.string.step_notification_title);
        String text = getString(R.string.step_notification_text, formattedSteps, formattedKm);

        int iconRes = R.drawable.ic_stat_step;

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle(title)
                .setContentText(text)
                .setSmallIcon(iconRes)
                .setContentIntent(pi)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .build();
    }

    private void updateNotification(int steps) {
        if (notificationManager == null) return;
        try {
            notificationManager.notify(NOTIFICATION_ID, buildNotification(steps));
        } catch (Exception ignored) {}
    }
}
