package app.streams.player;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/* boutons de la notification et des widgets */
public class ControlReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String a = intent == null ? null : intent.getAction();
        if (a == null) return;
        if (a.equals("app.streams.player.PLAY")) PlayService.cmd(context, "toggle");
        else if (a.equals("app.streams.player.NEXT")) PlayService.cmd(context, "next");
        else if (a.equals("app.streams.player.PREV")) PlayService.cmd(context, "prev");
        else if (a.equals("app.streams.player.LIKE")) PlayService.cmd(context, "like");
    }
}
