package ch.migof.grabadora;

import android.app.job.*;
import android.content.*;

/** Reintenta la subida cuando vuelve internet, también con la pantalla apagada. */
public class UploadJob extends JobService {
    static void schedule(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js.getPendingJob(1) != null) return;
        js.schedule(new JobInfo.Builder(1, new ComponentName(c, UploadJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(15 * 60_000L).setPersisted(true).build());
    }
    @Override public boolean onStartJob(JobParameters p) {
        new Thread(() -> { Net.flush(this); jobFinished(p, false); }).start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters p) { return true; }
}
