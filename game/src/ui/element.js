// Two helpers for building the display and touching the page only on change.

/** A new element with a class, inside `parent`. */
export function element(tag, className, parent, words = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = words;
  parent.append(node);
  return node;
}

/** Wraps a function so that it only runs when its argument differs from last time. */
export function onChange(apply) {
  let last;
  return (value) => {
    if (value === last) return;
    last = value;
    apply(value);
  };
}
