/* Each airline uses the renderer based on its documented local reference sample. */
(function () {
  'use strict';
  function renderer(theme) {
    const implementation = theme.region === 'international'
      ? window.MemoInternationalRenderer : window.MemoDomesticRenderer;
    if (!implementation) throw new Error('登机牌模板尚未加载，请刷新页面。');
    return implementation;
  }
  window.MemoBoardingRenderer = {
    size(theme) { return renderer(theme).size(theme); },
    draw(canvas, data, theme) { return renderer(theme).draw(canvas, data, theme); }
  };
})();
