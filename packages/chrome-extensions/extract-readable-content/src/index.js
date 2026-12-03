import { Readability } from '@mozilla/readability';
try {
  const documentClone = document.cloneNode(true);
  const article = new Readability(documentClone).parse();

  const e = document.createElement('textarea');
  e.textContent = article.textContent.trim();
  console.log(e.textContent);

  document.body.appendChild(e);
  e.select();
  document.execCommand('copy');
  e.remove();
} catch (error) {
  console.error(error);
}
