// The content script and the calibration frame have distinct DOM classes.
 // Use the frame's own constructors and geometry for the snapshot. The
 // host document stays outside the renderer, even on pages with strict CSP.
 const {Node,Element,HTMLElement,HTMLCanvasElement,HTMLDetailsElement,HTMLImageElement,
 HTMLVideoElement,SVGSVGElement,ShadowRoot,NodeFilter,MutationObserver,ResizeObserver,
 AbortSignal,AbortController,Event,CustomEvent,DOMRect,devicePixelRatio,innerWidth,
 innerHeight,scrollX,scrollY,visualViewport,location}=window;
 const getComputedStyle=window.getComputedStyle.bind(window);
 const requestAnimationFrame=window.requestAnimationFrame.bind(window);
 const cancelAnimationFrame=window.cancelAnimationFrame.bind(window);
 const matchMedia=window.matchMedia.bind(window);
