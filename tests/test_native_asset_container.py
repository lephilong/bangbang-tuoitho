import struct
import tempfile
import unittest
from pathlib import Path
from tools.m872_native_catalog import Container, fnv1a


class NativeAssetContainerTests(unittest.TestCase):
    def container(self, payload, length=None):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        path = Path(temporary.name) / 'plain-assets.bin'
        length = len(payload) if length is None else length
        entry = struct.pack('<IIIII', fnv1a('/test.png'), 0, 0, 0, length)
        path.write_bytes(struct.pack('<II', 0x31504242, 1) + entry + payload)
        return Container(path)

    def test_aligned_png_retains_its_last_byte(self):
        png = (Path(__file__).resolve().parents[1] /
               'www/html5/assets_m883/1fea9f06e12bb63e1fc6ec89.png').read_bytes()
        container = self.container(b'\0' + png, len(png))
        self.assertEqual(container.blob(container.locate('/test.png')), png)

    def test_unaligned_png_bytes_are_unchanged(self):
        png = b'\x89PNG\r\n\x1a\nexample'
        container = self.container(png)
        self.assertEqual(container.blob(container.locate('/test.png')), png)

    def test_non_png_embedded_data_is_unchanged(self):
        container = self.container(b'plain descriptor')
        self.assertEqual(container.blob(container.locate('/test.png')), b'plain descriptor')

    def test_truncated_aligned_png_fails_instead_of_emitting_a_short_file(self):
        png = b'\x89PNG\r\n\x1a\nexample'
        container = self.container(b'\0' + png[:-1], len(png))
        with self.assertRaisesRegex(ValueError, 'truncated aligned PNG'):
            container.blob(container.locate('/test.png'))
