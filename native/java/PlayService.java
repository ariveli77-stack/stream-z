package app.streams.player;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/*
 * Lecture en arrière-plan : service de premier plan + MediaSession.
 * La MediaSession alimente l'écran verrouillé, la notification multimédia, les écouteurs Bluetooth
 * et le Now Bar / les notifications Live de Samsung (One UI), qui affichent pochette et commandes.
 */
public class PlayService extends Service {
    static final String CH = "streamz_play";
    static volatile String title = "", artist = "", cover = "";
    static volatile boolean playing = false, liked = false, has = false;
    static volatile int color = 0xFF808080;
    static volatile long pos = 0, dur = 0;
    static volatile Bitmap art = null;
    private static String artUrl = "";
    private static volatile PlayService inst = null;

    private MediaSession session;
    private PowerManager.WakeLock lock;
    private boolean fg = false;
    private final Handler main = new Handler(Looper.getMainLooper());

    /* ---------- appelé par le pont JavaScript ---------- */
    static void update(Context c, String json) {
        try {
            JSONObject o = new JSONObject(json);
            title = o.optString("title", "");
            artist = o.optString("by", "");
            cover = o.optString("cover", "");
            playing = o.optBoolean("playing", false);
            liked = o.optBoolean("liked", false);
            has = o.optBoolean("has", false);
            color = o.optInt("color", 0xFF808080);
            pos = o.optLong("pos", 0);
            dur = o.optLong("dur", 0);
        } catch (Exception e) {
            return;
        }
        try {
            if (has && (playing || inst != null)) {
                Intent i = new Intent(c, PlayService.class);
                if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
            } else if (!has && inst != null) {
                c.stopService(new Intent(c, PlayService.class));
            }
        } catch (Exception e) { }
        WidgetUi.refreshAll(c);
    }

    /* commande venue de la notification, du casque ou d'un widget : exécutée dans l'application web */
    static void cmd(Context c, String name) {
        MainActivity a = MainActivity.instance;
        if (a != null) {
            a.js("window.szCmd&&szCmd('" + name + "')");
        } else {
            try {
                Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
                if (i != null) {
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    c.startActivity(i);
                }
            } catch (Exception e) { }
        }
    }

