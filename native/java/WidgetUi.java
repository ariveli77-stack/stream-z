package app.streams.player;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.Rect;
import android.graphics.RectF;
import android.widget.RemoteViews;

/* widgets d'écran d'accueil : petit (2x1), moyen (4x2), grand (4x4) */
public class WidgetUi {
    static void refreshAll(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            Class<?>[] k = new Class<?>[]{WidgetSmall.class, WidgetMedium.class, WidgetLarge.class};
            for (int i = 0; i < k.length; i++) {
                int[] ids = m.getAppWidgetIds(new ComponentName(c, k[i]));
                if (ids != null && ids.length > 0) render(c, m, ids, i);
            }
        } catch (Exception e) { }
    }

    private static PendingIntent bcast(Context c, String action) {
        Intent i = new Intent(c, ControlReceiver.class);
        i.setAction(action);
        return PendingIntent.getBroadcast(c, action.hashCode(), i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static int darken(int col, float f) {
        return Color.rgb((int) (Color.red(col) * f), (int) (Color.green(col) * f), (int) (Color.blue(col) * f));
    }

    private static Bitmap round(Bitmap src, int size, int radius) {
        Bitmap out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        cv.drawRoundRect(new RectF(0, 0, size, size), radius, radius, p);
        p.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_IN));
        int w = src.getWidth(), h = src.getHeight(), s = Math.min(w, h);
        Rect from = new Rect((w - s) / 2, (h - s) / 2, (w + s) / 2, (h + s) / 2);
        cv.drawBitmap(src, from, new Rect(0, 0, size, size), p);
        return out;
    }

    static void render(Context c, AppWidgetManager m, int[] ids, int kind) {
        try {
            int layout = kind == 0 ? R.layout.widget_small : (kind == 1 ? R.layout.widget_medium : R.layout.widget_large);
            RemoteViews v = new RemoteViews(c.getPackageName(), layout);
            boolean has = PlayService.has;
            int base = has ? PlayService.color : 0xFF3A3F55;
            v.setInt(R.id.wbg, "setColorFilter", darken(base, 0.55f));
            v.setTextViewText(R.id.wtitle, has ? PlayService.title : "Stream'z");
            v.setTextViewText(R.id.wartist, has ? PlayService.artist : "Touche pour ouvrir");
            Bitmap art = PlayService.art;
            if (art != null) {
                int sz = kind == 2 ? 420 : 200;
                v.setImageViewBitmap(R.id.wcover, round(art, sz, sz / 8));
            } else {
                v.setImageViewResource(R.id.wcover, R.mipmap.ic_launcher);
            }
            v.setImageViewResource(R.id.wplay, PlayService.playing ? R.drawable.ic_pause : R.drawable.ic_play);
            v.setOnClickPendingIntent(R.id.wplay, bcast(c, "app.streams.player.PLAY"));
            v.setOnClickPendingIntent(R.id.wnext, bcast(c, "app.streams.player.NEXT"));
            if (kind > 0) {
                v.setOnClickPendingIntent(R.id.wprev, bcast(c, "app.streams.player.PREV"));
                v.setImageViewResource(R.id.wlike, PlayService.liked ? R.drawable.ic_heart : R.drawable.ic_heart_off);
                v.setOnClickPendingIntent(R.id.wlike, bcast(c, "app.streams.player.LIKE"));
            }
            Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
            if (open != null) {
                open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                v.setOnClickPendingIntent(R.id.wroot, PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            }
            m.updateAppWidget(ids, v);
        } catch (Exception e) { }
    }
}
