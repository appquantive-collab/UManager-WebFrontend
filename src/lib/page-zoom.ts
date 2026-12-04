/** Keep page gestures at the app's normal scale while allowing ordinary scrolling. */
export function disablePageZoom(): () => void {
  const options = { capture: true, passive: false } as const;
  const preventZoom = (event: Event) => event.preventDefault();
  // Safari exposes pinch gestures separately from touch events.
  const gestures = ["gesturestart", "gesturechange", "gestureend"] as const;
  for (const event of gestures) document.addEventListener(event, preventZoom, options);

  const preventMultiTouch = (event: TouchEvent) => {
    if (event.touches.length > 1) event.preventDefault();
  };
  document.addEventListener("touchstart", preventMultiTouch, options);
  document.addEventListener("touchmove", preventMultiTouch, options);

  // Desktop trackpads report pinch zoom as a Ctrl+wheel event.
  const preventWheelZoom = (event: WheelEvent) => {
    if (event.ctrlKey) event.preventDefault();
  };
  document.addEventListener("wheel", preventWheelZoom, options);

  const preventKeyboardZoom = (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && ["+", "=", "-", "_", "0"].includes(event.key)) event.preventDefault();
  };
  document.addEventListener("keydown", preventKeyboardZoom, options);

  return () => {
    for (const event of gestures) document.removeEventListener(event, preventZoom, options);
    document.removeEventListener("touchstart", preventMultiTouch, options);
    document.removeEventListener("touchmove", preventMultiTouch, options);
    document.removeEventListener("wheel", preventWheelZoom, options);
    document.removeEventListener("keydown", preventKeyboardZoom, options);
  };
}
