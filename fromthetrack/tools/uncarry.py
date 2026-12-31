#!/usr/bin/env python3
"""Turn screenshots of tools/carry.html back into map tiles: uncarry.py OUTDIR shot1.png shot2.png ..."""
import gzip, os, struct, sys, zlib
from PIL import Image
parts, need = {}, None
for f in sys.argv[2:]:
    b = Image.open(f).convert("RGB").tobytes()
    magic, page, pages, n, crc, total = struct.unpack(">6I", b[:24])
    assert magic == 0x46545431, f + ": not a carrier picture"
    assert zlib.crc32(b[24:24+n]) == crc, f + ": pixels changed on the way"
    parts[page] = b[24:24+n]; need = pages
assert len(parts) == need, f"have {sorted(parts)} of {need}"
d, o, k = gzip.decompress(b"".join(parts[i] for i in range(need))), 0, 0
while o < len(d):
    z, x, y, n = struct.unpack(">BIII", d[o:o+13]); o += 13
    os.makedirs(f"{sys.argv[1]}/{z}/{x}", exist_ok=True); open(f"{sys.argv[1]}/{z}/{x}/{y}.pbf", "wb").write(d[o:o+n]); o += n; k += 1
print(k, "tiles")
