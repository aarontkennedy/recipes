// The About page: what the app is, where the recipes come from and how they're credited,
// food safety, how to install it, privacy, and copyright. Keep it in step with LICENSE,
// docs/LEGAL.md and public/THIRD_PARTY_NOTICES.txt.

/** Copyright holder, as named in LICENSE. */
export const OWNER = 'aarontkennedy';
export const YEAR = 2026;
export const FEEDBACK_EMAIL = 'aarontkennedy@gmail.com';

const NOTICES_URL = 'THIRD_PARTY_NOTICES.txt';

const html = `
  <p>A recipe box of favorites, collected from around the web over the years, made by ${OWNER}.
  Each recipe is on one clean page: no ads, pop-ups, life stories or autoplaying videos. No
  accounts and no tracking. After your first visit, it works without an internet connection,
  so it’s there in the kitchen.</p>

  <h2>Where the recipes come from</h2>
  <p>Every recipe here started on someone else’s website, and each one names that site and its
  author, with a link to the original. If you like a recipe, visit the original and say thanks:
  that’s how the people who write them keep going.</p>
  <p>The <b>ingredients</b> are as the original published them. The <b>steps</b> are rewritten
  here, shorter and plainer, in the app’s own words. The <b>notes</b> boil down the tips in the
  recipe and what readers said in its comments: swaps that worked, what they’d change, and
  mistakes to avoid.</p>
  <p>Some pages have disappeared or changed since they were saved. For those, the recipe comes from
  the Internet Archive’s copy, which the recipe links to as well.</p>

  <h2>Made with AI: check it</h2>
  <p>The steps and notes were rewritten with the help of AI, from the original recipes. They were
  checked against the originals, but mistakes are possible: if something looks off, like an oven
  temperature or a cooking time, check the original.</p>

  <h2>Cook safely</h2>
  <p>Cook meat, poultry and game to a safe temperature, and check it with a thermometer. Canned,
  pickled and fermented foods need clean jars and the right salt or acid. Follow tested guidance,
  such as the USDA’s or your local extension service’s, and throw out anything that smells wrong,
  is slimy, or grows fuzzy mold. The app is provided as is, without any warranty.</p>

  <h2>While you cook</h2>
  <p>Tap an ingredient to tick it off as you get it out, and tap a step when it’s done. Each step shows the amounts it uses, so there’s no scrolling
  back up. Tap <b>2×</b> or
  <b>3×</b> (or <b>½×</b>) and the amounts change to match. <b>Keep screen on</b> stops your phone from going dark
  while you cook. Your ticks are kept on this phone until you tap <b>Start over</b>.</p>

  <h2>Add it to your phone</h2>
  <p>Add Recipes to your home screen and it opens full screen like any other app, without
  the browser’s address bar.</p>

  <h3>iPhone or iPad</h3>
  <ol>
    <li>Open this page in <b>Safari</b>.</li>
    <li>Tap the <b>Share</b> button: a square with an arrow pointing up. It’s at the
      bottom of the screen on iPhone and at the top on iPad.</li>
    <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
    <li>If you see <b>Open as Web App</b>, make sure it’s switched on.</li>
    <li>Tap <b>Add</b>.</li>
  </ol>

  <h3>Android</h3>
  <ol>
    <li>Open this page in <b>Chrome</b>.</li>
    <li>Tap the menu button: three dots in the top corner.</li>
    <li>Tap <b>Add to home screen</b> or <b>Install app</b>, then <b>Install</b>.</li>
  </ol>
  <p>In Samsung Internet, tap the menu button (three lines), then <b>Add page to</b> and
  <b>Home screen</b>.</p>
  <p>From then on, open Recipes from its icon on your home screen. Open it once while
  you’re online, and after that it works anywhere.</p>

  <h2>Feedback</h2>
  <p>Found a mistake in a recipe? Send an email.</p>
  <p><a class="btn" href="mailto:${FEEDBACK_EMAIL}?subject=Recipes%20feedback">Email feedback</a></p>
  <p>Or write to <b>${FEEDBACK_EMAIL}</b>.</p>

  <h2>Privacy</h2>
  <p>Your settings and ticks are saved only on this device. The app doesn’t collect or send
  anything. Its files are delivered by GitHub Pages, like any website.</p>

  <h2>Copyright</h2>
  <p>&copy; ${YEAR} ${OWNER}. All rights reserved for the app’s code, design and its own text.</p>
  <p>Each recipe belongs to the site and author it names. Lists of ingredients are facts, shown
  here as published, with credit. Photos and the originals’ own words are left on the original
  sites. If you wrote one of these recipes and would like it changed or taken down, email
  ${FEEDBACK_EMAIL} and it will be.</p>

  <h2>Third-party software</h2>
  <p>Offline support uses Workbox by Google, under the MIT License.</p>
  <details>
    <summary>Show the license notices</summary>
    <pre data-notices></pre>
  </details>`;

/** Renders the About page into `main`. The license notices load when first opened. */
export function mountAbout(main: HTMLElement): void {
  main.innerHTML = html;
  const details = main.querySelector('details')!;
  const notices = main.querySelector<HTMLElement>('[data-notices]')!;
  let loaded = false;
  details.addEventListener('toggle', async () => {
    if (!details.open || loaded) return;
    notices.textContent = 'Loading…';
    try {
      const res = await fetch(NOTICES_URL);
      if (!res.ok) throw new Error(String(res.status));
      notices.textContent = await res.text();
      loaded = true;
    } catch {
      notices.textContent = 'Couldn’t load the notices. Connect to the internet once and try again.';
    }
  });
}
