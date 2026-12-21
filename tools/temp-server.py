# -*- coding: utf-8 -*-
"""本机 CPU 温度小服务：给博客的「今日心情」提供真实温度。

读取 Windows WMI 热区计数器（不需要管理员权限），监听 127.0.0.1:8790。
用法：双击 start-temp-server.bat，或者在本目录执行 python temp-server.py
"""
import json
import subprocess
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 8790
_cache = {"t": 0.0, "c": None}

PS_CMD = (
    "$ErrorActionPreference='Stop';"
    "$p = Get-CimInstance Win32_PerfFormattedData_Counters_ThermalZoneInformation |"
    " Select-Object -First 1 -ExpandProperty HighPrecisionTemperature; $p"
)


def read_temp():
    """返回摄氏度；读不到返回 None。结果缓存 12 秒，避免频繁起进程。"""
    now = time.time()
    if now - _cache["t"] < 12 and _cache["c"] is not None:
        return _cache["c"]
    c = None
    try:
        out = subprocess.check_output(
            ["powershell", "-NoProfile", "-NonInteractive", "-Command", PS_CMD],
            text=True, timeout=12, creationflags=0x08000000
        ).strip().splitlines()
        raw = float(out[-1].strip())
        c = round(raw / 10.0 - 273.15, 1)
        if not (-20 <= c <= 130):
            c = None
    except Exception:
        c = None
    _cache["t"] = now
    _cache["c"] = c
    return c


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, body, ctype="application/json; charset=utf-8"):
        data = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.startswith("/temp"):
            c = read_temp()
            if c is None:
                self._send(503, json.dumps({"c": None, "error": "no sensor"}))
            else:
                self._send(200, json.dumps({"c": c, "src": "sensor"}))
        elif self.path.startswith("/favicon"):
            self._send(204, "")
        else:
            self._send(200, "temp-server ok. GET /temp", "text/plain; charset=utf-8")

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    print("温度服务已启动: http://127.0.0.1:%d/temp" % PORT)
    print("首次读取约 1-2 秒，之后 12 秒内复用缓存。关闭窗口即停止。")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
