"""Fetch one public NBA 2K23 player page. No logins, challenge handling or retries."""
import re
import sys
try:
    import requests
except ImportError:
    sys.exit(12)

if len(sys.argv)!=2 or not re.fullmatch(r'23[0-9]{3,7}',sys.argv[1]):
    sys.exit(2)
try:
    with requests.get('https://2kdb.net/player/'+sys.argv[1], stream=True,
                      headers={'User-Agent':'MyTEAM-Revival/1.0 (personal offline launcher)'},
                      allow_redirects=False, timeout=(5,12)) as page:
        if page.status_code!=200:
            sys.exit(page.status_code)
        data=bytearray()
        for part in page.iter_content(65536):
            data.extend(part)
            if len(data)>6000000:
                sys.exit(413)
        sys.stdout.buffer.write(data)
except requests.RequestException:
    sys.exit(1)
