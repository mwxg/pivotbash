// Paste into the browser console on a fresh production /sandbox page.
(async () => {
  const table = document.querySelector('table[aria-label="Worksheet"]');
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const press = async (key, modifiers = {}) => {
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {
      bubbles: true, cancelable: true, key, ...modifiers,
    }));
    await frame();
  };

  const results = [];
  for (const direction of ["Right", "Down", "Left", "Up"]) {
    const contract = direction === "Left" || direction === "Up";
    const samples = [];
    for (let run = 0; run < 4; run++) {
      await press("Home", { ctrlKey: true });
      if (contract) await press("a", { ctrlKey: true });
      await frame();
      const start = performance.now();
      for (let step = 0; step < 20; step++) {
        await press("Arrow" + direction, { shiftKey: true, repeat: step > 0 });
      }
      const elapsed = performance.now() - start;
      const selected = table.querySelectorAll('[aria-pressed="true"]').length;
      const expected = direction === "Left" ? 300 : direction === "Up" ? 780 : 21;
      if (selected !== expected) throw Error(direction + " selected " + selected);
      if (run) samples.push(Math.round(elapsed));
    }
    results.push({ direction, medianMs: samples.sort((a, b) => a - b)[1] });
  }
  await press("a", { ctrlKey: true });
  const outlines = table.parentElement.querySelectorAll("span.border-worksheet-selection").length;
  console.table(results);
  return { results, outlines };
})();
