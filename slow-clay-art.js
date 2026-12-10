const path = d => `<path pathLength="1" d="${d}"/>`;

export const emblem = `<svg class="emblem" viewBox="0 0 44 48" aria-hidden="true">
  ${path('M14 7q8-5 16 0l-2 7c1 5 10 8 10 17 0 8-7 13-16 13S6 39 6 31c0-9 9-12 10-17z')}
  ${path('M14 7q8 4 16 0M16 14q6 3 12 0M10 39q12-4 24 0M15 20C4 14-2 32 8 32M29 20c11-6 17 12 7 12M22 19c-6 4-7 11-1 17 7-7 8-12 1-17z')}
</svg>`;

export const bag = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Zm4 2V6a3 3 0 1 1 6 0v4"/></svg>`;
export const whatsApp = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M3 21l1.3-4.5a9 9 0 1 1 3.4 3.3z"/><path d="M9.6 7.7c-.9-.6-2 .6-1.6 2.2.6 2.4 2.7 4.7 5.3 5.7 1.4.5 2.8 0 3-1.3l-2.2-1.4-1 1a7 7 0 0 1-3.1-3.1l.7-1z" fill="currentColor" stroke-linejoin="round"/></svg>`;

function fern(x, y, angle, scale) {
  const leaflets = Array.from({ length: 10 }, (_, i) => {
    const py = 5 + i * 8;
    const span = 9 + 20 * Math.sin((i + 1) * Math.PI / 11);
    const px = 4 * Math.sin(py / 34);
    return `M${px} ${py}q${span * .45} -15 ${span} -14q${-span * .35} 11 ${-span} 14 M${px} ${py + 4}q${-span * .48} -15 ${-span} -13q${span * .37} 10 ${span} 13`;
  }).join(' ');
  return `<g class="hero-fern" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    ${path('M4 98Q9 65 0 0')}${path(leaflets)}</g>`;
}

export const exposureLines = `<svg class="exposure-lines" viewBox="0 0 1983 793" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${fern(1450, 4, 49, 2.5)}${fern(1864, 81, 10, 6.6)}${fern(1150, 235, -28, 5.8)}
  <g class="hero-traces">
    ${path('M1333 279c36-27 180-37 208-17l-6 30c9 24 28 71 23 101-5 21-18 29-30 37l-1 13c-27 19-104 19-141 11l-5-12c-20-8-44-31-47-68-2-30 14-63-1-95z')}
    ${path('M1016 544c16-23 107-64 145-59 4 22-9 42 45 96 56 57 52 113 31 157-24 24-74 42-138 32-32-20-51-61-54-104-1-51 12-84-29-122z')}
    ${path('M816 659c36-24 128-35 165-18 16 8 12 25 12 47-2 39-9 64-31 79-39 18-88 8-111-9-17-17-47-79-35-99z')}
  </g>
</svg>`;

const drawings = {
  jar: ['M39 23q21 8 41 0l-3 17c-1 13 26 22 30 54 6 44-13 58-46 58S11 138 14 101c3-31 30-49 28-64z',
    'M81 39c41-10 60 44 22 60m-1-9c22-17 10-42-18-41M39 23q18-13 41 0M18 125q45 12 84-1M57 48v100M11 171h98m-93-6-5 6 5 5m88-11 5 6-5 5M2 22v130m-4-5 4 5 4-5M-2 27l4-5 4 5'],
  vase: ['M39 45q20-9 43 0l-5 26c8 16 24 28 25 52 2 20-9 29-41 29-33 0-45-9-42-29 3-24 19-39 26-52z',
    'M39 45q20 8 43 0M40 137q23 7 43 0M60 54v95M23 170h76m-71-5-5 5 5 6m66-11 5 5-5 6'],
  wire: ['M22 97 100 68M22 97 11 114 2 110l6-21 12-5zM100 68l16-12 8 7-15 17-9-1z'],
  rib: ['M25 112c10-34 43-55 77-50 14 2 19 10 13 20-11 18-45 34-83 37q-9 0-7-7zM44 103q37-9 60-25M55 84q6-8 14-9 10 0 5 7-13 10-19 2z'],
  tool: ['M14 118q6-12 16-17l66-42 16-2-10 13-67 45q-15 8-21 3zM31 107 98 63'],
};

export function drawing(type) {
  const tall = type === 'jar' || type === 'vase';
  return `<svg viewBox="${tall ? '-10 6 144 177' : '-10 45 144 84'}" aria-hidden="true">${drawings[type].map(path).join('')}</svg>`;
}
