# Dependency audit (Phase 1)

## pathfinding

- Version 0.4.x is CommonJS only and has no bundled types.
- Types come from `@types/pathfinding` (DefinitelyTyped), installed as a dev dependency.
- `import PF from 'pathfinding'` works through Vite and Vitest default-export interop.
  `src/deps.test.ts` runs a `BestFirstFinder` path search to prove it.

## jschessrulz

- Version 1.1.3 ships `index.d.ts`, but it only declares interfaces. It omits the runtime exports `Chess`, `Piece` and `Position`, so `new Chess()` does not type check.
- The package is mixed ESM and CJS source (`import` statements plus `module.exports`) and depends on `lodash` 3. Vite handles it.
- Decision: keep `jschessrulz` and add a local ambient declaration, `src/types/jschessrulz.d.ts`, covering the API the legacy code uses. Replacing it with `chess.js` would change the API a lot, so it is not replaced.
- `src/deps.test.ts` imports it through the declaration.

## createjs

- Not used. Sound uses the native `Audio` API.
- The dependency was dropped.

## Other runtime dependencies

`angular*`, `jquery`, `underscore`, gulp, bower and karma are gone, and so is the legacy AngularJS code that needed them.

- `font-awesome` was removed (Phase 6). No component or style uses `fa` or `fa-*` classes.
- `bootstrap` 3.x is kept. The screens use its grid (`row`, `col-*`), buttons (`btn*`), tables, labels and modal classes widely, and replacing them would be a restyle outside this cleanup.
- `animate.css` is kept. `Pairs.svelte` and `Victory.svelte` use `animate__animated` with `animate__flipInY` and `animate__bounceIn`.
