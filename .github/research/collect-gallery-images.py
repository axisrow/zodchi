"""Copy only the 286 PNGs listed in the Nokia research gallery."""
from pathlib import Path
import json
import re
import shutil
root = Path(__file__).resolve().parents[2]
manifest = json.loads(Path(__file__).with_name('gallery-image-manifest.json').read_text())
assert len(manifest) == 286
for name, source in manifest.items():
    assert re.fullmatch(r'gpt-[a-z0-9.-]+/(?:low|medium|high|xhigh|max)/(?:codex|zodchi)/\d{2}\.png',name)
    assert source.startswith(('benchmarks/codex-gateway/2026-12-20/','benchmarks/nokia-3310-2026-12-21/'))
    src = root / source
    assert src.resolve().is_relative_to(root / 'benchmarks') and src.suffix == '.png'
    with src.open('rb') as stream:
        assert stream.read(8) == bytes.fromhex('89504e470d0a1a0a'),src
    out = root / 'research-site' / 'screens' / name
    out.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(src,out)
