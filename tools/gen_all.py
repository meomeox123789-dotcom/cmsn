"""Regenerates every pixel-art asset into public/assets.

Usage (from the project root):
    pip install pillow numpy scipy
    python3 tools/gen_all.py
"""
import os, sys, subprocess
here = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'public', 'assets')
for script in ('gen_characters.py', 'gen_props.py', 'gen_world.py'):
    print('>>', script)
    subprocess.check_call([sys.executable, os.path.join(here, script), out])
print('All assets generated in', os.path.abspath(out))
