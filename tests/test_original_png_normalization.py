"""The supplied source bitmap must normalize to the published original bytes."""
import hashlib
import importlib.util
from pathlib import Path
import unittest
import zlib

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location('original_png', ROOT / 'tools/m872_original_png.py')
PNG = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PNG)


class OriginalPngNormalizationTests(unittest.TestCase):
    def test_supplied_original_matches_published_native_bitmap_without_pixel_changes(self):
        raw = (ROOT / 'tests/fixtures/m872/original_button_num_plus.png').read_bytes()
        expected = (ROOT / 'www/html5/assets_m872/f10fc356775b22100a2057ca.png').read_bytes()
        actual = PNG.normalize(raw)
        self.assertEqual(actual, expected)
        self.assertEqual(hashlib.sha256(actual).hexdigest(),
                         'f10fc356775b22100a2057ca0248152e12173d54c6f0f3fb0686f216749981e5')
        scanlines = lambda blob: zlib.decompress(b''.join(data for kind, data in PNG.parts(blob)
                                                       if kind == b'IDAT'))
        self.assertEqual(scanlines(raw), scanlines(actual))
        self.assertEqual(PNG.parts(raw)[0], PNG.parts(actual)[0])

    def test_corrupted_source_chunk_is_rejected_before_output(self):
        raw = bytearray((ROOT / 'tests/fixtures/m872/original_button_num_plus.png').read_bytes())
        raw[20] ^= 1
        with self.assertRaises(AssertionError):
            PNG.normalize(bytes(raw))


if __name__ == '__main__':
    unittest.main()
