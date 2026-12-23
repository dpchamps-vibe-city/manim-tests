const friends = ['Ada', 'Ben', 'Cleo', 'Dan'];
const images = 'lessons/binomial-coefficient/friends';

export function mountPhotoBooth(container: HTMLElement, mode: 'album' | 'coins') {
  const coins = mode === 'coins';
  container.innerHTML = `
    <div class="booth-row">
      ${friends.map((name) => `
        <button type="button" class="booth-friend" aria-pressed="false">
          <img src="${images}/${name.toLowerCase()}.svg" alt="" />
          ${name}${coins ? '<span class="booth-flip"></span>' : ''}
        </button>`).join('')}
    </div>
    <p class="booth-status" role="status"></p>
    <div class="booth-list"></div>
    ${coins ? '' : '<button type="button" class="text-link booth-reset">Start over</button>'}
  `;
  const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('.booth-friend'));
  const status = container.querySelector<HTMLElement>('.booth-status')!;
  const list = container.querySelector<HTMLElement>('.booth-list')!;

  if (coins) {
    // Position i belongs to the same friend in the photo and in the flip record.
    const flips = ['H', 'T', 'H', 'T'];
    const records = Array.from({ length: 16 }, (_, i) =>
      i.toString(2).padStart(4, '0').replaceAll('0', 'H').replaceAll('1', 'T'),
    );
    const render = () => {
      const chosen = friends.filter((_, i) => flips[i] === 'H');
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(flips[i] === 'H'));
        button.setAttribute('aria-label', `${friends[i]}, flip ${i + 1}: ${flips[i] === 'H' ? 'heads' : 'tails'}. Switch result`);
        button.querySelector('.booth-flip')!.textContent = flips[i];
      });
      const matches = records.filter((record) => record.split('H').length - 1 === chosen.length);
      const count = `${chosen.length} ${chosen.length === 1 ? 'head' : 'heads'}`;
      status.textContent = `In the photo: ${chosen.join(', ') || 'nobody'}. Chance of exactly ${count}: ${matches.length} in 16.`;
      list.innerHTML = `<div class="booth-records">${records.map((record) => `
        <span class="${matches.includes(record) ? 'matches' : ''}" ${record === flips.join('') ? 'aria-current="true"' : ''}>${record}</span>`).join('')}</div>`;
    };
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      flips[i] = flips[i] === 'H' ? 'T' : 'H';
      render();
    }));
    render();
    return;
  }

  let first: number | null = null;
  const album = new Set<string>();
  function choose(i: number | null) {
    first = i;
    buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === i)));
    status.textContent = i === null ? 'Who goes in the booth first?' : `Who will join ${friends[i]}?`;
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    if (first === null || first === i) {
      choose(first === i ? null : i);
      return;
    }
    const pair = [friends[first], friends[i]].sort().join(' & ');
    const duplicate = album.has(pair);
    album.add(pair);
    choose(null);
    status.textContent = duplicate ? `We already have ${pair}. Swapping seats doesn’t add a pair.`
      : album.size === 6 ? 'All six pairs! Each friend appears in three photos.'
      : `${pair} added. ${album.size} ${album.size === 1 ? 'photo' : 'photos'} so far.`;
    list.textContent = [...album].join('  ·  ');
  }));
  container.querySelector('.booth-reset')!.addEventListener('click', () => {
    album.clear();
    list.textContent = '';
    choose(null);
  });
  choose(null);
}
