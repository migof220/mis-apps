package ch.migof.rutina;
import android.content.*;import org.json.JSONArray;import android.util.Log;
public class Prueba extends BroadcastReceiver{public void onReceive(Context c,Intent i){try{
 if(i.hasExtra("c")){Log.i("PRUEBA","CUANDO "+Avisos.cuando(i.getStringExtra("c"),i.getStringExtra("h")));return;}
 Avisos.lista(c,new JSONArray(i.getStringExtra("l").replace("'","\"")),new JSONArray(i.hasExtra("v")?i.getStringExtra("v").replace("'","\""):"[]"));Log.i("PRUEBA","LISTA exacta="+Avisos.exacta(c));
}catch(Exception e){Log.i("PRUEBA","MAL "+e);}}}
