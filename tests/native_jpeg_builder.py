"""Native decoder input is mandatory and cannot change source alpha."""
import hashlib,io,struct,tempfile,unittest,zlib
from pathlib import Path
from PIL import Image
import build_m847_complex as builder

class NativeJPEGInput(unittest.TestCase):
 def setUp(self):
  self.previous=(builder.REQUIRE_NATIVE_JPEGS,builder.NATIVE_JPEG_BITMAPS,builder.NATIVE_JPEG_USED)
  builder.REQUIRE_NATIVE_JPEGS=True;builder.NATIVE_JPEG_BITMAPS={};builder.NATIVE_JPEG_USED=set()
  jpeg=io.BytesIO();Image.new('RGB',(2,2),(60,140,220)).save(jpeg,format='JPEG')
  self.alpha=bytes([255,128,64,0]);self.payload=struct.pack('<HI',7,len(jpeg.getvalue()))+jpeg.getvalue()+zlib.compress(self.alpha)
 def tearDown(self):
  builder.REQUIRE_NATIVE_JPEGS,builder.NATIVE_JPEG_BITMAPS,builder.NATIVE_JPEG_USED=self.previous
 def test_missing_capture_cannot_silently_use_another_decoder(self):
  with self.assertRaisesRegex(ValueError,'Missing native JPEG'):builder.direct_tree([(35,self.payload)])
 def test_native_capture_must_preserve_every_source_alpha_byte(self):
  root=(Path(__file__).resolve().parent.parent/'.work').resolve();root.mkdir(exist_ok=True)
  with tempfile.TemporaryDirectory(dir=root,prefix='jpeg-input-test-') as folder:
   folder=Path(folder).resolve();self.assertTrue(folder.is_relative_to(root));file=folder/'native.png'
   key=hashlib.sha256(self.payload).hexdigest();builder.NATIVE_JPEG_BITMAPS[key]=file
   native=Image.new('RGBA',(2,2),(70,150,230,255));native.save(file)
   with self.assertRaises(AssertionError):builder.direct_tree([(35,self.payload)])
   native.putalpha(Image.frombytes('L',(2,2),self.alpha));native.save(file)
   builder.direct_tree([(35,self.payload)]);self.assertEqual(builder.NATIVE_JPEG_USED,{key})

if __name__=='__main__':unittest.main()
