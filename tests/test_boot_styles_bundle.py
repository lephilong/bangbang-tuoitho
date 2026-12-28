"""The stylesheet actually loaded by index.html must match the source CSS build."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class BootStylesBundleTests(unittest.TestCase):
    def test_runtime_bundle_matches_real_builder_output(self):
        repo = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as directory:
            isolated = Path(directory)
            (isolated / 'tools').mkdir()
            styles = isolated / 'www' / 'html5'
            styles.mkdir(parents=True)
            for name in ('build_m852_boot_styles.py', 'm852_boot_styles.json'):
                shutil.copyfile(repo / 'tools' / name, isolated / 'tools' / name)
            for source in (repo / 'www' / 'html5').glob('*.css'):
                shutil.copyfile(source, styles / source.name)
            result = subprocess.run(
                [sys.executable, '-I', str(isolated / 'tools' / 'build_m852_boot_styles.py')],
                capture_output=True, text=True, encoding='utf-8', timeout=20,
            )
            self.assertEqual(result.returncode, 0, result.stderr[-1200:])
            self.assertEqual(
                (styles / 'm852_boot_styles.css').read_bytes(),
                (repo / 'www' / 'html5' / 'm852_boot_styles.css').read_bytes(),
                'Rebuild runtime CSS with python tools/build_m852_boot_styles.py',
            )


if __name__ == '__main__':
    unittest.main()
