// Fit the complete native frame, including its HUD. Desktop keeps native pixels;
// smaller windows use one uniform transform for artwork, controls and input.
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 1;
export function fitNativeViewport(width, height, minimum = {width:1000,height:600}) {
  const availableWidth=positive(width),availableHeight=positive(height);
  const minWidth=positive(minimum.width),minHeight=positive(minimum.height);
  const scale=Math.min(1,availableWidth/minWidth,availableHeight/minHeight);
  const logicalWidth=scale<1?minWidth:availableWidth;
  const logicalHeight=scale<1?minHeight:availableHeight;
  return {width:logicalWidth,height:logicalHeight,scale,
    x:Math.max(0,(availableWidth-logicalWidth*scale)/2),
    y:Math.max(0,(availableHeight-logicalHeight*scale)/2)};
}

export function clientToStage(clientX, clientY, bounds, width, height) {
  return {x:(clientX-bounds.left)*width/(bounds.width||width),
    y:(clientY-bounds.top)*height/(bounds.height||height)};
}
