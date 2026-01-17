#### NOTE

When using `nearley/moo` to `build:grammar` from `grammar.ne` to `grammar.js` it defaults to `common.js`. This brings issues when using modern frontend scaffolds. Any time you build a fresh, you need to swap `require() - common.js`, imports to `module - import`, based imports
