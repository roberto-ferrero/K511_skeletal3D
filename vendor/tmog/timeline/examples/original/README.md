# Timeline 411 + Theatre.js

Three.js laboratory with two modes selectable at startup:

- `Timeline Theatre.js`: uses Theatre.js 0.7.2 and loads Studio in development.
- `Timeline 411 HTML`: uses the independent custom core and an HTML/SVG view.

Both consume `src/state.json`. Timeline 411 exports the same state model, so
its `animation.json` can be loaded directly with
`getProject(id, {state})` from Theatre.js 0.7.2.

This directory archives the original demo. Run the following commands in a
checkout of the source repository, not as a separate TMoG workspace application;
see the feature README for provenance and reconstruction instructions.

## Scripts

- Start the dev server:

```bash
npm run dev
```

- Build for production:

```bash
npm run build
```

- Run automated tests:

```bash
npm test
```

- Preview the production build:

```bash
npm run preview
```
