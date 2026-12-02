// Generic right-click menu. items: [{ label, action, disabled }] or 'sep'
const menu = document.createElement('div');
menu.className = 'ctx-menu';
menu.hidden = true;
document.body.appendChild(menu);

export function showMenu(e, items) {
  e.preventDefault();
  e.stopPropagation();
  menu.innerHTML = '';
  items.forEach((it) => {
    if (it === 'sep') {
      menu.appendChild(Object.assign(document.createElement('hr'), { className: 'ctx-sep' }));
      return;
    }
    const b = document.createElement('button');
    b.textContent = it.label;
    b.disabled = !!it.disabled;
    b.onclick = (ev) => { ev.stopPropagation(); hideMenu(); it.action?.(); };
    menu.appendChild(b);
  });
  menu.hidden = false;
  // keep inside viewport
  const { innerWidth: W, innerHeight: H } = window;
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(e.clientX, W - r.width - 4)}px`;
  menu.style.top = `${Math.min(e.clientY, H - r.height - 4)}px`;
}

export function hideMenu() { menu.hidden = true; }

document.addEventListener('click', hideMenu);
document.addEventListener('keydown', (e) => e.key === 'Escape' && hideMenu());
window.addEventListener('blur', hideMenu);
// Disable the browser's native menu everywhere except text inputs
document.addEventListener('contextmenu', (e) => {
  if (!e.target.closest('input, textarea')) e.preventDefault();
});
