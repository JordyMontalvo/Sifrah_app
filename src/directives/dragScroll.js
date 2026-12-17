/**
 * v-drag-scroll
 *
 * Permite desplazar con ratón un contenedor con scroll horizontal cuya
 * barra está oculta (p. ej. una fila de chips):
 *  - Rueda vertical → desplazamiento horizontal, solo mientras quede
 *    recorrido en esa dirección; en los bordes la rueda vuelve a mover la página.
 *  - Arrastrar con el botón izquierdo desplaza la fila. Un arrastre real
 *    (más allá de DRAG_THRESHOLD) cancela el clic que lo sigue, para no
 *    seleccionar un chip sin querer.
 *
 * En pantallas táctiles no interviene: el scroll nativo ya funciona y
 * solo se atienden punteros de tipo "mouse".
 */

const DRAG_THRESHOLD = 5; // px antes de considerar que es un arrastre
const DRAGGING_CLASS = 'is-drag-scrolling';

function canScrollHorizontally(el) {
  return el.scrollWidth > el.clientWidth;
}

function createHandlers(el) {
  let startX = 0;
  let startScrollLeft = 0;
  let pointerId = null;
  let dragging = false;

  function onWheel(event) {
    if (!canScrollHorizontally(el)) return;
    // Si el gesto ya es horizontal (trackpad, Shift+rueda) lo maneja el navegador.
    if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;

    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    const atStart = el.scrollLeft <= 0 && event.deltaY < 0;
    const atEnd = el.scrollLeft >= maxScrollLeft - 1 && event.deltaY > 0;
    if (atStart || atEnd) return;

    event.preventDefault();
    el.scrollLeft += event.deltaY;
  }

  function onPointerDown(event) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (!canScrollHorizontally(el)) return;

    pointerId = event.pointerId;
    startX = event.clientX;
    startScrollLeft = el.scrollLeft;
    dragging = false;
  }

  function onPointerMove(event) {
    if (event.pointerId !== pointerId) return;

    const deltaX = event.clientX - startX;
    if (!dragging) {
      if (Math.abs(deltaX) < DRAG_THRESHOLD) return;
      dragging = true;
      el.setPointerCapture(pointerId);
      el.classList.add(DRAGGING_CLASS);
    }
    el.scrollLeft = startScrollLeft - deltaX;
  }

  function endDrag(event) {
    if (event.pointerId !== pointerId) return;

    if (dragging) {
      el.classList.remove(DRAGGING_CLASS);
      if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
      // El navegador emite un clic al soltar; tras un arrastre no debe contar.
      el.addEventListener('click', suppressClick, { capture: true, once: true });
      // Si no llega ningún clic (se soltó fuera), retirar el bloqueo.
      setTimeout(() => el.removeEventListener('click', suppressClick, { capture: true }), 0);
    }
    pointerId = null;
    dragging = false;
  }

  function suppressClick(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  // Evita el arrastre nativo de imágenes/enlaces dentro de la fila.
  function onDragStart(event) {
    event.preventDefault();
  }

  return {
    wheel: [onWheel, { passive: false }],
    pointerdown: [onPointerDown],
    pointermove: [onPointerMove],
    pointerup: [endDrag],
    pointercancel: [endDrag],
    dragstart: [onDragStart],
  };
}

export default {
  bind(el) {
    const handlers = createHandlers(el);
    Object.keys(handlers).forEach((type) => {
      const [listener, options] = handlers[type];
      el.addEventListener(type, listener, options);
    });
    el.__dragScrollHandlers__ = handlers;
  },

  unbind(el) {
    const handlers = el.__dragScrollHandlers__;
    if (!handlers) return;
    Object.keys(handlers).forEach((type) => {
      const [listener, options] = handlers[type];
      el.removeEventListener(type, listener, options);
    });
    delete el.__dragScrollHandlers__;
  },
};
