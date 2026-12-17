package _fla {
  import flash.display.MovieClip;
  import flash.external.ExternalInterface;
  public dynamic class MainTimeline extends MovieClip {
    public function MainTimeline() {
      super();
      addFrameScript(0, ready);
    }
    internal function ready():void {
      stop();
      MovieClip(this["body"]).stop();
      ExternalInterface.addCallback("qaStep", qaStep);
      ExternalInterface.addCallback("qaProbe", qaProbe);
      ExternalInterface.addCallback("qaTree", qaTree);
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
