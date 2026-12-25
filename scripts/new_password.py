"""
A new password for the web address: python3 scripts/new_password.py ["the words you want"]

Prints it once (it isn't kept anywhere) and rewrites the scrambled form in middleware.ts. Push to
main and every friend is asked for the new one.
"""
import hashlib
import re
import secrets
import sys
from pathlib import Path

WORDS = """amber anchor apple banjo barley basket beacon bison bramble brook candle canyon cedar cherry clover cobalt copper cotton cricket daisy delta ember falcon feather fern forest garnet ginger glacier harbor hazel heron hickory honey indigo ivory jasper juniper kettle lantern lemon lilac lumber magnet maple marble meadow mesa mint mitten moose nectar oasis ocean olive orchard otter paddle pebble pepper pine plum pocket poppy prairie puddle quartz quilt raven ribbon river rocket saddle saffron sage salmon shadow silver sparrow spruce summit sunset teapot thistle thunder timber tulip velvet violet walnut willow winter wren""".split()
said = " ".join(sys.argv[1:]) or "-".join(secrets.choice(WORDS) for _ in range(4))
plain = re.sub(r"[^a-z0-9]", "", said.lower())
if len(plain) < 10:
    sys.exit("Use at least 10 letters or numbers.")
salt = secrets.token_hex(16)
scrambled = hashlib.pbkdf2_hmac("sha256", plain.encode(), salt.encode(), 100000).hex()
f = Path(__file__).resolve().parent.parent / "middleware.ts"
s = f.read_text()
s = re.sub(r"const SALT = '.*?';", f"const SALT = '{salt}';", s, count=1)
s = re.sub(r"const SCRAMBLED = '.*?';", f"const SCRAMBLED = '{scrambled}';", s, count=1)
f.write_text(s)
print("New password:", said)
