"""Ajusta el proyecto Android que genera «npx cap add android»: código nativo, permisos, icono, pantalla de inicio y versión.
Uso: python3 patch.py <versionCode> <versionName>  (primera APK firmada: 22/12/2026)"""
import glob, os, re, shutil, sys

code, name = sys.argv[1], sys.argv[2]
A = 'android/app'
MAIN = f'{A}/src/main'
PKG = f'{MAIN}/java/ch/migof/rutina'

# 1) código nativo
os.makedirs(PKG, exist_ok=True)
for f in glob.glob('native/*.java'):
    shutil.copy(f, PKG)

# 2) permisos y servicio en el manifiesto
mf = f'{MAIN}/AndroidManifest.xml'
s = open(mf, encoding='utf-8').read()
perms = ['POST_NOTIFICATIONS', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_SPECIAL_USE', 'WAKE_LOCK', 'VIBRATE',
         'CAMERA', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'USE_BIOMETRIC', 'RECEIVE_BOOT_COMPLETED', 'USE_EXACT_ALARM']
add = ''.join(f'    <uses-permission android:name="android.permission.{p}" />\n' for p in perms if f'permission.{p}"' not in s)
add += '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32" />\n'
s = s.replace('</manifest>', add + '</manifest>')
# desde Android 11 hay que declarar que se usa el servicio de voz del móvil (dictado de Plato)
s = s.replace('</manifest>', '''    <queries>
        <intent>
            <action android:name="android.speech.RecognitionService" />
        </intent>
        <intent>
            <action android:name="android.speech.action.RECOGNIZE_SPEECH" />
        </intent>
    </queries>
</manifest>''')
svc = ('        <service android:name=".TimerService" android:exported="false" android:foregroundServiceType="specialUse">\n'
       '            <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="Temporizador de descansos del entrenamiento" />\n'
       '        </service>\n'
       '        <receiver android:name=".Avisos" android:exported="false">\n            <intent-filter>\n'
       + ''.join(f'                <action android:name="{a}" />\n' for a in ['android.intent.action.BOOT_COMPLETED', 'android.intent.action.MY_PACKAGE_REPLACED',
           'android.intent.action.TIME_SET', 'android.intent.action.TIMEZONE_CHANGED', 'android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED'])
       + '            </intent-filter>\n        </receiver>\n')
s = s.replace('</application>', svc + '    </application>')
open(mf, 'w', encoding='utf-8').write(s)

# 3) dependencias y versión
bg = f'{A}/build.gradle'
s = open(bg, encoding='utf-8').read()
s = re.sub(r'versionCode \d+', f'versionCode {code}', s)
s = re.sub(r'versionName "[^"]*"', f'versionName "{name}"', s)
s = re.sub(r'dependencies \{', 'dependencies {\n    implementation "androidx.biometric:biometric:1.1.0"', s, count=1)
open(bg, 'w', encoding='utf-8').write(s)

# 4) icono (sin icono adaptativo, para que use el de la web)
shutil.rmtree(f'{MAIN}/res/mipmap-anydpi-v26', ignore_errors=True)
for d in glob.glob('res/mipmap-*'):
    dst = f'{MAIN}/res/{os.path.basename(d)}'
    os.makedirs(dst, exist_ok=True)
    for f in glob.glob(f'{d}/*.png'):
        shutil.copy(f, dst)

# 4b) diseños propios (notificación del temporizador)
for f in glob.glob('res/layout/*.xml'):
    os.makedirs(f'{MAIN}/res/layout', exist_ok=True)
    shutil.copy(f, f'{MAIN}/res/layout/')

# 4c) sin «edge-to-edge»: la barra de estado y la de navegación tienen su franja propia (oscura)
for st in glob.glob(f'{MAIN}/res/values/styles.xml'):
    x = open(st, encoding='utf-8').read()
    items = ('        <item name="android:windowOptOutEdgeToEdgeEnforcement" tools:targetApi="35">true</item>\n'
             '        <item name="android:statusBarColor">#111827</item>\n'
             '        <item name="android:navigationBarColor">#111827</item>\n'
             '        <item name="android:windowLightStatusBar" tools:targetApi="23">false</item>\n')
    x = re.sub(r'(<style name="AppTheme[^"]*"[^>]*>\n)', lambda m: m.group(1) + items, x)
    if 'xmlns:tools' not in x:
        x = x.replace('<resources>', '<resources xmlns:tools="http://schemas.android.com/tools">', 1)
    open(st, 'w', encoding='utf-8').write(x)

# 5) pantalla de inicio: fondo oscuro con el icono en el centro
for f in glob.glob(f'{MAIN}/res/drawable*/splash.png'):
    os.remove(f)
os.makedirs(f'{MAIN}/res/drawable-nodpi', exist_ok=True)
shutil.copy('res/drawable-nodpi/splash_icon.png', f'{MAIN}/res/drawable-nodpi/splash_icon.png')
os.makedirs(f'{MAIN}/res/drawable', exist_ok=True)
open(f'{MAIN}/res/drawable/splash.xml', 'w').write(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n'
    '    <item><color android:color="#111827" /></item>\n'
    '    <item android:gravity="center" android:width="144dp" android:height="144dp" android:drawable="@drawable/splash_icon" />\n'
    '</layer-list>\n')

print('ok', code, name)
