"""Run with the installed Hermes Python, not a system Python. Emits JSON evidence."""
import argparse
from datetime import datetime, timezone
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
import socket
import subprocess
import sys
import tempfile
from threading import Thread
import time
from urllib.error import HTTPError
from urllib.request import build_opener, ProxyHandler, Request

OLLAMA = 'http://127.0.0.1:11434'
MODEL = 'qwen3.5:0.8b'
HTTP = build_opener(ProxyHandler({}))


def ollama(path, body=None):
    req = Request(OLLAMA + path, body, {'Content-Type': 'application/json'})
    try:
        with HTTP.open(req, timeout=90) as response:
            return response.status, response.headers['Content-Type'], response.read()
    except HTTPError as exc:
        return exc.code, exc.headers['Content-Type'], exc.read()


def install_network_guard():
    # Python TCP/DNS guard (installed in CLI and spawned Python gateway), not an OS sandbox.
    # The gateway and Windows socketpair both need ephemeral loopback connections.
    def check(address):
        if not isinstance(address, tuple) or address[0] not in ('127.0.0.1', '::1', 'localhost'):
            raise PermissionError('P06 network guard: non-loopback address denied')
    for name in ('connect', 'connect_ex', 'sendto'):
        original = getattr(socket.socket, name)
        def guarded(self, *args, call=original):
            check(args[-1])
            return call(self, *args)
        setattr(socket.socket, name, guarded)
    original_dns = socket.getaddrinfo
    def dns(host, port, *args, **kwargs):
        check((host, port))
        return original_dns(host, port, *args, **kwargs)
    socket.getaddrinfo = dns


def integrity(root):
    names = ('config.yaml', '.env', 'auth.json', 'active_profile')
    return {name: hashlib.sha256((root / name).read_bytes()).digest()
            if (root / name).is_file() else None for name in names}


