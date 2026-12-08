// Panels need IDs so the seven navigation links can behave like separate pages.
const pages = Array.from(document.querySelectorAll('main > section'));
const links = Array.from(document.querySelectorAll('header nav a[data-page]'));

function showPage(pageName) {
  const requested = pages.some((page) => page.id === pageName) ? pageName : 'what';
  pages.forEach((page) => { page.hidden = page.id !== requested; });
  links.forEach((link) => {
    if (link.dataset.page === requested) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
  const selected = pages.find((page) => page.id === requested);
  const heading = selected.querySelector('h2').textContent.split(' ✦ ')[0];
  document.title = `Wandering Trails ✦ ${heading}`;
}

window.addEventListener('hashchange', () => showPage(location.hash.slice(1)));
showPage(location.hash.slice(1));
