// m-ci-speed-a (Dinos 19/12, σημείο 1): η επανάληψη του page.goto γίνεται ΜΟΝΟ σε timeout/δίκτυο, μία φορά, και μετριέται.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const TESTS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const py = (code) => JSON.parse(execFileSync('python3', ['-c', `import sys,json; sys.path.insert(0, ${JSON.stringify(TESTS)})\n${code}`], { encoding: 'utf8' }).trim().split('\n').pop());
const FAKE = `
import gotoretry as G
class TimeoutError(Exception): pass
class Error(Exception): pass
def run(errs):
    calls=[]
    class P:
        def goto(self,url,**kw):
            calls.append(url)
            if errs: raise errs.pop(0)
            return 'ok'
    pg=G.goto_wrap(P()); G.GOTO_RETRY.clear()
    try: r=pg.goto('http://x/v4/')
    except Exception as e: r='raised:'+type(e).__name__
    return [r,len(calls),len(G.GOTO_RETRY)]
`;
test('goto: timeout → μία επανάληψη, μετριέται', () => {
  assert.deepEqual(py(FAKE + `print(json.dumps(run([TimeoutError('Page.goto: Timeout 30000ms exceeded.')])))`), ['ok', 2, 1]);
});
test('goto: σφάλμα δικτύου net::ERR_ → μία επανάληψη', () => {
  assert.deepEqual(py(FAKE + `print(json.dumps(run([Error('net::ERR_CONNECTION_RESET at http://x')])))`), ['ok', 2, 1]);
});
test('goto: δύο timeouts στη σειρά → αποτυγχάνει (όχι άπειρες επαναλήψεις)', () => {
  assert.deepEqual(py(FAKE + `print(json.dumps(run([TimeoutError('Timeout 30000ms exceeded'),TimeoutError('Timeout 30000ms exceeded')])))`), ['raised:TimeoutError', 2, 1]);
});
test('goto: άλλο σφάλμα (όχι timeout/δίκτυο) → καμία επανάληψη', () => {
  assert.deepEqual(py(FAKE + `print(json.dumps(run([Error('Target page, context or browser has been closed')])))`), ['raised:Error', 1, 0]);
});
test('goto: η επανάληψη περιμένει το DOM (domcontentloaded), όχι ξανά το «load» που κόλλησε', () => {
  const r = py(`import gotoretry as G
class TimeoutError(Exception): pass
kws=[]
class P:
    def goto(self,url,**kw):
        kws.append(kw.get('wait_until'))
        if len(kws)==1: raise TimeoutError('Timeout 30000ms exceeded')
        return 'ok'
pg=G.goto_wrap(P()); G.GOTO_RETRY.clear(); print(json.dumps([pg.goto('http://x/'), kws]))`);
  assert.deepEqual(r, ['ok', [null, 'domcontentloaded']]);
});