    @Override
    public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        inst = this;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CH, "Lecture", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        session = new MediaSession(this, "Stream'z");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { cmd(getApplicationContext(), "play"); }
            @Override public void onPause() { cmd(getApplicationContext(), "pause"); }
            @Override public void onSkipToNext() { cmd(getApplicationContext(), "next"); }
            @Override public void onSkipToPrevious() { cmd(getApplicationContext(), "prev"); }
            @Override public void onSeekTo(long p) { cmd(getApplicationContext(), "seek:" + (p / 1000)); }
            @Override public void onCustomAction(String action, Bundle extras) {
                if ("like".equals(action)) cmd(getApplicationContext(), "like");
            }
        });
        session.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        refresh();
        return START_NOT_STICKY;
    }

    private PendingIntent act(String action) {
        Intent i = new Intent(this, ControlReceiver.class);
        i.setAction(action);
        return PendingIntent.getBroadcast(this, action.hashCode(), i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification.Action action(int icon, String label, String a) {
        return new Notification.Action.Builder(Icon.createWithResource(this, icon), label, act(a)).build();
    }

    private void refresh() {
        try {
            if (!cover.equals(artUrl)) {
                artUrl = cover;
                art = null;
                loadArt(cover);
            }
            /* MediaSession : métadonnées et état */
            MediaMetadata.Builder mb = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "Stream'z")
                .putLong(MediaMetadata.METADATA_KEY_DURATION, dur);
            if (art != null) mb.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
            session.setMetadata(mb.build());
            long acts = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
                | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_SEEK_TO;
            PlaybackState.Builder pb = new PlaybackState.Builder()
                .setActions(acts)
                .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, pos, playing ? 1f : 0f)
                .addCustomAction(new PlaybackState.CustomAction.Builder("like", liked ? "Retirer des favoris" : "Ajouter aux favoris",
                    liked ? R.drawable.ic_heart : R.drawable.ic_heart_off).build());
            session.setPlaybackState(pb.build());

            /* notification multimédia colorée avec la pochette */
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
            b.setSmallIcon(R.drawable.ic_stat_note)
                .setContentTitle(title)
                .setContentText(artist)
                .setSubText("Stream'z")
                .setOngoing(playing)
                .setOnlyAlertOnce(true)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setCategory(Notification.CATEGORY_TRANSPORT)
                .setColor(color);
            if (Build.VERSION.SDK_INT >= 26) b.setColorized(true);
            if (art != null) b.setLargeIcon(art);
            Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
            if (open != null) {
                open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                b.setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            }
            b.addAction(action(liked ? R.drawable.ic_heart : R.drawable.ic_heart_off, "Favori", "app.streams.player.LIKE"));
            b.addAction(action(R.drawable.ic_prev, "Précédent", "app.streams.player.PREV"));
            b.addAction(action(playing ? R.drawable.ic_pause : R.drawable.ic_play, playing ? "Pause" : "Lecture", "app.streams.player.PLAY"));
            b.addAction(action(R.drawable.ic_next, "Suivant", "app.streams.player.NEXT"));
            b.setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(1, 2, 3));
            Notification n = b.build();

            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (!fg) {
                if (Build.VERSION.SDK_INT >= 29) startForeground(41, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                else startForeground(41, n);
                fg = true;
            } else {
                nm.notify(41, n);
            }
            if (!playing) {
                /* en pause, la notification reste mais peut être balayée */
                stopForeground(Service.STOP_FOREGROUND_DETACH);
                fg = false;
            }
            /* verrou : garde le processeur éveillé uniquement pendant la lecture */
            if (lock == null) {
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                lock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "streamz:play");
                lock.setReferenceCounted(false);
            }
            if (playing && !lock.isHeld()) lock.acquire(6 * 60 * 60 * 1000L);
            if (!playing && lock.isHeld()) lock.release();
        } catch (Exception e) { }
    }

    private void loadArt(final String url) {
        if (url == null || url.length() < 8) return;
        new Thread(new Runnable() {
            public void run() {
                try {
                    HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
                    h.setConnectTimeout(8000);
                    h.setReadTimeout(8000);
                    InputStream in = h.getInputStream();
                    byte[] data = readAll(in);
                    in.close();
                    BitmapFactory.Options o = new BitmapFactory.Options();
                    o.inJustDecodeBounds = true;
                    BitmapFactory.decodeByteArray(data, 0, data.length, o);
                    int s = 1;
                    while (o.outWidth / s > 800) s *= 2;
                    BitmapFactory.Options o2 = new BitmapFactory.Options();
                    o2.inSampleSize = s;
                    final Bitmap bmp = BitmapFactory.decodeByteArray(data, 0, data.length, o2);
                    if (bmp != null && url.equals(artUrl)) {
                        art = bmp;
                        main.post(new Runnable() {
                            public void run() {
                                if (inst != null) refresh();
                                WidgetUi.refreshAll(getApplicationContext());
                            }
                        });
                    }
                } catch (Exception e) { }
            }
        }).start();
    }

    private static byte[] readAll(InputStream in) throws Exception {
        java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n, total = 0;
        while ((n = in.read(buf)) > 0) {
            bo.write(buf, 0, n);
            total += n;
            if (total > 8 * 1024 * 1024) break;
        }
        return bo.toByteArray();
    }

    @Override
    public void onDestroy() {
        inst = null;
        try { if (lock != null && lock.isHeld()) lock.release(); } catch (Exception e) { }
        try { if (session != null) { session.setActive(false); session.release(); } } catch (Exception e) { }
        super.onDestroy();
    }
}
