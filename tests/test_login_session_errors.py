from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import characters


class LoginSessionTests(unittest.TestCase):
    def test_duplicate_has_typed_error_and_never_releases_the_original_lock(self):
        with patch.object(characters,'_locks',{}):
            lock=characters.acquire(991)
            try:
                with self.assertRaises(characters.CharacterAlreadyOnlineError):characters.acquire(991)
                self.assertTrue(lock.locked())
            finally:lock.release()
            new_lock=characters.acquire(991)
            self.assertTrue(new_lock.locked());new_lock.release()

    def test_revoked_token_remains_an_authentication_error_and_releases_lock(self):
        with patch.object(characters,'_locks',{}),patch.object(characters,'_sessions',{}):
            with self.assertRaisesRegex(ValueError,'thu hồi'):characters.acquire(991,123)
            self.assertFalse(characters._locks[991].locked())
