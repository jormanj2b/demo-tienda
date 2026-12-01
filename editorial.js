'use strict';
// Keep the current photographs as a fallback until the new WebP pack is uploaded.
document.querySelectorAll('img[data-editorial-src]').forEach(img=>{const candidate=new Image();candidate.onload=()=>{img.src=candidate.src;};candidate.src=img.dataset.editorialSrc;});
