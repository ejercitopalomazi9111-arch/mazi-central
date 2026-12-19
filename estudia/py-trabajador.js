/* Estudia · Python de verdad (Pyodide 0.26.4, CPython 3.12 en WebAssembly) corriendo aparte de la página.
   Así un ciclo infinito no congela el teléfono: la página espera unos segundos y, si no contesta, lo apaga y prende otro. */
const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
importScripts(CDN + 'pyodide.js');

const AYUDANTE = String.raw`
import sys, io, json, builtins

ARCHIVO = '<tu código>'
TRADUCE = {
  'IndentationError': 'La sangría (los espacios al inicio del renglón) está mal. Lo que va DENTRO de un if, for, while o def lleva 4 espacios, y todo lo de un mismo bloque, los mismos.',
  'TabError': 'Mezclaste tabuladores y espacios. Usa sólo espacios: 4 por nivel.',
  'SyntaxError': 'Python no entiende cómo está escrito ese renglón. Revisa: paréntesis ( ) que abren y cierran, comillas " " que abren y cierran, y los dos puntos : al final de if, elif, else, for, while y def.',
  'NameError': 'Usaste un nombre que Python no conoce. ¿Lo escribiste igualito que cuando lo creaste (mayúsculas cuentan)? ¿Lo creaste ANTES de usarlo? Si era texto, ¿le faltan comillas?',
  'TypeError': 'Estás mezclando tipos que no se llevan, como texto + número. Convierte con int() o str(), o usa una f-string: f"Tengo {edad} años".',
  'ValueError': 'El valor no sirve para eso. Por ejemplo int("hola") truena: int() sólo convierte texto que parece número.',
  'ZeroDivisionError': 'No se puede dividir entre cero.',
  'IndexError': 'Pediste una posición que no existe. Se cuenta desde 0, así que la última es len(lista) - 1.',
  'KeyError': 'Esa llave no está en el diccionario. Revisa cómo la escribiste: mayúsculas y acentos cuentan.',
  'AttributeError': 'Ese dato no tiene ese método. Revisa que el nombre esté bien escrito y que el dato sea del tipo que crees.',
  'RecursionError': 'Una función se está llamando a sí misma sin parar.',
}

def _explica(e):
    nombre = type(e).__name__
    linea = None
    if isinstance(e, SyntaxError):
        linea = e.lineno
        ingles = f'{nombre}: {e.msg}'
    else:
        tb = e.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == ARCHIVO:
                linea = tb.tb_lineno
            tb = tb.tb_next
        ingles = f'{nombre}: {e}'
    return {'linea': linea, 'tipo': nombre, 'ingles': ingles, 'espanol': TRADUCE.get(nombre, 'Algo salió mal en tu programa.')}

FALTA = {'linea': None, 'tipo': 'EOFError', 'ingles': 'EOFError: EOF when reading a line',
         'espanol': 'Tu programa pidió más datos con input() de los que hay en «Entradas». Escribe uno más (un dato por renglón).'}

def _entrada(salida, cola):
    def entrada(msg=''):
        salida.write(str(msg))
        if not cola:
            raise EOFError('FALTA_ENTRADA')
        v = str(cola.pop(0))
        salida.write(v + '\n')
        return v
    return entrada

def _globales(salida, cola):
    return {'__name__': '__main__', '__builtins__': builtins, 'input': _entrada(salida, cola)}

def _correr(codigo, entradas, prueba):
    cola = [str(x) for x in entradas]
    out = io.StringIO()
    g = _globales(out, cola)
    viejo = sys.stdout
    sys.stdout = out
    err = None
    try:
        exec(compile(codigo, ARCHIVO, 'exec'), g)
    except EOFError as e:
        err = FALTA if str(e) == 'FALTA_ENTRADA' else _explica(e)
    except BaseException as e:
        err = _explica(e)
    finally:
        sys.stdout = viejo
    res = {'salida': out.getvalue(), 'error': err}
    if prueba:
        if err:
            res['prueba'] = {'ok': False, 'msg': 'Primero arregla el error de tu código (el cuadro rojo).'}
        else:
            def _probar(*ents):
                o = io.StringIO()
                gg = _globales(o, [str(x) for x in ents])
                v = sys.stdout
                sys.stdout = o
                try:
                    exec(compile(codigo, ARCHIVO, 'exec'), gg)
                finally:
                    sys.stdout = v
                return o.getvalue()
            def _probar_con(nuevo, *ents):
                import re
                nombre = nuevo.split('=')[0].strip()
                otro, n = re.subn(r'(?m)^' + re.escape(nombre) + r'\s*=.*$', lambda m: nuevo, codigo, count=1)
                o = io.StringIO()
                gg = _globales(o, [str(x) for x in ents])
                v = sys.stdout
                sys.stdout = o
                try:
                    exec(compile(otro, ARCHIVO, 'exec'), gg)
                finally:
                    sys.stdout = v
                return o.getvalue()
            g['_probar_con'] = _probar_con
            g['_salida'] = out.getvalue()
            g['_codigo'] = codigo
            g['_probar'] = _probar
            try:
                exec(prueba, g)
                res['prueba'] = {'ok': True}
            except AssertionError as e:
                res['prueba'] = {'ok': False, 'msg': str(e) or 'Todavía no cumple el reto.'}
            except NameError as e:
                res['prueba'] = {'ok': False, 'msg': f'Te falta crear: {e.name}'}
            except EOFError:
                res['prueba'] = {'ok': False, 'msg': 'Tu programa pide más datos con input() de los que debería.'}
            except Exception as e:
                res['prueba'] = {'ok': False, 'msg': f'Tu programa tronó al probarlo con otros datos: {type(e).__name__}: {e}'}
    return json.dumps(res, ensure_ascii=False)

def _rep(v):
    try:
        if callable(v) and hasattr(v, '__code__'):
            return ['función', v.__name__ + '()']
        r = repr(v)
        if len(r) > 70:
            r = r[:67] + '…'
        return [type(v).__name__, r]
    except Exception:
        return ['?', '?']

def _vars(d):
    o = {}
    for k, v in list(d.items()):
        if k.startswith('_') or k == 'input' or type(v).__name__ == 'module':
            continue
        o[k] = _rep(v)
    return o

class _Tope(Exception):
    pass

def _rastrear(codigo, entradas):
    cola = [str(x) for x in entradas]
    out = io.StringIO()
    g = _globales(out, cola)
    pasos = []
    def tr(frame, ev, arg):
        if frame.f_code.co_filename != ARCHIVO:
            return None
        fn = frame.f_code.co_name
        if ev == 'line' or (ev == 'return' and fn != '<module>'):
            if len(pasos) >= 400:
                raise _Tope()
            pasos.append({'l': frame.f_lineno, 'g': _vars(frame.f_globals), 'f': '' if fn == '<module>' else fn,
                          'loc': {} if fn == '<module>' else _vars(frame.f_locals), 'out': out.getvalue(), 'ev': ev,
                          'ret': _rep(arg)[1] if ev == 'return' else None})
        return tr
    viejo = sys.stdout
    sys.stdout = out
    err = None
    tope = False
    try:
        cod = compile(codigo, ARCHIVO, 'exec')
        sys.settrace(tr)
        exec(cod, g)
    except _Tope:
        tope = True
    except EOFError as e:
        err = FALTA if str(e) == 'FALTA_ENTRADA' else _explica(e)
    except BaseException as e:
        err = _explica(e)
    finally:
        sys.settrace(None)
        sys.stdout = viejo
    pasos.append({'l': None, 'g': _vars(g), 'f': '', 'loc': {}, 'out': out.getvalue(), 'ev': 'fin', 'ret': None})
    return json.dumps({'pasos': pasos, 'error': err, 'tope': tope}, ensure_ascii=False)
`;

let py = null;
const listo = (async () => {
  py = await loadPyodide({ indexURL: CDN });
  py.runPython(AYUDANTE);
  postMessage({ listo: true });
})().catch(e => postMessage({ fallo: String(e && e.message || e) }));

onmessage = async (e) => {
  const { id, tipo, codigo, entradas, prueba } = e.data;
  try {
    await listo;
    const f = py.globals.get(tipo === 'rastrear' ? '_rastrear' : '_correr');
    const ents = py.toPy(entradas || []);
    const r = tipo === 'rastrear' ? f(codigo, ents) : f(codigo, ents, prueba || '');
    ents.destroy(); f.destroy();
    postMessage({ id, ...JSON.parse(r) });
  } catch (err) {
    postMessage({ id, roto: String(err && err.message || err) });
  }
};
