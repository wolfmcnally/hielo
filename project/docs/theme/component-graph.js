// The manual's only script: it enhances the component dependency graphs that
// ./bin/component-graph writes, and nothing else. Without it every drawing, link and list still
// works, and every component is an ordinary link to its documentation.
//
// With it, a reader traces one component at a time. Hovering over or focusing a component
// previews its neighbourhood: the component, the components that use it (drawn above, solid
// edges) and the components it uses (drawn below, dashed edges) stay bright, and everything
// else dims. A click, a tap or Enter selects the component: the highlight stays, and a panel
// names it, lists its users and dependencies (each links to its documentation), and offers
// Open docs and Clear. Escape, Clear or a click on empty canvas clears the selection. A modifier
// click or the context menu keeps the component's own link. Each figure also gets Fit, zoom and
// 100% controls; the drawing itself takes focus, and while it has focus the arrow keys pan it,
// + and - zoom and 0 returns to 100%. Keys are handled only there and stopped there, so the
// manual's own arrow-key navigation between chapters works everywhere else. A focused
// component is scrolled into view, which Firefox does not do for SVG links itself. Dragging
// with a mouse pans; touch scrolls as usual.
(function () {
  'use strict';

  var STEP = 1.25;
  var MIN = 0.25;
  var MAX = 4;
  var PAN = 40;
  var ROLES = ['cg-on', 'cg-self', 'cg-user', 'cg-dep', 'cg-in', 'cg-out'];
  // One selection on the page at a time: selecting in one figure clears any other.
  var active = null;

  function displayed(figure) {
    var drawings = figure.querySelectorAll('svg.cg-svg');
    for (var i = 0; i < drawings.length; i += 1) {
      if (getComputedStyle(drawings[i]).display !== 'none') {
        return drawings[i];
      }
    }
    return null;
  }

  function nodeOf(target) {
    return target && target.closest ? target.closest('.cg-node') : null;
  }

  /**
   * Every direct user and dependency of `name`, by name, from its node: the generator writes the
   * complete relations there, so a one-hop drawing that shows only some of them still lists all.
   */
  function relations(svg, name) {
    var node = svg.querySelector('.cg-node[data-name="' + name + '"]');
    var split = function (attribute) {
      var value = node === null ? '' : node.getAttribute(attribute) || '';
      return value === '' ? [] : value.split(' ');
    };
    return { users: split('data-users'), uses: split('data-uses') };
  }

  function mark(svg, name) {
    var related = relations(svg, name);
    var edges = svg.querySelectorAll('.cg-edge');
    for (var i = 0; i < edges.length; i += 1) {
      var into = edges[i].getAttribute('data-to') === name;
      var out = edges[i].getAttribute('data-from') === name;
      edges[i].classList.remove.apply(edges[i].classList, ROLES);
      if (into || out) {
        edges[i].classList.add('cg-on', into ? 'cg-in' : 'cg-out');
      }
    }
    var nodes = svg.querySelectorAll('.cg-node');
    for (var j = 0; j < nodes.length; j += 1) {
      var each = nodes[j].getAttribute('data-name');
      nodes[j].classList.remove.apply(nodes[j].classList, ROLES);
      var role =
        each === name
          ? 'cg-self'
          : related.users.indexOf(each) !== -1
            ? 'cg-user'
            : related.uses.indexOf(each) !== -1
              ? 'cg-dep'
              : null;
      if (role !== null) {
        nodes[j].classList.add('cg-on', role);
      }
    }
    svg.classList.add('cg-tracing');
  }

  function unmark(svg) {
    svg.classList.remove('cg-tracing');
    var marked = svg.querySelectorAll('.cg-on');
    for (var i = 0; i < marked.length; i += 1) {
      marked[i].classList.remove.apply(marked[i].classList, ROLES);
    }
  }

  function button(text, label, action) {
    var element = document.createElement('button');
    element.type = 'button';
    element.textContent = text;
    if (label) {
      element.setAttribute('aria-label', label);
    }
    element.addEventListener('click', action);
    return element;
  }

  function enhance(figure, figureIndex) {
    var viewport = figure.querySelector('.cg-viewport');
    if (viewport === null) {
      return;
    }
    var scale = 1;
    // Fit may go below the zoom floor so that a tall drawing fits a phone; zooming out from
    // there keeps that floor.
    var floor = MIN;
    var selected = null;
    var hovered = null;
    var focused = null;
    var lead = 'hover';

    // Highlighting: `selected` persists; a preview shows over it while a component is hovered
    // or focused, the one the latest input chose first, and the selection returns when neither
    // input rests on a component.
    function show(name) {
      var drawings = figure.querySelectorAll('svg.cg-svg');
      for (var i = 0; i < drawings.length; i += 1) {
        if (name === null) {
          unmark(drawings[i]);
        } else {
          mark(drawings[i], name);
        }
      }
    }
    function endPreview() {
      var first = lead === 'focus' ? focused : hovered;
      var second = lead === 'focus' ? hovered : focused;
      show(first !== null ? first : second !== null ? second : selected);
    }

    var panel = document.createElement('div');
    panel.className = 'cg-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Selected component');

    function nodeNamed(name) {
      var svg = displayed(figure);
      return svg === null ? null : svg.querySelector('.cg-node[data-name="' + name + '"]');
    }

    function list(title, names, kind) {
      var group = document.createElement('div');
      group.className = 'cg-panel-group cg-panel-' + kind;
      var heading = document.createElement('p');
      heading.className = 'cg-panel-heading';
      heading.textContent = title + ' (' + names.length + ')';
      group.appendChild(heading);
      if (names.length === 0) {
        var none = document.createElement('p');
        none.textContent = 'None';
        group.appendChild(none);
        return group;
      }
      var items = document.createElement('ul');
      names.forEach(function (each) {
        var item = document.createElement('li');
        // A relation the drawing shows links to its documentation, as its node does; one it
        // does not show, or the page's own component, is named.
        var shown = nodeNamed(each);
        var href = shown === null ? null : shown.getAttribute('href');
        if (href) {
          var link = document.createElement('a');
          link.href = href;
          link.textContent = each;
          item.appendChild(link);
        } else {
          item.textContent = each;
        }
        items.appendChild(item);
      });
      group.appendChild(items);
      return group;
    }

    function select(name, reveal, focusPanel) {
      if (name !== null && active !== null && active !== drop) {
        active();
      }
      active = name === null ? (active === drop ? null : active) : drop;
      selected = name;
      show(name);
      panel.textContent = '';
      if (name === null) {
        panel.hidden = true;
        return;
      }
      var node = nodeNamed(name);
      var svg = displayed(figure);
      var related = relations(svg, name);
      var title = document.createElement('p');
      title.className = 'cg-panel-title';
      title.tabIndex = -1;
      var strong = document.createElement('strong');
      strong.textContent = name;
      title.appendChild(strong);
      var label = node === null ? '' : node.getAttribute('aria-label') || '';
      var detail = label.indexOf(', ') === -1 ? '' : label.slice(label.indexOf(', ') + 2);
      if (detail) {
        title.appendChild(document.createTextNode(': ' + detail));
      }
      panel.appendChild(title);
      var actions = document.createElement('p');
      actions.className = 'cg-panel-actions';
      var href = node === null ? null : node.getAttribute('href');
      if (href) {
        var open = document.createElement('a');
        open.className = 'cg-open';
        open.href = href;
        open.textContent = 'Open ' + name + ' docs';
        actions.appendChild(open);
      }
      actions.appendChild(
        button('Clear', 'Clear the selection', function () {
          clearSelection();
        }),
      );
      // The actions come first, so that on a phone they are in view however long the lists.
      panel.appendChild(actions);
      panel.appendChild(list('Used by', related.users, 'users'));
      panel.appendChild(list('Uses', related.uses, 'uses'));
      panel.hidden = false;
      if (reveal && node !== null) {
        node.querySelector('.cg-box').scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      if (focusPanel) {
        title.focus();
      }
    }

    function drop() {
      select(null);
    }

    // Clearing returns focus to the component that was selected, so a keyboard reader keeps
    // their place.
    function clearSelection() {
      var node = selected === null ? null : nodeNamed(selected);
      select(null);
      if (node !== null && node.matches('a')) {
        node.focus();
      } else {
        viewport.focus();
      }
    }

    function apply(next) {
      var svg = displayed(figure);
      next = Math.min(MAX, Math.max(floor, next));
      var centre = (viewport.scrollLeft + viewport.clientWidth / 2) / scale;
      scale = next;
      var drawings = figure.querySelectorAll('svg.cg-svg');
      for (var i = 0; i < drawings.length; i += 1) {
        var box = drawings[i].viewBox.baseVal;
        drawings[i].style.width = box.width * scale + 'px';
        drawings[i].style.height = box.height * scale + 'px';
      }
      if (svg !== null) {
        viewport.scrollLeft = centre * scale - viewport.clientWidth / 2;
      }
      zoomText.textContent = Math.round(scale * 100) + '%';
    }

    function fit() {
      var svg = displayed(figure);
      if (svg === null) {
        return;
      }
      var box = svg.viewBox.baseVal;
      var width = viewport.clientWidth / box.width;
      var height = (window.innerHeight * 0.85) / box.height;
      var target = Math.min(width, height, 2);
      floor = Math.min(MIN, target);
      apply(target);
    }

    var toolbar = document.createElement('div');
    toolbar.className = 'cg-toolbar';
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Zoom the drawing');
    var zoomText = document.createElement('span');
    zoomText.className = 'cg-zoom';
    zoomText.setAttribute('aria-live', 'polite');
    toolbar.appendChild(button('Fit', null, fit));
    toolbar.appendChild(
      button('−', 'Zoom out', function () {
        apply(scale / STEP);
      }),
    );
    toolbar.appendChild(
      button('+', 'Zoom in', function () {
        apply(scale * STEP);
      }),
    );
    toolbar.appendChild(
      button('100%', 'Actual size', function () {
        apply(1);
      }),
    );
    toolbar.appendChild(zoomText);
    var hint = document.createElement('p');
    hint.className = 'cg-hint';
    hint.id = 'cg-hint-' + figureIndex;
    hint.textContent =
      'Tap, click or press Enter on a component to trace it: the components that use it ' +
      'stay bright above it with solid lines, the ones it uses below it with dashed lines.';
    viewport.parentNode.insertBefore(hint, viewport);
    var links = figure.querySelectorAll('a.cg-node');
    for (var k = 0; k < links.length; k += 1) {
      links[k].setAttribute('aria-describedby', hint.id);
    }
    viewport.parentNode.insertBefore(toolbar, viewport);
    viewport.parentNode.insertBefore(panel, viewport);
    viewport.setAttribute('tabindex', '0');
    viewport.setAttribute('role', 'group');
    viewport.setAttribute(
      'aria-label',
      viewport.getAttribute('aria-label') + '; arrow keys pan, plus and minus zoom',
    );
    apply(1);
    zoomText.textContent = '';

    figure.addEventListener('pointerover', function (event) {
      var node = nodeOf(event.target);
      if (node && event.pointerType !== 'touch') {
        hovered = node.getAttribute('data-name');
        lead = 'hover';
        endPreview();
      }
    });
    figure.addEventListener('pointerout', function (event) {
      var node = nodeOf(event.target);
      if (node && !(event.relatedTarget && node.contains(event.relatedTarget))) {
        hovered = null;
        endPreview();
      }
    });
    figure.addEventListener('focusin', function (event) {
      var node = nodeOf(event.target);
      focused = node ? node.getAttribute('data-name') : null;
      lead = 'focus';
      endPreview();
      if (node) {
        // Firefox does not scroll a focused SVG link into view; reveal its box, measured after
        // the highlight has widened its outline.
        node.querySelector('.cg-box').scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
    figure.addEventListener('focusout', function (event) {
      if (!figure.contains(event.relatedTarget)) {
        focused = null;
        endPreview();
      }
    });

    // A plain click, tap or Enter on a component selects it; a modifier click keeps the link.
    figure.addEventListener('click', function (event) {
      if (!viewport.contains(event.target)) {
        return;
      }
      var node = nodeOf(event.target);
      if (node === null) {
        select(null);
        return;
      }
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      select(node.getAttribute('data-name'), false, false);
    });

    // Enter on a focused component selects it and takes the reader to the panel. Handled here
    // rather than through the click it would synthesize, which engines report differently.
    figure.addEventListener('keydown', function (event) {
      var node = nodeOf(event.target);
      if (
        event.key === 'Enter' &&
        node &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      ) {
        event.preventDefault();
        select(node.getAttribute('data-name'), false, true);
      }
    });
    // Escape clears the selection wherever focus is: a click in Safari leaves focus outside.
    // Listened for while capturing, because the manual's search also takes Escape at the document
    // and cancels it, and the order the two scripts load in varies.
    document.addEventListener(
      'keydown',
      function (event) {
        if (event.key === 'Escape' && selected !== null) {
          clearSelection();
        }
      },
      true,
    );

    viewport.addEventListener('keydown', function (event) {
      if (event.target !== viewport || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      var handled = true;
      switch (event.key) {
        case 'ArrowLeft':
          viewport.scrollLeft -= PAN;
          break;
        case 'ArrowRight':
          viewport.scrollLeft += PAN;
          break;
        case 'ArrowUp':
          window.scrollBy(0, -PAN);
          break;
        case 'ArrowDown':
          window.scrollBy(0, PAN);
          break;
        case '+':
        case '=':
          apply(scale * STEP);
          break;
        case '-':
          apply(scale / STEP);
          break;
        case '0':
          apply(1);
          break;
        default:
          handled = false;
      }
      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }
    });

    // Drag to pan with a mouse or pen. A press that does not move stays a click.
    var drag = null;
    viewport.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'touch' || event.button !== 0) {
        return;
      }
      drag = {
        x: event.clientX,
        y: event.clientY,
        left: viewport.scrollLeft,
        top: window.scrollY,
        moved: false,
        id: event.pointerId,
      };
    });
    viewport.addEventListener('pointermove', function (event) {
      if (drag === null || event.pointerId !== drag.id) {
        return;
      }
      var dx = event.clientX - drag.x;
      var dy = event.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) {
        return;
      }
      if (!drag.moved) {
        drag.moved = true;
        viewport.classList.add('cg-panning');
        viewport.setPointerCapture(event.pointerId);
      }
      viewport.scrollLeft = drag.left - dx;
      window.scrollTo(window.scrollX, drag.top - dy);
    });
    function end(event) {
      if (drag !== null && event.pointerId === drag.id) {
        if (drag.moved) {
          viewport.classList.remove('cg-panning');
          // The click that ends a drag is not a click on what lies under it.
          var swallow = function (click) {
            click.preventDefault();
            click.stopPropagation();
          };
          viewport.addEventListener('click', swallow, { capture: true, once: true });
          setTimeout(function () {
            viewport.removeEventListener('click', swallow, { capture: true });
          }, 0);
        }
        drag = null;
      }
    }
    viewport.addEventListener('pointerup', end);
    viewport.addEventListener('pointercancel', function (event) {
      if (drag !== null && event.pointerId === drag.id) {
        viewport.classList.remove('cg-panning');
        drag = null;
      }
    });
  }

  var figures = document.querySelectorAll('.cg-figure');
  for (var i = 0; i < figures.length; i += 1) {
    enhance(figures[i], i);
  }
})();