def stop_fixture_gateway(root):
    import psutil  # installed Hermes dependency
    record_path = root / 'gateway.pid'
    if not record_path.exists():
        return False
    record = json.loads(record_path.read_text(encoding='utf-8'))
    if Path(record['hermes_home']).resolve() != root.resolve():
        raise RuntimeError('Refusing to stop a gateway outside the fixture')
    try:
        proc = psutil.Process(record['pid'])
        argv = proc.cmdline()
        if 'gateway' not in argv or '--idle-exit' not in argv or abs(proc.create_time() - record['start_time'] / 100) > 2:
            raise RuntimeError('Fixture gateway process identity mismatch')
        proc.terminate()
        proc.wait(timeout=15)
    except psutil.NoSuchProcess:
        pass
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live-home', required=True, type=Path,
                        help='Read-only fingerprint of the active Hermes home')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    before = integrity(args.live_home)
    assert before['config.yaml'] is not None, 'Live home did not contain config.yaml'
    assert not json.loads(ollama('/api/ps')[2])['models'], 'Ollama is not idle'
    assert MODEL in {m['name'] for m in json.loads(ollama('/api/tags')[2])['models']}
    evidence = dict(started_utc=datetime.now(timezone.utc).isoformat(),
                    ollama=json.loads(ollama('/api/version')[2])['version'], model=MODEL, cases=[])
    scratch_dir = args.live_home / 'cache' / 'scratch'
    assert scratch_dir.is_dir(), 'Hermes scratch root missing'
    with tempfile.TemporaryDirectory(prefix='hermes-p06-', dir=scratch_dir) as scratch:
        root = Path(scratch)
        (root / 'sitecustomize.py').write_text(
            f"import runpy\nrunpy.run_path({str(Path(__file__).resolve())!r})['install_network_guard']()\n",
            encoding='utf-8')
        events = []
        settings = {}
        token = 'P06-' + secrets.token_hex(8)
        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *_):
                pass

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
                route = self.path
                record = dict(path=route, model=body.get('model'),
                              tool_result_has_canary=any(token in str(m.get('content'))
                                  for m in body.get('messages', []) if m.get('role') == 'tool'))
                events.append(record)
                kind = 'application/json'
                if route == '/primary/v1/chat/completions':
                    status = settings['status']
                    payload = json.dumps({'error': {'message': f'P06 synthetic HTTP {status}',
                                          'type': 'rate_limit_error' if status == 429 else 'server_error'}}).encode()
                elif route == '/local/v1/chat/completions' and body.get('model') == MODEL:
                    body.update(max_tokens=256, temperature=0, reasoning_effort='none')
                    status, kind, payload = ollama('/v1/chat/completions', json.dumps(body).encode())
                    if status == 200:
                        if body.get('stream'):
                            messages = [choice.get('delta', {}) for line in payload.splitlines()
                                        if line.startswith(b'data: ') and line != b'data: [DONE]'
                                        for choice in json.loads(line[6:]).get('choices', [])]
                        else:
                            messages = [json.loads(payload)['choices'][0]['message']]
                        record['tool_calls'] = [c['function']['name'] for msg in messages
                                                for c in msg.get('tool_calls') or [] if c.get('function', {}).get('name')]
                        record['response_has_canary'] = token in ''.join(msg.get('content') or '' for msg in messages)
                else:
                    status, payload = 404, b'{}'
                record['status'] = status
                self.send_response(status)
                self.send_header('Content-Type', kind)
                self.send_header('Content-Length', str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

        with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            port = server.server_port
            try:
                for status, fallback, limit, tool in [(429, False, 2, False), (429, True, 2, False),
                                                       (503, True, 1, False), (429, True, 1, True)]:
                    events.clear()
                    settings['status'] = status
                    home = root / 'profiles' / f'case-{len(evidence["cases"])}'
                    home.mkdir(parents=True)
                    (home / 'fixture.txt').write_text(token, encoding='utf-8')
                    env = {k: v for k, v in os.environ.items() if k.upper() in {'SYSTEMROOT', 'WINDIR', 'PATH', 'COMSPEC', 'PATHEXT'}}
                    env.update(HERMES_HOME=str(home), HOME=str(home), USERPROFILE=str(home),
                               APPDATA=str(home), LOCALAPPDATA=str(home), TMPDIR=str(home), TEMP=str(home),
                               TMP=str(home), PYTHONIOENCODING='utf-8', NO_PROXY='127.0.0.1',
                               PYTHONPATH=str(root))
                    base = f'http://127.0.0.1:{port}'
                    def provider(model, route):
                        return dict(provider='custom', model=model, base_url=f'{base}/{route}/v1',
                                    api_key='p06-placeholder', context_length=4096)
                    primary = provider('p06-primary', 'primary')
                    primary['default'] = primary.pop('model')
                    primary['context_length'] = 64000  # synthetic primary never runs inference
                    config = dict(model=primary, fallback_providers=[provider(MODEL, 'local')] if fallback else [],
                                  agent=dict(api_max_retries=limit, auto_recovery_cycles=0, reasoning_effort='none'),
                                  display=dict(streaming=False),
                                  platform_toolsets={'cli': ['file'] if tool else []})
                    (home / 'config.yaml').write_text(json.dumps(config), encoding='utf-8')
                    cmd = [sys.executable, '-m', 'hermes_cli.main']
                    if not evidence['cases']:
                        version = subprocess.check_output(cmd + ['--version'], env=env, cwd=home, timeout=30, text=True)
                        evidence['isolated_hermes'] = version.splitlines()[0]

                    prompt = ('Use read_file to read the entire file at ' + (home / 'fixture.txt').as_posix() +
                              '. Reply with only its exact text.' if tool else 'Reply with only P06_READY.')
                    start = time.monotonic()
                    result = subprocess.run(cmd + ['chat', '--ignore-rules', '-Q', '--max-turns', '4'] +
                                            (['-t', 'file'] if tool else []) + ['-q', prompt],
                                            env=env, cwd=home, capture_output=True, text=True, timeout=130)
                    output = result.stdout + result.stderr
                    snippets = [line.strip() for line in output.splitlines() if re.search(r'fallback|P06_READY|P06 synthetic|unknown toolset|error|retry|read_file', line, re.I)]
                    row = dict(http=status, fallback=fallback, retry_setting=limit, tool=tool,
                               seconds=round(time.monotonic() - start, 2), exit=result.returncode,
                               requests=list(events), ready='P06_READY' in result.stdout,
                               canary_in_final=token in result.stdout)
                    row['diagnostics'] = [line.replace(str(root), '<scratch>').replace(root.as_posix(), '<scratch>').replace(token, '<canary>').replace(base, '<fixture>') for line in snippets][:35]
                    print(f'P06 case {len(evidence["cases"])}: {row["seconds"]}s, {len(events)} requests', file=sys.stderr, flush=True)
                    evidence['cases'].append(row)
            finally:
                server.shutdown()
                thread.join()
                # Restore idle state after using the existing daemon; never pull a model.
                evidence['ollama_unload_status'] = ollama('/api/generate', json.dumps({'model': MODEL, 'keep_alive': 0}).encode())[0]
                evidence['fixture_gateway_stopped'] = stop_fixture_gateway(root)
    after = integrity(args.live_home)
    evidence['active_files_present'] = [k for k, v in before.items() if v is not None]
    evidence['active_files_unchanged'] = before == after
    evidence['ollama_idle_after'] = not json.loads(ollama('/api/ps')[2])['models']
    report = json.dumps(evidence, indent=2, ensure_ascii=True) + '\n'
    if args.output:
        args.output.write_text(report, encoding='utf-8')
    print(report, end='')


if __name__ == '__main__':
    main()
