package _fla {
  import flash.display.MovieClip;
  import flash.external.ExternalInterface;
import flash.filters.ConvolutionFilter;
import flash.filters.ColorMatrixFilter;
import flash.display.BitmapData;
import flash.geom.Point;
import flash.geom.Rectangle;
  public dynamic class MainTimeline extends MovieClip {
    public function MainTimeline() {
      super();
      addFrameScript(0, ready);
    }
    internal function ready():void {
      stop();
      MovieClip(this["body"]).stop();
      ExternalInterface.addCallback("qaStone", qaStone); ExternalInterface.addCallback("qaStep", qaStep);
      ExternalInterface.addCallback("qaProbe", qaProbe);
      ExternalInterface.addCallback("qaTree", qaTree);
    }
    public function qaStone():String {
 var cf:ConvolutionFilter = new ConvolutionFilter(3,3,[-2,-1,-1,0,1,0,1,2],5,100);
 var image:BitmapData = new BitmapData(5,5,true,0x00000000);
 for(var y:int=0;y<5;y++)for(var x:int=0;x<5;x++)image.setPixel32(x,y,uint((100+x*20+y*10)<<24 | (x*40+10)<<16 | (y*40+10)<<8 | 60));
 var dst:BitmapData = image.clone();dst.applyFilter(image,new Rectangle(0,0,5,5),new Point(0,0),cf);
 var pixels:Array=[];for(y=0;y<5;y++)for(x=0;x<5;x++)pixels.push(dst.getPixel32(x,y).toString(16));
 var control:BitmapData=image.clone();control.applyFilter(image,new Rectangle(0,0,5,5),new Point(0,0),new ConvolutionFilter(3,3,[0,0,0,0,0,0,0,0,0],1,100));
 var gray:BitmapData=image.clone();gray.applyFilter(image,new Rectangle(0,0,5,5),new Point(0,0),new ColorMatrixFilter([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0,0,0,1,0]));
 var extras:String="control="+control.getPixel32(2,2).toString(16)+",source="+image.getPixel32(2,2).toString(16)+",gray="+gray.getPixel32(2,2).toString(16);
 return extras+"|"+cf.matrix.join(",")+"|"+cf.divisor+"|"+cf.bias+"|"+cf.preserveAlpha+"|"+cf.clamp+"|"+pixels.join(",");
}
public function qaStep(frame:int):String {
      MovieClip(this["body"]).gotoAndStop(frame);
      return qaProbe();
    }
    public function qaProbe():String {
      var body:MovieClip = MovieClip(this["body"]);
      var leaf:int = -1;
      var inner:int = -1;
      var glow:int = -1;
      for (var i:int=0; i<body.numChildren; i++) {
        var child:MovieClip = body.getChildAt(i) as MovieClip;
        if (child != null && child.totalFrames==40) {
          leaf=child.currentFrame;
          inner=MovieClip(child.getChildAt(0)).currentFrame;
        }
        if (child != null && child.totalFrames==25) glow=child.currentFrame;
      }
      return String(body.currentFrame)+","+String(leaf)+","+String(inner)+","+String(glow);
    }
    public function qaTree():String {
      var body:MovieClip = MovieClip(this["body"]);
      var result:String = "body="+String(body.currentFrame);
      for (var i:int=0; i<body.numChildren; i++) {
        var child:MovieClip = body.getChildAt(i) as MovieClip;
        if (child != null && child.totalFrames>1) result += "|"+String(child.totalFrames)+"="+String(child.currentFrame);
      }
      return result;
    }
  }
}
