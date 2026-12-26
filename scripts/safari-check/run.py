"""Tries the site in Safari, in Apple's simulators on a Mac (.github/workflows/safari.yml):

    python3 scripts/safari-check/run.py <dist> <out folder> <folder of the built test> "iPhone 17" "iPad (A16)"

Serves the built site on this machine, opens a problem in the simulator's Safari and lets SafariTests.swift use it with a finger.
For each device <out>/<device>/ gets the pictures, the log, and notes.txt (notes.js: how page and screen stood to each other).
"""
import http.server
import json
import os
import re
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = 8123
PROBLEM = f'http://localhost:{PORT}/#/p/expLogEquations/ee.exponential/5'
# A slow Mac took 100 seconds before the test began, and another waited a minute, twice, for something to come to rest.
SECONDS = 900
NOT_DONE = 'the test did not reach its end (log.txt)'


class Site(http.server.SimpleHTTPRequestHandler):
    folder = ''
    notes = None

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=Site.folder, **kwargs)

    def log_message(self, *_):
        pass

    def answer(self, kind, text):
        body = text.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', f'{kind}; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path in ('/', '/index.html'):
            with open(os.path.join(Site.folder, 'index.html'), encoding='utf-8') as f:
                self.answer('text/html', f.read().replace('</head>', '<script type="module" src="/notes.js"></script></head>', 1))
        elif path in ('/bare', '/bare-next'):
            # Two pages without any code, to compare: what the site does not do there either is not the site's fault.
            words = '<a href="/bare-next">The next page</a> <a href="#further">Further down</a>' if path == '/bare' else 'This is the next page.'
            self.answer('text/html', f'<!doctype html><meta name="viewport" content="width=device-width"><title>Bare</title><h1>{path[1:]}</h1><p>{words}</p>')
        elif path == '/notes.js':
            with open(os.path.join(HERE, 'notes.js'), encoding='utf-8') as f:
                self.answer('text/javascript', f.read())
        else:
            super().do_GET()

    def do_POST(self):
        words = self.rfile.read(int(self.headers.get('Content-Length', 0))).decode('utf-8', 'replace')
        with open(Site.notes, 'a', encoding='utf-8') as f:
            f.write(words + '\n')
        self.send_response(204)
        self.end_headers()


def simctl(*args, check=True):
    done = subprocess.run(['xcrun', 'simctl', *args], capture_output=True, text=True)
    if check and done.returncode != 0:
        raise SystemExit(f'simctl {" ".join(args)}: {done.stderr.strip()}')
    return done.stdout


def open_page(device, url):
    """The first page after a start can take longer than simctl waits."""
    for pause in (10, 20, 40, 0):
        done = subprocess.run(['xcrun', 'simctl', 'openurl', device, url], capture_output=True, text=True)
        if done.returncode == 0:
            return
        print('  the page did not open: ' + (done.stderr.strip().splitlines() or ['?'])[-1].strip(), flush=True)
        time.sleep(pause)
    raise SystemExit(f'{url} did not open')


def find(name):
    """The device with this name on the newest system."""
    found = []
    for runtime, devices in json.loads(simctl('list', 'devices', 'available', '-j'))['devices'].items():
        version = [int(n) for n in re.findall(r'\d+', runtime.rsplit('iOS', 1)[-1])]
        found += [(version, d['udid']) for d in devices if d['name'] == name and 'iOS' in runtime]
    if not found:
        raise SystemExit(f'no simulator called {name}')
    return max(found)


def touch(device, out, built):
    env = dict(os.environ, TEST_RUNNER_CHECK_PICTURES=out)
    test = subprocess.Popen(['xcodebuild', 'test-without-building', '-project', os.path.join(HERE, 'Safari.xcodeproj'), '-scheme', 'Safari',
                             '-destination', f'platform=iOS Simulator,id={device}', '-derivedDataPath', built],
                            env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
    late = threading.Timer(SECONDS, test.kill)
    late.start()
    bad, done = [], False
    started = time.time()
    with open(os.path.join(out, 'log.txt'), 'w', encoding='utf-8') as log:
        for line in test.stdout:
            log.write(line)
            found = re.search(r'CHECK (ok|FAILED|note|done|open)\b *(.*)', line)
            if not found:
                continue
            if found[1] == 'open':
                simctl('openurl', device, f'http://localhost:{PORT}{found[2].strip()}', check=False)
                continue
            print(f'  {time.time() - started:5.0f} s  {found[1]} {found[2].strip()}', flush=True)
            if found[1] == 'FAILED':
                bad.append(found[2].strip())
            if found[1] == 'done':
                done = True
                break
    late.cancel()
    test.kill()
    test.wait(timeout=30)
    if not done:
        bad.append(NOT_DONE)
        print('  FAILED ' + bad[-1], flush=True)
    return bad


def main():
    Site.folder, out, built, *names = sys.argv[1:]
    Site.folder = os.path.abspath(Site.folder)
    bad = []
    server = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Site)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    for name in names:
        version, device = find(name)
        folder = os.path.abspath(os.path.join(out, re.sub(r'\W+', '-', name).strip('-')))
        os.makedirs(folder, exist_ok=True)
        Site.notes = os.path.join(folder, 'notes.txt')
        print(f'{name}, iOS {".".join(map(str, version))}', flush=True)
        simctl('boot', device, check=False)
        simctl('bootstatus', device, '-b')
        open_page(device, PROBLEM)
        began = time.time()
        found = touch(device, folder, os.path.abspath(built))
        if NOT_DONE in found and time.time() - began < 300:
            # A Mac with much to do could not even take its own picture. Once more, now that everything has started.
            print('  once more', flush=True)
            os.replace(os.path.join(folder, 'log.txt'), os.path.join(folder, 'log-first.txt'))
            open_page(device, PROBLEM)
            found = touch(device, folder, os.path.abspath(built))
        bad += [f'{name}: {what}' for what in found]
        with open(Site.notes, encoding='utf-8') as f:
            print('\n'.join('    ' + line for line in f.read().splitlines()), flush=True)
        simctl('shutdown', device, check=False)
    print('\n'.join(['', f'{len(bad)} FAILED', *bad]) if bad else '\nall well', flush=True)
    sys.exit(1 if bad else 0)


main()
