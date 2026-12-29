"""Deutsche Ansagen für den Sprach-Trainer: einmal erzeugen, die App setzt daraus Sätze zusammen.

Stimme: Piper „thorsten medium“ (Datensatz Thorsten-Voice, CC0). Braucht `pip install piper-tts faster-whisper` und ffmpeg.
Jeder Schnipsel wird in mehreren Fassungen gesprochen; genommen wird die, die eine Spracherkennung am besten versteht.
Modell: https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium

    python erzeugen.py <modell.onnx> ../../ton                  alles neu (dauert fast eine Stunde)
    python erzeugen.py <modell.onnx> ../../ton --nur u_dips,z3  nur diese und fehlende neu, der Rest bleibt

Schreibt ton/stimme.mp3 (alle Schnipsel hintereinander) und ton/stimme.json (wo jeder liegt).
Neue Übung im Katalog: mit `--nur` laufen lassen (tests/ansage.test.mjs merkt, wenn ein Name fehlt).
"""
import json, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np
from piper import PiperVoice, SynthesisConfig

RATE, LUECKE = 16000, .25

# Schlüssel: was gesprochen wird. Die App kennt nur die Schlüssel.
WORTE = {
    'gleich': 'Gleich geht\'s los.', 'start_in_10': 'Start in zehn Sekunden.', 'test_in_10': 'Der Test beginnt in zehn Sekunden.',
    'los': 'Los!', 'locker_los': 'Los geht\'s, locker laufen.',
    'schnell': 'Jetzt schnell.', 'schnell_fuer': 'Jetzt schnell,', 'locker': 'Jetzt locker traben.', 'kurz_schnell': 'Schnell!', 'kurz_locker': 'Locker.',
    'pause_traben': 'Pause. Locker traben.', 'noch3': 'Noch drei Sekunden.', 'noch10': 'Noch zehn Sekunden.', 'noch30': 'Noch dreißig Sekunden.', 'noch1min': 'Noch eine Minute.',
    'halbzeit': 'Halbzeit.', 'auslaufen': 'Geschafft, jetzt auslaufen.', 'geschafft': 'Geschafft.', 'intervall': 'Intervall', 'block': 'Block', 'von': 'von', 'letztes': 'Letztes Intervall.',
    'stufe': 'Stufe', 'beendet': 'Test beendet.', 'naechster_satz': 'Nächster Satz:', 'naechste_uebung': 'Nächste Übung:', 'letzter_satz': 'Letzter Satz:',
    'kilo': 'Kilo,', 'wdh': 'Wiederholungen.', 'wdh1': 'Wiederholung.', 'sekunden': 'Sekunden.', 'sek': 'Sekunden', 'minuten': 'Minuten.', 'min': 'Minuten', 'minute': 'Minute',
    'je_seite': 'je Seite.', 'zusatz': 'Zusatzgewicht', 'saetze': 'Sätze geschafft.', 'satz1': 'Satz geschafft.', 'intervalle': 'Intervalle geschafft.',
    'bestwert': 'Neuer Bestwert. Stark!', 'test_ton': 'So klinge ich im Training.',
    'komma': 'Komma', 'ein': 'ein', 'eine': 'eine',
}
# Namen, die die deutsche Stimme sonst unverständlich spricht: so sagen, wie man es versteht ([[ ]] = Lautschrift).
AUSSPRACHE = {
    'Russian Twist': 'Russischer [[ tvˈɪst ]]', 'Goblet Squat': 'Goblet-Kniebeuge', 'Face Pulls': 'Feis Pulls',
    'Reverse Flys': 'Umgekehrte Fliegende', 'Box Jumps': 'Kastensprünge', 'Kettlebell Swing': 'Kettlebell-Schwung',
    'Pallof Press': 'Pallof-Press', 'Dead Bug': 'Der tote Käfer', 'Nordic Curls': 'Nordik [[ kˈœːls ]]', 'Hip Thrust': 'Hüftstoß',
    'Bizepscurls': 'Bizeps-Curls', 'Hammercurls': 'Hammer [[ kˈœːls ]]', 'Curls mit SZ-Stange': '[[ kˈœːls ]] mit der Es-Zett-Stange',
    'Rudern Langhantel': 'Langhantel-Rudern', 'Rudern einarmig': 'Einarmiges Rudern', 'Dips': 'Dipps', 'Beinbeuger': 'Bein-Beuger',
    '4×4-Intervalle': 'Vier mal vier Intervalle', '15/15-Intervalle': 'Fünfzehn-Fünfzehn-Intervalle',
}


