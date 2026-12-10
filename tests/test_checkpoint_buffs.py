from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
from battle_persistence import encode, decode
from battle_runtime import _IndexedBuffs


class CheckpointBuffTests(unittest.TestCase):
    def test_indexed_buffs_preserve_values_and_shared_identity(self):
        shared = {'started_at': 123, 'stacks': [1, 2]}
        buffs = _IndexedBuffs({(1, 500101): shared, (2, 500101): shared})
        loaded = decode(encode({'buffs': buffs, 'cast': shared}))
        self.assertEqual(loaded['buffs'], dict(buffs))
        self.assertIs(loaded['buffs'][(1, 500101)], loaded['cast'])
        self.assertIs(loaded['buffs'][(1, 500101)], loaded['buffs'][(2, 500101)])


if __name__ == '__main__':
    unittest.main()
