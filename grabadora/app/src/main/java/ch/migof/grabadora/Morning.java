package ch.migof.grabadora;

import android.content.*;

/** Las 8:00: sigue grabando si la pausa de la noche la hizo la propia app (lo decide Engine). */
public class Morning extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Engine.get(c).morning(); }
}