def alles(uebungen):
    """Schlüssel → (Text, Träger). Mit Träger wird der ganze Satz gesprochen und alles bis zur Sprechpause abgeschnitten:
    Ein einzelnes Wort ohne Zusammenhang klingt sonst verschluckt."""
    aus = {k: (t, None) for k, t in WORTE.items()}
    for n in range(0, 301):
        aus[f'z{n}'] = ('eins' if n == 1 else str(n), 'Die Zahl ist:')
    for u in uebungen:
        aus[f'u_{u["id"]}'] = (AUSSPRACHE.get(u['name'], u['name']), 'Nächste Übung:')
    return aus


def sprich(voice, text, rauschen=.3):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        with wave.open(t.name, 'wb') as w:
            voice.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=1.15, noise_scale=rauschen, noise_w_scale=.3))
        roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', t.name, '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(roh, np.int16).astype(np.float32) / 32768


def pausen(x):
    """Sprechpausen als (Anfang, Ende) in Sekunden, in Schritten von 10 ms."""
    still = [np.abs(x[i:i + 160]).max() < .02 for i in range(0, len(x) - 160, 160)]
    aus, i = [], 0
    while i < len(still):
        j = i
        while j < len(still) and still[j]:
            j += 1
        if j - i >= 4 and i > 0 and j < len(still) - 8:
            aus.append((i / 100, j / 100))
        i = j + 1
    return aus


def nach_der_pause(x, traeger_lang):
    """Alles nach dem Doppelpunkt hinter dem Träger. Gesucht wird die Pause dort, wo der Träger endet:
    Die längste Pause im Ganzen kann auch mitten im Wort liegen (vor einem k oder t)."""
    nah = [(a, e) for a, e in pausen(x) if .7 * traeger_lang < a < 1.3 * traeger_lang]
    assert nah, 'keine Sprechpause hinter dem Träger'
    a, e = max(nah, key=lambda p: (p[1] - p[0]) - .3 * abs(p[0] - traeger_lang))
    return x[int(e * RATE) - 320:]


def fertig(x):
    # Stille vorn und hinten weg, mit kleinem Rand
    laut = np.where(np.abs(x) > .012)[0]
    x = x[max(0, laut[0] - 160):laut[-1] + 640]
    # Über Musik muss die Stimme durchkommen: leise Stellen anheben (weiche Begrenzung), dann auf volle Höhe
    x = np.tanh(x / (np.percentile(np.abs(x), 98) + 1e-6) * 1.4)
    return (x / np.max(np.abs(x)) * .92).astype(np.float32)


def fassungen(voice, text, traeger, lang):
    """Mehrere Arten, denselben Schnipsel zu sprechen. Die erste ist die Regel, die anderen Ersatz."""
    for rauschen in (.3, .55, .8):
        if traeger:
            try:
                yield fertig(nach_der_pause(sprich(voice, f'{traeger} {text}.', rauschen), lang[traeger]))
            except AssertionError:
                pass
            # Wort zuerst, danach der Rest: am Satzanfang spricht die Stimme deutlicher
            y = sprich(voice, f'{text}, ist dran.', rauschen)
            ende = [a for a, e in pausen(y) if a > .25 and y[int(e * RATE):].size > .25 * RATE]
            if ende:
                yield fertig(y[:int(ende[-1] * RATE) + 320])
        yield fertig(sprich(voice, f'{text}.', rauschen))


def glatt(s):
    s = s.lower().replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue').replace('ß', 'ss')
    return ''.join(c for c in s if c.isalnum())


