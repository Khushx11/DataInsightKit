from http.server import BaseHTTPRequestHandler
import json
from datainsightkit.web import MAX_BYTES, profile_csv

class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        status = 200
        try:
            length = int(self.headers.get("Content-Length", "0"))
            # The JSON envelope and escaped newlines are separate from the CSV limit.
            if not 0 < length <= 4 * 1024 * 1024 + 65536:
                raise ValueError("Upload a CSV under 2 MiB.")
            payload = json.loads(self.rfile.read(length).decode("utf-8-sig"))
            if not isinstance(payload, dict):
                raise ValueError("Send a JSON object with CSV text.")
            text, fields = payload.get("csv"), payload.get("categorical", [])
            if not isinstance(text, str) or not isinstance(fields, list) or not all(isinstance(x,str) for x in fields):
                raise ValueError("Supply CSV text and a list of categorical columns.")
            if len(text.encode("utf-8")) > MAX_BYTES:
                raise ValueError("CSV exceeds the 2 MiB limit.")
            body = json.dumps(profile_csv(text, categorical=fields), allow_nan=False).encode()
        except (ValueError, UnicodeError) as error:
            status = 400
            body = json.dumps({"error": str(error)}).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)