def abstand(a, b):
    z = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        v, z[0] = z[0], i
        for j, y in enumerate(b, 1):
            v, z[j] = z[j], min(z[j] + 1, z[j - 1] + 1, v + (x != y))
    return z[-1] / max(1, len(b))


def hoerer():
    """Spracherkennung zum Gegenhören (`pip install faster-whisper`). Ohne sie wird die erste Fassung genommen."""
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return None
    m = WhisperModel('small', device='cpu', compute_type='int8')

    def hoer(x):
        rand = np.zeros(RATE // 2, np.float32)
        seg, _ = m.transcribe(np.concatenate([rand, x, rand]), language='de', beam_size=5, condition_on_previous_text=False, initial_prompt='Krafttraining im Fitnessstudio. Die Zahl ist: Nächste Übung:')
        return ' '.join(t.text for t in seg)
    return hoer


def vorhandene(ziel):
    """Die Schnipsel aus der fertigen Datei, für `--nur`."""
    lage = json.loads((Path(ziel) / 'stimme.json').read_text())['teile']
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(Path(ziel) / 'stimme.mp3'), '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(roh, np.int16).astype(np.float32) / 32767
    return {k: x[round(a * RATE):round((a + d) * RATE)] for k, (a, d) in lage.items()}


def main(modell, ziel, schalter=None, nur=''):
    behalten = {k: v for k, v in vorhandene(ziel).items() if k not in nur.split(',')} if schalter == '--nur' else {}
    uebungen = json.loads((Path(__file__).parents[2] / 'daten' / 'uebungen.json').read_text())['uebungen']
    voice = PiperVoice.load(modell)
    teile, lage, t = [], {}, 0
    stumm = np.zeros(int(LUECKE * RATE), np.float32)
    worte = alles(uebungen)
    # Wie lang der Träger allein gesprochen ist: dort liegt im ganzen Satz die Pause
    lang = {}
    for tr in {tr for _, tr in worte.values() if tr}:
        y = sprich(voice, tr)
        laut = np.where(np.abs(y) > .02)[0]
        lang[tr] = laut[-1] / RATE
    hoer = hoerer() if set(worte) - set(behalten) else None
    soll = {f'u_{u["id"]}': [u['name']] for u in uebungen} | {f'z{n}': [str(n)] for n in range(301)} | {f'z{n}': [str(n), w] for n, w in enumerate('null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf'.split())}
    unklar = []
    for k, (text, traeger) in worte.items():
        if k in behalten:
            x = behalten[k]
            lage[k] = [round(t / RATE, 4), round(len(x) / RATE, 4)]
            teile += [x, stumm]
            t += len(x) + len(stumm)
            continue
        ziele = [glatt(z) for z in soll.get(k, []) + [text] if '[[' not in z]
        beste, x = 9, None
        for y in fassungen(voice, text, traeger, lang):
            wert = 0 if hoer is None else min(abstand(glatt(hoer(y)), z) for z in ziele or [''])
            if wert < beste:
                beste, x = wert, y
            if wert == 0:
                break
        if beste > .25:
            unklar.append((k, round(beste, 2), hoer(x).strip()))
        print(k, round(beste, 2), file=sys.stderr, flush=True)
        lage[k] = [round(t / RATE, 4), round(len(x) / RATE, 4)]
        teile += [x, stumm]
        t += len(x) + len(stumm)
    ziel = Path(ziel); ziel.mkdir(exist_ok=True)
    pcm = (np.concatenate(teile) * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-codec:a', 'libmp3lame', '-b:a', '32k', '-map_metadata', '-1', str(ziel / 'stimme.mp3')], input=pcm, check=True)
    (ziel / 'stimme.json').write_text(json.dumps({'rate': RATE, 'stimme': 'Piper thorsten-medium (CC0)', 'laenge': round(t / RATE, 3), 'teile': lage}, separators=(',', ':')))
    if unklar:
        print('Von der Spracherkennung nicht sicher verstanden:', unklar)
    print(len(lage), 'Schnipsel,', round(t / RATE), 's,', (ziel / 'stimme.mp3').stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main(*sys.argv[1:5])
